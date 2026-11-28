from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    message = "Only administrators can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_superuser or request.user.role == "ADMIN")
        )


class IsAdminOrAuditor(permissions.BasePermission):
    message = "Administrator or auditor access required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_superuser or request.user.role in ("ADMIN", "AUDITOR"))
        )


class IsAdminOrTechnician(permissions.BasePermission):
    message = "Administrator or technician access required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_superuser or request.user.role in ("ADMIN", "TECHNICIAN"))
        )
