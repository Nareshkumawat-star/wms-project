from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .models import ActivityLog, OccupancySnapshot, Pallet, Shuttle, WarehouseLocation

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    name = serializers.CharField(source="display_name", read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "full_name", "name", "email", "role",
            "is_active", "password", "date_joined", "last_login",
        ]
        read_only_fields = ["id", "date_joined", "last_login"]

    def validate_username(self, value):
        value = value.strip()
        qs = User.objects.filter(username__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        qs = User.objects.filter(email__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_role(self, value):
        if value not in User.Role.values:
            raise serializers.ValidationError("Invalid role.")
        if (
            self.instance
            and self.instance.role == User.Role.ADMIN
            and value != User.Role.ADMIN
            and self.instance.is_active
            and User.objects.filter(role=User.Role.ADMIN, is_active=True).count() <= 1
        ):
            raise serializers.ValidationError("At least one active admin must remain.")
        return value

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = User(**validated_data)
        if not password:
            raise serializers.ValidationError({"password": "A password is required."})
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class ProfileSerializer(serializers.ModelSerializer):
    """Fields a signed-in user may change on their own account."""

    class Meta:
        model = User
        fields = ["full_name", "email"]

    def validate_email(self, value):
        value = value.strip().lower()
        qs = User.objects.filter(email__iexact=value).exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value


class PalletSerializer(serializers.ModelSerializer):
    # Declared explicitly so our own uniqueness/positive-quantity messages win
    # over the model's generic UniqueValidator messages.
    pallet_number = serializers.CharField(max_length=32)
    barcode = serializers.CharField(max_length=64)
    quantity = serializers.IntegerField(min_value=1)
    location = serializers.CharField(source="location.code", read_only=True, allow_null=True)
    location_id = serializers.IntegerField(read_only=True, allow_null=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    days_in_storage = serializers.SerializerMethodField()

    class Meta:
        model = Pallet
        fields = [
            "id", "pallet_number", "barcode", "product_name", "quantity",
            "location", "location_id", "status", "status_display",
            "loaded_at", "unloaded_at", "created_at", "updated_at", "days_in_storage",
        ]
        read_only_fields = ["id", "status", "loaded_at", "unloaded_at", "created_at", "updated_at"]

    def get_days_in_storage(self, obj):
        if obj.status != Pallet.Status.LOADED or not obj.loaded_at:
            return None
        return max((timezone.now() - obj.loaded_at).days, 0)

    def validate_quantity(self, value):
        if value is None or value <= 0:
            raise serializers.ValidationError("Quantity must be a positive number.")
        return value

    def validate_barcode(self, value):
        value = value.strip()
        qs = Pallet.objects.filter(barcode__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A pallet with this barcode already exists.")
        return value

    def validate_pallet_number(self, value):
        value = value.strip()
        qs = Pallet.objects.filter(pallet_number__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A pallet with this number already exists.")
        return value


class PalletLoadSerializer(serializers.Serializer):
    location = serializers.CharField(max_length=4)


class LocationSerializer(serializers.ModelSerializer):
    is_occupied = serializers.BooleanField(read_only=True)
    pallet = serializers.SerializerMethodField()

    class Meta:
        model = WarehouseLocation
        fields = ["id", "code", "row", "column", "is_transfer_point", "is_occupied", "pallet"]

    def get_pallet(self, obj):
        pallet = obj.pallet
        if not pallet:
            return None
        return {
            "id": pallet.id,
            "pallet_number": pallet.pallet_number,
            "barcode": pallet.barcode,
            "product_name": pallet.product_name,
            "quantity": pallet.quantity,
            "loaded_at": pallet.loaded_at,
        }


class OccupancySnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = OccupancySnapshot
        fields = ["date", "occupied", "free", "total"]


class ActivitySerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = ActivityLog
        fields = ["id", "action", "message", "actor_name", "pallet_number", "location_code", "created_at"]

    def get_actor_name(self, obj):
        return obj.actor.display_name if obj.actor else "System"


class ShuttleSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Shuttle
        fields = ["id", "identifier", "status", "status_display", "battery", "last_updated"]


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=False, allow_blank=True)
    new_password = serializers.CharField(min_length=8)


class AdminSetPasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(min_length=8)


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(trim_whitespace=False)


def log_activity(action, message, actor=None, pallet_number="", location_code=""):
    return ActivityLog.objects.create(
        action=action,
        message=message,
        actor=actor,
        pallet_number=pallet_number,
        location_code=location_code,
    )


def record_snapshot():
    """Upsert today's occupancy snapshot so history always reflects operations."""
    total = WarehouseLocation.objects.filter(is_transfer_point=False).count()
    occupied = Pallet.objects.filter(status=Pallet.Status.LOADED, location__isnull=False).count()
    today = timezone.localdate()
    OccupancySnapshot.objects.update_or_create(
        date=today,
        defaults={"occupied": occupied, "free": max(total - occupied, 0), "total": total},
    )


@transaction.atomic
def load_pallet(pallet, location_code, actor=None):
    try:
        location = WarehouseLocation.objects.select_for_update().get(code__iexact=location_code)
    except WarehouseLocation.DoesNotExist:
        raise serializers.ValidationError({"location": "Unknown warehouse location."})

    if pallet.status == Pallet.Status.LOADED:
        raise serializers.ValidationError({"pallet": "This pallet is already loaded."})
    if location.is_transfer_point:
        raise serializers.ValidationError(
            {"location": "A1 is the transfer point and cannot store pallets."}
        )
    if location.is_occupied:
        raise serializers.ValidationError({"location": f"Location {location.code} is occupied."})

    pallet.location = location
    pallet.status = Pallet.Status.LOADED
    pallet.loaded_at = timezone.now()
    pallet.unloaded_at = None
    pallet.save()

    log_activity(
        ActivityLog.Action.LOAD,
        f"Pallet {pallet.pallet_number} loaded into {location.code}",
        actor,
        pallet.pallet_number,
        location.code,
    )
    record_snapshot()
    return pallet


@transaction.atomic
def unload_pallet(pallet, actor=None):
    if pallet.status != Pallet.Status.LOADED or pallet.location is None:
        raise serializers.ValidationError({"pallet": "This pallet is not currently stored."})

    code = pallet.location.code
    pallet.location = None
    pallet.status = Pallet.Status.UNLOADED
    pallet.unloaded_at = timezone.now()
    pallet.save()

    log_activity(
        ActivityLog.Action.UNLOAD,
        f"Pallet {pallet.pallet_number} unloaded from {code}",
        actor,
        pallet.pallet_number,
        code,
    )
    record_snapshot()
    return pallet
