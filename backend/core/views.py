from django.contrib.auth import authenticate, get_user_model
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

from .models import ActivityLog, OccupancySnapshot, Pallet, Shuttle, WarehouseLocation
from .permissions import IsAdminOrAuditor, IsAdminOrTechnician, IsAdminRole
from .serializers import (
    ActivitySerializer,
    AdminSetPasswordSerializer,
    ChangePasswordSerializer,
    LoginSerializer,
    LocationSerializer,
    OccupancySnapshotSerializer,
    PalletLoadSerializer,
    PalletSerializer,
    ProfileSerializer,
    ShuttleSerializer,
    UserSerializer,
    load_pallet,
    log_activity,
    record_snapshot,
    unload_pallet,
)

User = get_user_model()


def api_exception_handler(exc, context):
    """Normalise API errors into {detail, errors} for the frontend."""
    response = drf_exception_handler(exc, context)
    if response is None:
        return None
    data = response.data
    errors = {}
    message = "Request failed."
    if isinstance(data, dict):
        if "detail" in data and len(data) == 1:
            message = str(data["detail"])
        else:
            for field, value in data.items():
                if isinstance(value, (list, tuple)):
                    errors[field] = " ".join(str(v) for v in value)
                else:
                    errors[field] = str(value)
            first = next(iter(errors.values()), "")
            message = first or message
    elif isinstance(data, list):
        message = " ".join(str(v) for v in data)
    response.data = {"detail": message, "errors": errors}
    return response


def full_user_payload(user):
    return UserSerializer(user).data


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = authenticate(
        username=serializer.validated_data["username"],
        password=serializer.validated_data["password"],
    )
    if user is None:
        return Response(
            {"detail": "Invalid username or password.", "errors": {}},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    if not user.is_active:
        return Response(
            {"detail": "This account has been deactivated. Contact an administrator.", "errors": {}},
            status=status.HTTP_403_FORBIDDEN,
        )
    token, _ = Token.objects.get_or_create(user=user)
    user.last_login = timezone.now()
    user.save(update_fields=["last_login"])
    return Response({"token": token.key, "user": full_user_payload(user)})


@api_view(["POST"])
def logout_view(request):
    Token.objects.filter(user=request.user).delete()
    return Response({"detail": "Signed out."})


@api_view(["GET", "PATCH"])
def me_view(request):
    if request.method == "PATCH":
        serializer = ProfileSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
    return Response(full_user_payload(request.user))


@api_view(["POST"])
def change_password_view(request):
    serializer = ChangePasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = request.user
    current = serializer.validated_data.get("current_password", "")
    if not user.check_password(current):
        return Response(
            {"detail": "Current password is incorrect.", "errors": {"current_password": "Incorrect password."}},
            status=status.HTTP_400_BAD_REQUEST,
        )
    user.set_password(serializer.validated_data["new_password"])
    user.save()
    Token.objects.filter(user=user).delete()
    token = Token.objects.create(user=user)
    return Response({"detail": "Password updated.", "token": token.key})


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]
    queryset = User.objects.all().order_by("role", "username")

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get("search", "").strip()
        role = self.request.query_params.get("role", "").strip()
        active = self.request.query_params.get("active", "").strip().lower()
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(full_name__icontains=search)
                | Q(email__icontains=search)
            )
        if role:
            qs = qs.filter(role=role)
        if active in ("true", "false"):
            qs = qs.filter(is_active=active == "true")
        return qs

    def perform_create(self, serializer):
        user = serializer.save()
        log_activity(
            ActivityLog.Action.USER_CREATED,
            f"User {user.username} created with role {user.role}",
            self.request.user,
        )

    def perform_update(self, serializer):
        user = serializer.save()
        log_activity(
            ActivityLog.Action.USER_UPDATED,
            f"User {user.username} updated",
            self.request.user,
        )

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        if user.pk == request.user.pk:
            raise ValidationError({"detail": "You cannot remove your own access."})
        if user.role == User.Role.ADMIN and User.objects.filter(
            role=User.Role.ADMIN, is_active=True
        ).count() <= 1:
            raise ValidationError({"detail": "At least one active admin must remain."})
        username = user.username
        user.delete()
        log_activity(
            ActivityLog.Action.USER_DELETED,
            f"Access removed for {username}",
            request.user,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="set-password")
    def set_password(self, request, pk=None):
        user = self.get_object()
        serializer = AdminSetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data["new_password"])
        user.save()
        Token.objects.filter(user=user).delete()
        log_activity(
            ActivityLog.Action.USER_UPDATED,
            f"Password reset for {user.username}",
            request.user,
        )
        return Response({"detail": "Password reset successfully."})

    @action(detail=True, methods=["post"], url_path="toggle-active")
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        if user.pk == request.user.pk:
            raise ValidationError({"detail": "You cannot deactivate your own account."})
        if user.is_active and user.role == User.Role.ADMIN and User.objects.filter(
            role=User.Role.ADMIN, is_active=True
        ).count() <= 1:
            raise ValidationError({"detail": "At least one active admin must remain."})
        user.is_active = not user.is_active
        user.save(update_fields=["is_active"])
        if not user.is_active:
            Token.objects.filter(user=user).delete()
        log_activity(
            ActivityLog.Action.USER_UPDATED,
            f"{user.username} {'activated' if user.is_active else 'deactivated'}",
            request.user,
        )
        return Response(UserSerializer(user).data)


class LocationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = WarehouseLocation.objects.all()
    serializer_class = LocationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return WarehouseLocation.objects.select_related("current_pallet").order_by("row", "column")


class PalletViewSet(viewsets.ModelViewSet):
    queryset = Pallet.objects.select_related("location")
    serializer_class = PalletSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get("search", "").strip()
        state = self.request.query_params.get("status", "").strip().upper()
        if search:
            qs = qs.filter(
                Q(pallet_number__icontains=search)
                | Q(barcode__icontains=search)
                | Q(product_name__icontains=search)
                | Q(location__code__icontains=search)
            )
        if state in ("LOADED", "UNLOADED"):
            qs = qs.filter(status=state)
        return qs.order_by("-updated_at")

    def get_permissions(self):
        # Editing or deleting pallet records is administrative; floor staff may
        # register pallets and perform load/unload operations only.
        if self.action in ("update", "partial_update", "destroy"):
            return [IsAdminRole()]
        if self.action in ("create", "load", "unload"):
            return [IsAdminOrTechnician()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        pallet = serializer.save()
        log_activity(
            ActivityLog.Action.PALLET_CREATED,
            f"Pallet {pallet.pallet_number} registered",
            self.request.user,
            pallet.pallet_number,
        )

    def destroy(self, request, *args, **kwargs):
        pallet = self.get_object()
        if pallet.status == Pallet.Status.LOADED:
            raise ValidationError({"detail": "Unload the pallet before deleting it."})
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    def load(self, request, pk=None):
        pallet = self.get_object()
        serializer = PalletLoadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pallet = load_pallet(pallet, serializer.validated_data["location"], request.user)
        return Response(PalletSerializer(pallet).data)

    @action(detail=True, methods=["post"])
    def unload(self, request, pk=None):
        pallet = self.get_object()
        pallet = unload_pallet(pallet, request.user)
        return Response(PalletSerializer(pallet).data)


class ShuttleViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Shuttle.objects.all()
    serializer_class = ShuttleSerializer
    permission_classes = [IsAuthenticated]


@api_view(["GET"])
def dashboard_stats_view(request):
    storage = WarehouseLocation.objects.filter(is_transfer_point=False)
    total_locations = storage.count()
    occupied = Pallet.objects.filter(status=Pallet.Status.LOADED, location__isnull=False).count()
    free = max(total_locations - occupied, 0)
    role_counts = dict(
        User.objects.values_list("role").annotate(total=Count("id")).values_list("role", "total")
    )
    pallets = Pallet.objects.select_related("location")
    recent_activity = ActivityLog.objects.select_related("actor")[:8]
    recently_loaded = (
        pallets.filter(status=Pallet.Status.LOADED)
        .exclude(loaded_at__isnull=True)
        .order_by("-loaded_at")[:5]
    )
    recently_unloaded = (
        pallets.filter(status=Pallet.Status.UNLOADED)
        .exclude(unloaded_at__isnull=True)
        .order_by("-unloaded_at")[:5]
    )
    record_snapshot()
    return Response(
        {
            "locations": {
                "total": total_locations,
                "occupied": occupied,
                "free": free,
                "occupancy_percentage": round((occupied / total_locations) * 100, 1)
                if total_locations
                else 0,
            },
            "pallets": {
                "total": pallets.count(),
                "loaded": occupied,
                "unloaded": pallets.filter(status=Pallet.Status.UNLOADED).count(),
            },
            "users": {
                "total": User.objects.count(),
                "admins": role_counts.get(User.Role.ADMIN, 0),
                "auditors": role_counts.get(User.Role.AUDITOR, 0),
                "technicians": role_counts.get(User.Role.TECHNICIAN, 0),
                "active": User.objects.filter(is_active=True).count(),
            },
            "recent_activities": ActivitySerializer(recent_activity, many=True).data,
            "recently_loaded": PalletSerializer(recently_loaded, many=True).data,
            "recently_unloaded": PalletSerializer(recently_unloaded, many=True).data,
        }
    )


@api_view(["GET"])
@permission_classes([IsAdminOrAuditor])
def occupancy_history_view(request):
    record_snapshot()
    days = 7
    snapshots = list(OccupancySnapshot.objects.order_by("-date")[:days])
    snapshots.reverse()
    return Response(OccupancySnapshotSerializer(snapshots, many=True).data)


@api_view(["GET"])
@permission_classes([IsAdminOrAuditor])
def audit_summary_view(request):
    storage = WarehouseLocation.objects.filter(is_transfer_point=False)
    total = storage.count()
    occupied = Pallet.objects.filter(status=Pallet.Status.LOADED, location__isnull=False).count()
    loaded = Pallet.objects.select_related("location").filter(status=Pallet.Status.LOADED)
    return Response(
        {
            "total": total,
            "occupied": occupied,
            "free": max(total - occupied, 0),
            "occupancy_percentage": round((occupied / total) * 100, 1) if total else 0,
            "inspections": PalletSerializer(loaded.order_by("loaded_at"), many=True).data,
        }
    )
