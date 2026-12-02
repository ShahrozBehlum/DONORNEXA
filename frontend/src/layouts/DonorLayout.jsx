// Donor dashboard layout = shared dashboard layout + the donor menu
import { LayoutDashboard, User, ClipboardList, History, Bell } from "lucide-react";
import DashboardLayout from "./DashboardLayout";

const donorLinks = [
  { label: "Dashboard", path: "/donor/dashboard", icon: LayoutDashboard },
  { label: "My Profile", path: "/donor/profile", icon: User },
  { label: "Blood Requests", path: "/donor/requests", icon: ClipboardList },
  { label: "Donation History", path: "/donor/history", icon: History },
  { label: "Notifications", path: "/donor/notifications", icon: Bell },
];

function DonorLayout() {
  return <DashboardLayout roleLabel="Donor" links={donorLinks} notificationsPath="/donor/notifications" />;
}

export default DonorLayout;
