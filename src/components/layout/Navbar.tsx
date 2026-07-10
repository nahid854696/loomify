import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FiHeart, FiMenu, FiMoon, FiSearch, FiShoppingBag, FiSun, FiUser, FiX } from "react-icons/fi";
import Logo from "@/components/ui/Logo";
import { useApp } from "@/context/AppContext";
import { categoryService } from "@/services/api";
import type { Category } from "@/data/demoData";

export default function Navbar() {
  const { cartCount, theme, toggleTheme, user, searchQuery, setSearchQuery, wishlistIds } = useApp();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    categoryService.list().then((r) => setCategories(r.data?.categories || []));
  }, []);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setOpen(false);
    }
  };

  const navLink = ({ isActive }: { isActive: boolean }) =>
    `text-sm tracking-[0.12em] uppercase transition hover:text-gold ${isActive ? "text-gold" : "text-ink/80 dark:text-cream/80"}`;

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-cream/90 dark:bg-[#0d0d0d]/90 backdrop-blur-xl border-b border-line dark:border-[#222] shadow-sm"
          : "bg-cream/70 dark:bg-[#0d0d0d]/70 backdrop-blur-md"
      }`}
    >
      <div className="bg-ink text-cream text-[11px] tracking-[0.18em] uppercase text-center py-2 hidden sm:block">
        Free shipping over ৳18,000 · Easy 14-day returns · New season edit live
      </div>
      <div className="container-loom">
        <div className="flex items-center justify-between h-16 md:h-20 gap-4">
          <button className="lg:hidden text-xl" onClick={() => setOpen(true)} aria-label="Menu">
            <FiMenu />
          </button>

          <Logo />

          <nav className="hidden lg:flex items-center gap-7">
            <NavLink to="/" className={navLink} end>Home</NavLink>
            <NavLink to="/shop" className={navLink}>Shop</NavLink>
            <NavLink to="/shop?category=men" className={navLink}>Men</NavLink>
            <NavLink to="/shop?category=women" className={navLink}>Women</NavLink>
            <NavLink to="/shop?flash=1" className={navLink}>Sale</NavLink>
            <NavLink to="/about" className={navLink}>About</NavLink>
            <NavLink to="/contact" className={navLink}>Contact</NavLink>
          </nav>

          <div className="flex items-center gap-2 md:gap-3">
            <button onClick={() => setSearchOpen((s) => !s)} className="p-2 rounded-full hover:bg-sand dark:hover:bg-[#1f1f1f]" aria-label="Search">
              <FiSearch />
            </button>
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-sand dark:hover:bg-[#1f1f1f]" aria-label="Theme">
              {theme === "light" ? <FiMoon /> : <FiSun />}
            </button>
            <Link to="/wishlist" className="p-2 rounded-full hover:bg-sand dark:hover:bg-[#1f1f1f] relative" aria-label="Wishlist">
              <FiHeart />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-rose text-white text-[10px] flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>
            <Link to="/cart" className="p-2 rounded-full hover:bg-sand dark:hover:bg-[#1f1f1f] relative" aria-label="Cart">
              <FiShoppingBag />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-ink dark:bg-gold text-cream text-[10px] flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              to={user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/login"}
              className="p-2 rounded-full hover:bg-sand dark:hover:bg-[#1f1f1f]"
              aria-label="Account"
            >
              <FiUser />
            </Link>
          </div>
        </div>

        {searchOpen && (
<form onSubmit={onSearch} className="pb-4 pt-2 lg:pt-4">
  <div className="relative">
    <FiSearch
      size={20}
      className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
    />

    <input
      autoFocus
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      placeholder="Search dresses, sneakers, brands..."
      className="w-full h-14 rounded-xl border border-gray-700 bg-[#1a1a1a] text-white placeholder:text-gray-400 pl-14 pr-4 focus:outline-none focus:ring-2 focus:ring-amber-500"
    />
  </div>
</form>
        )}
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[82%] max-w-sm bg-cream dark:bg-[#121212] p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-8">
              <Logo />
              <button onClick={() => setOpen(false)} className="text-xl"><FiX /></button>
            </div>
            <form onSubmit={onSearch} className="mb-6">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="input-loom"
              />
            </form>
            <div className="space-y-4">
              {[
                ["/", "Home"],
                ["/shop", "Shop All"],
                ["/shop?flash=1", "Flash Sale"],
                ["/about", "About"],
                ["/contact", "Contact"],
                [user ? "/dashboard" : "/login", user ? "My Account" : "Login"],
              ].map(([to, label]) => (
                <Link key={to} to={to} onClick={() => setOpen(false)} className="block text-lg font-display tracking-wide">
                  {label}
                </Link>
              ))}
            </div>
            <div className="mt-8 pt-6 border-t border-line dark:border-[#2a2a2a]">
              <p className="text-xs uppercase tracking-[0.2em] text-muted mb-3">Categories</p>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    to={`/shop?category=${c.slug}`}
                    onClick={() => setOpen(false)}
                    className="text-sm py-2 px-3 rounded-lg bg-sand/60 dark:bg-[#1a1a1a]"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
