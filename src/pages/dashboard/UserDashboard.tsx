import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { FiBell, FiBox, FiHeart, FiHome, FiLogOut, FiMapPin, FiSettings, FiUser } from "react-icons/fi";
import { useApp } from "@/context/AppContext";

const links = [
  { to: "/dashboard", label: "Overview", icon: FiHome, end: true },
  { to: "/dashboard/orders", label: "Orders", icon: FiBox },
  { to: "/dashboard/wishlist", label: "Wishlist", icon: FiHeart },
  { to: "/dashboard/addresses", label: "Addresses", icon: FiMapPin },
  { to: "/dashboard/notifications", label: "Notifications", icon: FiBell },
  { to: "/dashboard/profile", label: "Profile", icon: FiUser },
  { to: "/dashboard/settings", label: "Settings", icon: FiSettings },
];

export default function UserDashboard() {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  return (
    <div className="container-loom py-8 md:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Account</p>
          <h1 className="section-title">Hello, {user?.full_name?.split(" ")[0]}</h1>
        </div>
        <button
          className="btn-outline"
          onClick={async () => {
            await logout();
            navigate("/");
          }}
        >
          <FiLogOut /> Logout
        </button>
      </div>

      <div className="grid lg:grid-cols-[240px_1fr] gap-6">
        <aside className="card-loom p-3 h-fit sticky top-28">
          <nav className="space-y-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                    isActive ? "bg-ink text-cream dark:bg-cream dark:text-ink" : "hover:bg-sand/70 dark:hover:bg-[#1f1f1f]"
                  }`
                }
              >
                <l.icon /> {l.label}
              </NavLink>
            ))}
          </nav>
          {user?.role === "admin" && (
            <Link to="/admin" className="mt-3 block text-center text-xs tracking-wider uppercase text-gold py-2">
              Open Admin Panel
            </Link>
          )}
        </aside>
        <div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
