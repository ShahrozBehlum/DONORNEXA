// Layout shared by the Donor, Hospital and Admin dashboards:
// a black sidebar on the left, a white top bar, and the page in the middle.
// Each role gives its own menu links (see DonorLayout.jsx).
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Droplet, Menu, X, Bell, Globe, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function DashboardLayout({ roleLabel, links, notificationsPath }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false); // sidebar on small screens
  const [unreadCount, setUnreadCount] = useState(0);

  // Gets the number of unread notifications (shown on the bell)
  async function loadUnreadCount() {
    try {
      const response = await api.get("/notifications", { params: { unread: "true", limit: 1 } });
      setUnreadCount(response.data.unreadCount);
    } catch (error) {
      // The number is only a small extra, so an error is ignored here
    }
  }

  // Every time the user opens another page: close the mobile sidebar and refresh the bell number
  useEffect(
    function () {
      setSidebarOpen(false);
      loadUnreadCount();
    },
    [location.pathname]
  );

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function linkClass(state) {
    const base = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ";
    if (state.isActive) return base + "bg-gold text-ink";
    return base + "text-gray-300 hover:bg-gray-800 hover:text-white";
  }

  return (
    <div className="min-h-screen bg-mist">
      {/* Dark background behind the sidebar on small screens */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={function () {
            setSidebarOpen(false);
          }}
        />
      )}

      {/* Sidebar */}
      <aside
        className={
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ink text-white transition-transform lg:translate-x-0 " +
          (sidebarOpen ? "translate-x-0" : "-translate-x-full")
        }
        aria-label={roleLabel + " menu"}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold">
              <Droplet size={20} className="text-ink" />
            </span>
            <span className="font-heading text-xl font-bold text-white">DonorNexa</span>
          </Link>
          <button
            className="text-white lg:hidden"
            onClick={function () {
              setSidebarOpen(false);
            }}
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <p className="px-5 pb-2 pt-4 text-xs font-semibold uppercase tracking-wider text-gray-400">{roleLabel} Panel</p>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {links.map(function (link) {
            const Icon = link.icon;
            return (
              <NavLink key={link.path} to={link.path} end={link.end} className={linkClass}>
                <Icon size={18} /> {link.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-gray-800 p-3">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 hover:bg-gray-800 hover:text-white">
            <Globe size={18} /> Public Website
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 hover:bg-gray-800 hover:text-white"
          >
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      {/* Right side: top bar + page */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="text-ink lg:hidden"
              onClick={function () {
                setSidebarOpen(true);
              }}
              aria-label="Open menu"
            >
              <Menu size={26} />
            </button>
            <p className="hidden text-sm text-muted sm:block">
              Logged in as <span className="font-semibold text-ink">{user.name}</span>
            </p>
          </div>

          <Link to={notificationsPath} className="relative rounded-full p-2 text-ink hover:bg-mist" aria-label={"Notifications, " + unreadCount + " unread"}>
            <Bell size={22} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-ink">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl p-4 sm:p-6">
          {/* refreshUnread lets a page update the bell number after reading a notification */}
          <Outlet context={{ refreshUnread: loadUnreadCount }} />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
