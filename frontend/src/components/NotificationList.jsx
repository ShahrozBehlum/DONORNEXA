// Notification list: view, mark as read, mark all as read, delete.
// The same component is used by donors now, and by hospitals and admin in later parts.
import { useEffect, useState } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import { formatDateTime } from "../services/helpers";
import Alert from "./Alert";
import Loader from "./Loader";
import Pagination from "./Pagination";

// onChange is optional. The layout gives it so the unread number in the top bar updates.
function NotificationList({ onChange }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotifications() {
    try {
      const params = { page: page, limit: 10 };
      if (onlyUnread) params.unread = "true";

      const response = await api.get("/notifications", { params: params });
      setNotifications(response.data.notifications);
      setUnreadCount(response.data.unreadCount);
      setTotalPages(response.data.totalPages);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  // Load again when the page number or the filter changes
  useEffect(
    function () {
      loadNotifications();
    },
    [page, onlyUnread]
  );

  function afterChange() {
    if (onChange) onChange();
  }

  async function handleMarkRead(id) {
    try {
      await api.put("/notifications/" + id + "/read");
      await loadNotifications();
      afterChange();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.put("/notifications/read-all");
      await loadNotifications();
      afterChange();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleDelete(id) {
    try {
      await api.delete("/notifications/" + id);
      afterChange();

      // If we deleted the last item of this page, go back one page
      if (notifications.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadNotifications();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function changeFilter(showUnread) {
    setOnlyUnread(showUnread);
    setPage(1);
  }

  function tabClass(active) {
    if (active) return "rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink";
    return "rounded-full px-4 py-1.5 text-sm font-semibold text-muted hover:text-ink";
  }

  if (loading) return <Loader text="Loading notifications..." />;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-white p-1 shadow-sm">
          <button className={tabClass(!onlyUnread)} onClick={function () { changeFilter(false); }}>
            All
          </button>
          <button className={tabClass(onlyUnread)} onClick={function () { changeFilter(true); }}>
            Unread ({unreadCount})
          </button>
        </div>

        <button className="btn-outline !px-4 !py-2" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
          <CheckCheck size={16} /> Mark all as read
        </button>
      </div>

      <div className="mt-4">
        <Alert type="error" message={error} />
      </div>

      {notifications.length === 0 ? (
        <div className="card mt-4 py-12 text-center text-muted">
          <Bell className="mx-auto mb-3 text-gold" size={36} />
          <p>{onlyUnread ? "You have no unread notifications." : "You have no notifications yet."}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {notifications.map(function (item) {
            const borderClass = item.isRead ? "border-gray-200" : "border-gold bg-gold/5";

            return (
              <li key={item._id} className={"flex items-start justify-between gap-3 rounded-xl border bg-white p-4 " + borderClass}>
                <div>
                  <p className={item.isRead ? "text-muted" : "font-semibold text-ink"}>{item.message}</p>
                  <p className="mt-1 text-xs text-muted">{formatDateTime(item.createdAt)}</p>
                </div>

                <div className="flex shrink-0 gap-1">
                  {!item.isRead && (
                    <button
                      className="rounded-lg p-2 text-gray-700 hover:bg-mist"
                      onClick={function () { handleMarkRead(item._id); }}
                      aria-label="Mark as read"
                      title="Mark as read"
                    >
                      <Check size={18} />
                    </button>
                  )}
                  <button
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    onClick={function () { handleDelete(item._id); }}
                    aria-label="Delete notification"
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

export default NotificationList;
