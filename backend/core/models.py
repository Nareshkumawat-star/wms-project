from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        AUDITOR = "AUDITOR", "Auditor"
        TECHNICIAN = "TECHNICIAN", "Technician"

    full_name = models.CharField(max_length=150, blank=True)
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.TECHNICIAN)

    REQUIRED_FIELDS = ["email"]

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = self.Role.ADMIN
        super().save(*args, **kwargs)

    @property
    def display_name(self):
        return self.full_name or self.username

    def __str__(self):
        return f"{self.username} ({self.role})"


class WarehouseLocation(models.Model):
    code = models.CharField(max_length=4, unique=True)
    row = models.PositiveSmallIntegerField()
    column = models.CharField(max_length=1)
    is_transfer_point = models.BooleanField(default=False)

    class Meta:
        ordering = ["row", "column"]

    @property
    def pallet(self):
        # reverse OneToOne; returns None when the location is free
        return getattr(self, "current_pallet", None)

    @property
    def is_occupied(self):
        return self.pallet is not None

    def __str__(self):
        return self.code


class Pallet(models.Model):
    class Status(models.TextChoices):
        LOADED = "LOADED", "Loaded"
        UNLOADED = "UNLOADED", "Unloaded"

    pallet_number = models.CharField(max_length=32, unique=True)
    barcode = models.CharField(max_length=64, unique=True)
    product_name = models.CharField(max_length=150)
    quantity = models.PositiveIntegerField()
    location = models.OneToOneField(
        WarehouseLocation,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="current_pallet",
    )
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.UNLOADED)
    loaded_at = models.DateTimeField(null=True, blank=True)
    unloaded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.pallet_number


class OccupancySnapshot(models.Model):
    date = models.DateField(unique=True)
    occupied = models.PositiveSmallIntegerField(default=0)
    free = models.PositiveSmallIntegerField(default=0)
    total = models.PositiveSmallIntegerField(default=24)

    class Meta:
        ordering = ["date"]

    def __str__(self):
        return f"{self.date}: {self.occupied}/{self.total}"


class ActivityLog(models.Model):
    class Action(models.TextChoices):
        LOAD = "LOAD", "Load"
        UNLOAD = "UNLOAD", "Unload"
        USER_CREATED = "USER_CREATED", "User created"
        USER_UPDATED = "USER_UPDATED", "User updated"
        USER_DELETED = "USER_DELETED", "User removed"
        PALLET_CREATED = "PALLET_CREATED", "Pallet created"

    action = models.CharField(max_length=20, choices=Action.choices)
    message = models.CharField(max_length=255)
    actor = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="activities"
    )
    pallet_number = models.CharField(max_length=32, blank=True)
    location_code = models.CharField(max_length=4, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.message


class Shuttle(models.Model):
    class Status(models.TextChoices):
        IDLE = "IDLE", "Idle"
        IN_TRANSIT = "IN_TRANSIT", "In transit"
        CHARGING = "CHARGING", "Charging"
        MAINTENANCE = "MAINTENANCE", "Maintenance"

    identifier = models.CharField(max_length=32, unique=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IDLE)
    battery = models.PositiveSmallIntegerField(default=100)
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["identifier"]

    def __str__(self):
        return self.identifier
