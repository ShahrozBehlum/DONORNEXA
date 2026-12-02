// Donor notifications page. The list itself is in components/NotificationList.jsx
import { useOutletContext } from "react-router-dom";
import NotificationList from "../../components/NotificationList";

function DonorNotifications() {
  // refreshUnread comes from DashboardLayout, it updates the bell number in the top bar
  const { refreshUnread } = useOutletContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notifications</h1>
        <p className="mt-1 text-muted">New blood requests and updates about your donations.</p>
      </div>
      <NotificationList onChange={refreshUnread} />
    </div>
  );
}

export default DonorNotifications;
