// Top navigation bar of the public website
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Droplet, Menu, X, LayoutDashboard, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { dashboardPaths } from "../services/constants";

const links = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about" },
  { label: "Active Emergencies", path: "/emergencies" },
  { label: "Contact", path: "/contact" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false); // mobile menu
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Gold for the page we are on, white for the others
  function linkClass(state) {
    if (state.isActive) return "font-semibold text-gold";
    return "text-white hover:text-gold";
  }

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-40 bg-ink">
      <nav className="page-container flex h-16 items-center justify-between" aria-label="Main navigation">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold">
            <Droplet size={20} className="text-ink" />
          </span>
          <span className="font-heading text-xl font-bold text-white">DonorNexa</span>
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-6 lg:flex">
          {links.map(function (link) {
            return (
              <li key={link.path}>
                <NavLink to={link.path} end={link.path === "/"} className={linkClass}>
                  {link.label}
                </NavLink>
              </li>
            );
          })}
        </ul>

        {/* Desktop buttons */}
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <Link to={dashboardPaths[user.role]} className="btn-gold !py-2">
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button onClick={handleLogout} className="flex items-center gap-1 text-white hover:text-gold">
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-white hover:text-gold">
                Login
              </Link>
              <Link to="/register" className="btn-gold !py-2">
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="text-white lg:hidden"
          onClick={function () {
            setMenuOpen(!menuOpen);
          }}
          aria-label="Open or close menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-gray-700 bg-ink lg:hidden">
          <ul className="page-container flex flex-col gap-4 py-4">
            {links.map(function (link) {
              return (
                <li key={link.path}>
                  <NavLink
                    to={link.path}
                    end={link.path === "/"}
                    className={linkClass}
                    onClick={function () {
                      setMenuOpen(false);
                    }}
                  >
                    {link.label}
                  </NavLink>
                </li>
              );
            })}
            {user ? (
              <>
                <li>
                  <Link to={dashboardPaths[user.role]} className="btn-gold w-full" onClick={function () { setMenuOpen(false); }}>
                    Dashboard
                  </Link>
                </li>
                <li>
                  <button onClick={handleLogout} className="text-white hover:text-gold">
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/login" className="text-white hover:text-gold" onClick={function () { setMenuOpen(false); }}>
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="btn-gold w-full" onClick={function () { setMenuOpen(false); }}>
                    Register
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      )}
    </header>
  );
}

export default Navbar;
