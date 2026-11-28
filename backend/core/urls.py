from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("users", views.UserViewSet, basename="users")
router.register("locations", views.LocationViewSet, basename="locations")
router.register("pallets", views.PalletViewSet, basename="pallets")
router.register("shuttles", views.ShuttleViewSet, basename="shuttles")

urlpatterns = [
    path("auth/login/", views.login_view, name="login"),
    path("auth/logout/", views.logout_view, name="logout"),
    path("auth/me/", views.me_view, name="me"),
    path("auth/change-password/", views.change_password_view, name="change-password"),
    path("dashboard/stats/", views.dashboard_stats_view, name="dashboard-stats"),
    path("dashboard/occupancy-history/", views.occupancy_history_view, name="occupancy-history"),
    path("audit/summary/", views.audit_summary_view, name="audit-summary"),
    path("", include(router.urls)),
]
