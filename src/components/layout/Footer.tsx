import { Link } from "react-router-dom";
import { FiInstagram, FiFacebook, FiTwitter, FiYoutube } from "react-icons/fi";
import Logo from "@/components/ui/Logo";
import { useState } from "react";
import { newsletterService } from "@/services/api";
import Swal from "sweetalert2";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await newsletterService.subscribe(email);
    setLoading(false);
    Swal.fire({
      icon: res.success ? "success" : "error",
      title: res.message,
      confirmButtonColor: "#141414",
    });
    if (res.success) setEmail("");
  };

  return (
    <footer className="mt-20 bg-ink text-cream">
      <div className="container-loom py-14 md:py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Logo light />
            <p className="text-cream/70 text-sm leading-relaxed max-w-xs">
              Loomify curates elevated fashion essentials with timeless silhouettes, refined fabrics, and modern craftsmanship.
            </p>
            <div className="flex gap-3 pt-2">
              {[FiInstagram, FiFacebook, FiTwitter, FiYoutube].map((Icon, i) => (
                <a key={i} href="#" className="h-10 w-10 rounded-full border border-cream/20 flex items-center justify-center hover:bg-cream hover:text-ink transition">
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-xl mb-4">Shop</h4>
            <ul className="space-y-2 text-sm text-cream/70">
              <li><Link to="/shop?category=women" className="hover:text-champagne">Women</Link></li>
              <li><Link to="/shop?category=men" className="hover:text-champagne">Men</Link></li>
              <li><Link to="/shop?category=kids" className="hover:text-champagne">Kids</Link></li>
              <li><Link to="/shop?flash=1" className="hover:text-champagne">Flash Sale</Link></li>
              <li><Link to="/shop?new=1" className="hover:text-champagne">New Arrivals</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xl mb-4">Help</h4>
            <ul className="space-y-2 text-sm text-cream/70">
              <li><Link to="/contact" className="hover:text-champagne">Contact Us</Link></li>
              <li><Link to="/about" className="hover:text-champagne">About Loomify</Link></li>
              <li><Link to="/dashboard/orders" className="hover:text-champagne">Track Order</Link></li>
              <li><Link to="/faq" className="hover:text-champagne">FAQs</Link></li>
              <li><Link to="/privacy" className="hover:text-champagne">Privacy Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xl mb-4">Newsletter</h4>
            <p className="text-sm text-cream/70 mb-4">Style notes, early access drops, and member-only offers.</p>
            <form onSubmit={subscribe} className="flex flex-col gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                className="rounded-full bg-white/5 border border-white/15 px-4 py-3 text-sm outline-none focus:border-champagne"
              />
              <button disabled={loading} className="btn-primary bg-cream text-ink border-cream hover:bg-champagne">
                {loading ? "Joining..." : "Subscribe"}
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-cream/50 tracking-wide">
          <p>© {new Date().getFullYear()} Loomify. All rights reserved. University Final Year Project.</p>
          <p>Crafted with Core PHP · React · MySQL</p>
        </div>
      </div>
    </footer>
  );
}
