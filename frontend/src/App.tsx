import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import AuditorDashboard from "./pages/AuditorDashboard";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import Pallets from "./pages/Pallets";
import SettingsPage from "./pages/Settings";
import ShuttleStatus from "./pages/ShuttleStatus";
import Users from "./pages/Users";
import WarehouseMapPage from "./pages/WarehouseMap";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Overview />} />
        <Route path="warehouse" element={<WarehouseMapPage />} />
        <Route
          path="users"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <Users />
            </ProtectedRoute>
          }
        />
        <Route path="pallets" element={<Pallets />} />
        <Route
          path="auditor"
          element={
            <ProtectedRoute roles={["ADMIN", "AUDITOR"]}>
              <AuditorDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="shuttle" element={<ShuttleStatus />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
