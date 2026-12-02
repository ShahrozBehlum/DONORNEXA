// Admin notifications: the admin's own list, and a list of ALL notifications in the system
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../services/helpers";
import NotificationList from "../../components/NotificationList";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";

// Table of every notification (admin can see all users' notifications)
function SystemNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(
    function () {
      async function loadNotifications() {
        try {
          const response = await api.get("/admin/notifications", { params: { page: page, limit: 10 } });
          setNotifications(response.data.notifications);
          setTotalPages(response.data.totalPages);
        } catch (err) {
          setError(getErrorMessage(err));
        }
        setLoading(false);
      }
      loadNotifications();
    },
    [page]
  );

  if (loading) return <Loader text="Loading notifications..." />;

  return (
    <div>
      <Alert type="error" message={error} />
      <div className="card mt-4 overflow-x-auto !p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-ink text-white">
            <tr>
              <th className="px-4 py-3 font-semibold">To</th>
              <th className="px-4 py-3 font-semibold">Message</th>
              <th className="px-4 py-3 font-semibold">Read</th>
              <th className="px-4 py-3 font-semibold">Date</th>
            </tr>
          </thead>
          <tbody>
            {notifications.length === 0 && (
              <tr>
                <td colSpan="4" className="px-4 py-10 text-center text-muted">No notifications yet.</td>
              </tr>
            )}
            {notifications.map(function (item) {
              return (
                <tr key={item._id} className="border-t border-gray-200 align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">{item.user ? item.user.name : "Deleted user"}</p>
                    <p className="text-xs capitalize text-muted">{item.user ? item.user.role : ""}</p>
                  </td>
                  <td className="px-4 py-3">{item.message}</td>
                  <td className="px-4 py-3">{item.isRead ? "Yes" : "No"}</td>
                  <td className="px-4 py-3">{formatDateTime(item.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

function AdminNotifications() {
  const { refreshUnread } = useOutletContext();
  const [tab, setTab] = useState("mine"); // "mine" or "all"

  function tabClass(active) {
    if (active) return "rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink";
    return "rounded-full px-4 py-1.5 text-sm font-semibold text-muted hover:text-ink";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notifications</h1>
        <p className="mt-1 text-muted">Your own alerts (for example new hospital registrations) and all system notifications.</p>
      </div>

      <div className="inline-flex gap-1 rounded-full bg-white p-1 shadow-sm">
        <button className={tabClass(tab === "mine")} onClick={function () { setTab("mine"); }}>
          My Notifications
        </button>
        <button className={tabClass(tab === "all")} onClick={function () { setTab("all"); }}>
          All System Notifications
        </button>
      </div>

      {tab === "mine" ? <NotificationList onChange={refreshUnread} /> : <SystemNotifications />}
    </div>
  );
}

export default AdminNotifications;
