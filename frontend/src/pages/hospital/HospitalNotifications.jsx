// Hospital notifications page. The list itself is in components/NotificationList.jsx
import { useOutletContext } from "react-router-dom";
import NotificationList from "../../components/NotificationList";

function HospitalNotifications() {
  // refreshUnread comes from DashboardLayout, it updates the bell number in the top bar
  const { refreshUnread } = useOutletContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notifications</h1>
        <p className="mt-1 text-muted">Donor answers, verification updates and completed donations.</p>
      </div>
      <NotificationList onChange={refreshUnread} />
    </div>
  );
}

export default HospitalNotifications;
