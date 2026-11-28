import type { Role } from "@/lib/types";
import { Badge } from "./ui/badge";

const ROLE_VARIANT: Record<Role, "default" | "info" | "warning"> = {
  ADMIN: "default",
  AUDITOR: "info",
  TECHNICIAN: "warning",
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <Badge variant={ROLE_VARIANT[role] ?? "neutral"}>
      {role.charAt(0) + role.slice(1).toLowerCase()}
    </Badge>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <Badge variant={active ? "success" : "danger"}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-red-500"}`} />
      {active ? "Active" : "Inactive"}
    </Badge>
  );
}
