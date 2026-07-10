import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FiBox,
  FiGrid,
  FiHome,
  FiLogOut,
  FiMail,
  FiPercent,
  FiSettings,
  FiShoppingBag,
  FiUsers,
} from "react-icons/fi";
import Logo from "@/components/ui/Logo";
import { useApp } from "@/context/AppContext";

const links = [
  { to: "/admin", label: "Overview", icon: FiHome, end: true },
  { to: "/admin/products", label: "Products", icon: FiBox },
  { to: "/admin/categories", label: "Categories", icon: FiGrid },
  { to: "/admin/orders", label: "Orders", icon: FiShoppingBag },
  { to: "/admin/users", label: "Users", icon: FiUsers },
  { to: "/admin/coupons", label: "Coupons", icon: FiPercent },
  { to: "/admin/messages", label: "Messages", icon: FiMail },
  { to: "/admin/settings", label: "Settings", icon: FiSettings },
];

export default function AdminLayout() {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f4f1ec] dark:bg-[#0a0a0a] text-ink dark:text-[#f3efe8]">
      <div className="grid lg:grid-cols-[260px_1fr] min-h-screen">
        <aside className="bg-ink text-cream p-5 lg:sticky lg:top-0 lg:h-screen overflow-y-auto">
          <Logo light className="mb-8" />
          <p className="text-[11px] tracking-[0.2em] uppercase text-cream/50 mb-3">Admin Panel</p>
          <nav className="space-y-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                    isActive ? "bg-cream text-ink" : "hover:bg-white/10"
                  }`
                }
              >
                <l.icon /> {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="text-sm mb-1">{user?.full_name}</p>
            <p className="text-xs text-cream/50 mb-4">{user?.email}</p>
            <button
              className="flex items-center gap-2 text-sm text-cream/80 hover:text-white"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
            >
              <FiLogOut /> Logout
            </button>
          </div>
        </aside>
        <main className="p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
