export type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN";

export interface User {
  id: number;
  username: string;
  full_name: string;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface PalletSummary {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  loaded_at: string | null;
}

export interface Pallet extends PalletSummary {
  location: string | null;
  location_id: number | null;
  status: "LOADED" | "UNLOADED";
  status_display: string;
  unloaded_at: string | null;
  created_at: string;
  updated_at: string;
  days_in_storage: number | null;
}

export interface Location {
  id: number;
  code: string;
  row: number;
  column: string;
  is_transfer_point: boolean;
  is_occupied: boolean;
  pallet: PalletSummary | null;
}

export interface Activity {
  id: number;
  action: string;
  message: string;
  actor_name: string;
  pallet_number: string;
  location_code: string;
  created_at: string;
}

export interface DashboardStats {
  locations: {
    total: number;
    occupied: number;
    free: number;
    occupancy_percentage: number;
  };
  pallets: { total: number; loaded: number; unloaded: number };
  users: {
    total: number;
    admins: number;
    auditors: number;
    technicians: number;
    active: number;
  };
  recent_activities: Activity[];
  recently_loaded: Pallet[];
  recently_unloaded: Pallet[];
}

export interface Snapshot {
  date: string;
  occupied: number;
  free: number;
  total: number;
}

export interface AuditSummary {
  total: number;
  occupied: number;
  free: number;
  occupancy_percentage: number;
  inspections: Pallet[];
}

export interface Shuttle {
  id: number;
  identifier: string;
  status: "IDLE" | "IN_TRANSIT" | "CHARGING" | "MAINTENANCE";
  status_display: string;
  battery: number;
  last_updated: string;
}
