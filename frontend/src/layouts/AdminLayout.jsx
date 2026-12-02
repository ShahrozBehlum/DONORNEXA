// Admin dashboard layout = shared dashboard layout + the admin menu
import { LayoutDashboard, Users, Heart, Building2, ClipboardList, Droplet, MapPin, TrendingUp, ScrollText, Mail, Settings, Bell } from "lucide-react";
import DashboardLayout from "./DashboardLayout";

const adminLinks = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", path: "/admin/users", icon: Users },
  { label: "Donors", path: "/admin/donors", icon: Heart },
  { label: "Hospitals", path: "/admin/hospitals", icon: Building2 },
  { label: "Blood Requests", path: "/admin/requests", icon: ClipboardList },
  { label: "Donations", path: "/admin/donations", icon: Droplet },
  { label: "Cities", path: "/admin/cities", icon: MapPin },
  { label: "Reports", path: "/admin/reports", icon: TrendingUp },
  { label: "Audit Logs", path: "/admin/audit-logs", icon: ScrollText },
  { label: "Contact Messages", path: "/admin/messages", icon: Mail },
  { label: "Settings", path: "/admin/settings", icon: Settings },
  { label: "Notifications", path: "/admin/notifications", icon: Bell },
];

function AdminLayout() {
  return <DashboardLayout roleLabel="Admin" links={adminLinks} notificationsPath="/admin/notifications" />;
}

export default AdminLayout;
