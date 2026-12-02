// Hospital dashboard layout = shared dashboard layout + the hospital menu
import { LayoutDashboard, Building2, Plus, ClipboardList, Package, Bell } from "lucide-react";
import DashboardLayout from "./DashboardLayout";

const hospitalLinks = [
  { label: "Dashboard", path: "/hospital/dashboard", icon: LayoutDashboard },
  { label: "Hospital Profile", path: "/hospital/profile", icon: Building2 },
  { label: "Create Request", path: "/hospital/requests/new", icon: Plus },
  { label: "My Requests", path: "/hospital/requests", icon: ClipboardList, end: true },
  { label: "Blood Inventory", path: "/hospital/inventory", icon: Package },
  { label: "Notifications", path: "/hospital/notifications", icon: Bell },
];

function HospitalLayout() {
  return <DashboardLayout roleLabel="Hospital" links={hospitalLinks} notificationsPath="/hospital/notifications" />;
}

export default HospitalLayout;
