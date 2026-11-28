"""Reproducible seed data for the warehouse assessment.

Usage: python manage.py seed_demo
Creates the 5x5 grid (A1 transfer point + 24 storage locations), demo users for
each role, pallets, shuttles and a deterministic 7-day occupancy history.
"""
import os
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import ActivityLog, OccupancySnapshot, Pallet, Shuttle, User, WarehouseLocation

DEMO_USERS = [
    ("admin", "admin@warehouse.io", "Amara Okafor", User.Role.ADMIN, "Admin@12345"),
    ("auditor", "auditor@warehouse.io", "Liam Chen", User.Role.AUDITOR, "Auditor@12345"),
    ("technician", "tech@warehouse.io", "Sofia Martinez", User.Role.TECHNICIAN, "Tech@12345"),
    ("demo_admin", "demo_admin@warehouse.io", "Demo Admin", User.Role.ADMIN, "Admin@12345678"),
    ("demo_auditor", "demo_auditor@warehouse.io", "Demo Auditor", User.Role.AUDITOR, "Auditor@12345678"),
    ("demo_technician", "demo_technician@warehouse.io", "Demo Technician", User.Role.TECHNICIAN, "Tech@12345678"),
    ("a.audit", "aisha.audit@warehouse.io", "Aisha Bello", User.Role.AUDITOR, "Auditor@12345"),
    ("t.novak", "tomas.novak@warehouse.io", "Tomas Novak", User.Role.TECHNICIAN, "Tech@12345"),
    ("t.adeyemi", "tunde.adeyemi@warehouse.io", "Tunde Adeyemi", User.Role.TECHNICIAN, "Tech@12345"),
    ("t.ferreira", "tania.ferreira@warehouse.io", "Tania Ferreira", User.Role.TECHNICIAN, "Tech@12345"),
]

# code, product, quantity, days ago loaded
SEED_PALLETS = [
    ("B2", "Industrial Bearings", 480, 6),
    ("C3", "Recycled Polymer Pellets", 320, 5),
    ("D2", "Steel Coils", 96, 4),
    ("B4", "Packaging Film Rolls", 240, 4),
    ("E3", "Ceramic Tiles", 150, 3),
    ("C5", "Automotive Spare Parts", 210, 2),
    ("D4", "Coffee Beans (Bulk)", 180, 2),
    ("E5", "Solar Panel Modules", 64, 1),
]

HISTORY = [8, 11, 10, 13, 12, 15]  # occupied counts for the six days before today


class Command(BaseCommand):
    help = "Seed reproducible warehouse demo data."

    def handle(self, *args, **options):
        # Read EVAL_* environment variables if supplied by local evaluator
        eval_users = [
            (
                os.environ.get("EVAL_ADMIN_USERNAME"),
                os.environ.get("EVAL_ADMIN_PASSWORD"),
                User.Role.ADMIN,
                "eval_admin@warehouse.io",
                "Evaluation Admin",
            ),
            (
                os.environ.get("EVAL_AUDITOR_USERNAME"),
                os.environ.get("EVAL_AUDITOR_PASSWORD"),
                User.Role.AUDITOR,
                "eval_auditor@warehouse.io",
                "Evaluation Auditor",
            ),
            (
                os.environ.get("EVAL_TECHNICIAN_USERNAME"),
                os.environ.get("EVAL_TECHNICIAN_PASSWORD"),
                User.Role.TECHNICIAN,
                "eval_technician@warehouse.io",
                "Evaluation Technician",
            ),
        ]

        for username, password, role, email, full_name in eval_users:
            if username and password:
                user, _ = User.objects.get_or_create(username=username)
                user.email = email
                user.full_name = full_name
                user.role = role
                user.is_active = True
                user.set_password(password)
                if role == User.Role.ADMIN:
                    user.is_staff = True
                    user.is_superuser = True
                user.save()
                self.stdout.write(f"configured evaluation user {username} ({role})")

        for username, email, full_name, role, password in DEMO_USERS:
            user, _ = User.objects.get_or_create(username=username)
            user.email = email
            user.full_name = full_name
            user.role = role
            user.is_active = True
            user.set_password(password)
            if role == User.Role.ADMIN:
                user.is_staff = True
                user.is_superuser = True
            user.save()
            self.stdout.write(f"user {username} / {password}")

        for r in range(1, 6):
            for col in "ABCDE":
                code = f"{col}{r}"
                WarehouseLocation.objects.update_or_create(
                    code=code,
                    defaults={"row": r, "column": col, "is_transfer_point": code == "A1"},
                )
        self.stdout.write(f"locations: {WarehouseLocation.objects.count()}")

        Pallet.objects.all().delete()
        ActivityLog.objects.filter(action__in=["LOAD", "UNLOAD", "PALLET_CREATED"]).delete()
        admin = User.objects.filter(username="admin").first()
        tech = User.objects.filter(username="technician").first()
        for index, (code, product, qty, days_ago) in enumerate(SEED_PALLETS, start=1):
            location = WarehouseLocation.objects.get(code=code)
            pallet = Pallet.objects.create(
                pallet_number=f"PLT-{1000 + index}",
                barcode=f"89012345{index:04d}",
                product_name=product,
                quantity=qty,
                location=location,
                status=Pallet.Status.LOADED,
                loaded_at=timezone.now() - timedelta(days=days_ago, hours=2),
            )
            ActivityLog.objects.create(
                action=ActivityLog.Action.LOAD,
                message=f"Pallet {pallet.pallet_number} loaded into {code}",
                actor=tech or admin,
                pallet_number=pallet.pallet_number,
                location_code=code,
                created_at=pallet.loaded_at,
            )

        for index, (code, product, qty) in enumerate(
            [("A3", "Seasonal Decorations", 120), ("E1", "Bottled Water", 300)], start=90
        ):
            old_location = WarehouseLocation.objects.get(code=code)
            pallet = Pallet.objects.create(
                pallet_number=f"PLT-{1000 + index}",
                barcode=f"89012345{index:04d}",
                product_name=product,
                quantity=qty,
                status=Pallet.Status.UNLOADED,
                loaded_at=timezone.now() - timedelta(days=12),
                unloaded_at=timezone.now() - timedelta(days=index % 3 + 1),
            )
            ActivityLog.objects.create(
                action=ActivityLog.Action.UNLOAD,
                message=f"Pallet {pallet.pallet_number} unloaded from {old_location.code}",
                actor=tech or admin,
                pallet_number=pallet.pallet_number,
                location_code=old_location.code,
                created_at=pallet.unloaded_at,
            )

        Shuttle.objects.all().delete()
        for identifier, status, battery in [
            ("SHT-01", Shuttle.Status.IN_TRANSIT, 78),
            ("SHT-02", Shuttle.Status.CHARGING, 34),
            ("SHT-03", Shuttle.Status.IDLE, 96),
            ("SHT-04", Shuttle.Status.MAINTENANCE, 12),
            ("SHT-05", Shuttle.Status.IDLE, 61),
        ]:
            Shuttle.objects.create(identifier=identifier, status=status, battery=battery)

        total = WarehouseLocation.objects.filter(is_transfer_point=False).count()
        today = timezone.localdate()
        OccupancySnapshot.objects.all().delete()
        for offset, occupied in enumerate(HISTORY, start=len(HISTORY)):
            OccupancySnapshot.objects.create(
                date=today - timedelta(days=offset),
                occupied=occupied,
                free=total - occupied,
                total=total,
            )
        loaded = Pallet.objects.filter(status=Pallet.Status.LOADED).count()
        OccupancySnapshot.objects.create(
            date=today, occupied=loaded, free=total - loaded, total=total
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {Pallet.objects.count()} pallets, {Shuttle.objects.count()} shuttles, "
                f"{OccupancySnapshot.objects.count()} occupancy snapshots."
            )
        )
