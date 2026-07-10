import { Link, useNavigate } from "react-router-dom";
import { FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import { useApp } from "@/context/AppContext";
import { cartService } from "@/services/api";
import { useMemo, useState } from "react";
import Swal from "sweetalert2";
import { formatBDT } from "@/utils/currency";

export default function Cart() {
  const { cart, updateCartItem, removeCartItem, user } = useApp();
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [applied, setApplied] = useState("");
  const navigate = useNavigate();

  const subtotal = useMemo(() => cart.reduce((s, i) => s + i.line_total, 0), [cart]);
  const after = Math.max(0, subtotal - discount);
  const shipping = after >= 18000 ? 0 : 1440;
  const tax = Math.round(after * 0.08 * 100) / 100;
  const grand = Math.round((after + shipping + tax) * 100) / 100;

  const applyCoupon = async () => {
    const res = await cartService.applyCoupon(coupon, subtotal);
    if (res.success && res.data) {
      setDiscount(res.data.discount);
      setApplied(res.data.code);
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Coupon applied", showConfirmButton: false, timer: 1500 });
    } else {
      Swal.fire({ icon: "error", title: res.message || "Invalid coupon", confirmButtonColor: "#141414" });
    }
  };

  if (!user) {
    return (
      <div className="container-loom py-20 text-center">
        <h1 className="section-title mb-3">Your cart</h1>
        <p className="text-muted mb-6">Please sign in to view your cart.</p>
        <Link to="/login" className="btn-primary">Sign in</Link>
      </div>
    );
  }

  if (!cart.length) {
    return (
      <div className="container-loom py-20 text-center">
        <h1 className="section-title mb-3">Your cart is empty</h1>
        <p className="text-muted mb-6">Discover pieces that feel like you.</p>
        <Link to="/shop" className="btn-primary">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="container-loom py-8 md:py-12">
      <h1 className="section-title mb-8">Shopping Cart</h1>
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => (
            <div key={item.id} className="card-loom p-4 flex gap-4">
              <Link to={`/product/${item.slug}`} className="h-28 w-24 rounded-xl overflow-hidden shrink-0 bg-sand">
                <img src={item.thumbnail} alt={item.name} className="h-full w-full object-cover" />
              </Link>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link to={`/product/${item.slug}`} className="font-display text-xl hover:text-gold">{item.name}</Link>
                    <p className="text-xs text-muted mt-1">
                      {item.size && <>Size: {item.size} · </>}
                      {item.color && <>Color: {item.color}</>}
                    </p>
                  </div>
                  <p className="font-medium">{formatBDT(item.line_total)}</p>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center border border-line dark:border-[#333] rounded-full">
                    <button className="p-2" onClick={() => updateCartItem(item.id, Math.max(1, item.quantity - 1))}><FiMinus /></button>
                    <span className="w-8 text-center text-sm">{item.quantity}</span>
                    <button className="p-2" onClick={() => updateCartItem(item.id, item.quantity + 1)}><FiPlus /></button>
                  </div>
                  <button onClick={() => removeCartItem(item.id)} className="text-muted hover:text-rose text-sm inline-flex items-center gap-1">
                    <FiTrash2 /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card-loom p-6 h-fit space-y-4">
          <h3 className="font-display text-2xl">Order summary</h3>
          <div className="flex gap-2">
            <input className="input-loom" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
            <button onClick={applyCoupon} className="btn-outline px-4 py-2 shrink-0">Apply</button>
          </div>
          {applied && <p className="text-xs text-green-700 dark:text-green-400">Applied: {applied}</p>}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatBDT(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Discount</span><span>-{formatBDT(discount)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Shipping</span><span>{shipping === 0 ? "Free" : formatBDT(shipping)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Tax (8%)</span><span>{formatBDT(tax)}</span></div>
            <div className="flex justify-between text-base font-medium pt-2 border-t border-line dark:border-[#2a2a2a]">
              <span>Grand total</span><span>{formatBDT(grand)}</span>
            </div>
          </div>
          <button
            className="btn-primary w-full"
            onClick={() => {
              sessionStorage.setItem("loomify_checkout_coupon", applied);
              sessionStorage.setItem("loomify_checkout_discount", String(discount));
              navigate("/checkout");
            }}
          >
            Proceed to checkout
          </button>
          <p className="text-[11px] text-muted text-center">Try WELCOME10, LOOMIFY50 or FLASH20</p>
        </div>
      </div>
    </div>
  );
}
