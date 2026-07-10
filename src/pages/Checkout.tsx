import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useApp } from "@/context/AppContext";
import { orderService } from "@/services/api";
import Swal from "sweetalert2";
import { formatBDT } from "@/utils/currency";

type Form = {
  billing_name: string;
  billing_email: string;
  billing_phone: string;
  shipping_address: string;
  notes?: string;
  payment_method: "cod" | "bkash" | "nagad";
};

const mobileMoneyDetails = {
  bkash: {
    label: "bKash",
    account: "01712-345678",
    note: "Send the exact amount to our bKash merchant number.",
  },
  nagad: {
    label: "Nagad",
    account: "01711-987654",
    note: "Send the exact amount to our Nagad merchant number.",
  },
} as const;

export default function Checkout() {
  const { cart, user, refreshCart } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const discount = Number(sessionStorage.getItem("loomify_checkout_discount") || 0);
  const coupon = sessionStorage.getItem("loomify_checkout_coupon") || "";

  const { register, handleSubmit } = useForm<Form>({
    defaultValues: {
      billing_name: user?.full_name || "",
      billing_email: user?.email || "",
      billing_phone: user?.phone || "",
      shipping_address: "",
      payment_method: "cod",
    },
  });

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  const subtotal = useMemo(() => cart.reduce((s, i) => s + i.line_total, 0), [cart]);
  const after = Math.max(0, subtotal - discount);
  const shipping = after >= 18000 ? 0 : 1440;
  const tax = Math.round(after * 0.08 * 100) / 100;
  const grand = Math.round((after + shipping + tax) * 100) / 100;

  if (!cart.length) {
    return (
      <div className="container-loom py-20 text-center">
        <h1 className="section-title mb-4">Nothing to checkout</h1>
        <Link to="/shop" className="btn-primary">Shop now</Link>
      </div>
    );
  }

  const onSubmit = async (data: Form) => {
    setLoading(true);
    const payload: Form & { payment_reference?: string } = { ...data };
    if (data.payment_method === "bkash" || data.payment_method === "nagad") {
      const paymentConfig = mobileMoneyDetails[data.payment_method];
      const pay = await Swal.fire({
        title: `${paymentConfig.label} Payment`,
        html: `
          <div class="text-left space-y-3">
            <p>Pay <strong>${formatBDT(grand)}</strong> using our demo ${paymentConfig.label} checkout.</p>
            <p class="text-sm opacity-70">Merchant account: <strong>${paymentConfig.account}</strong></p>
            <p class="text-sm opacity-70">${paymentConfig.note}</p>
            <input id="sender-number" class="swal2-input" placeholder="Sender number" />
            <input id="transaction-id" class="swal2-input" placeholder="Transaction ID" />
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: `Confirm ${paymentConfig.label} payment`,
        confirmButtonColor: "#141414",
        focusConfirm: false,
        preConfirm: () => {
          const senderNumber = (document.getElementById("sender-number") as HTMLInputElement | null)?.value.trim();
          const transactionId = (document.getElementById("transaction-id") as HTMLInputElement | null)?.value.trim();
          if (!senderNumber || !transactionId) {
            Swal.showValidationMessage("Sender number and transaction ID are required.");
            return false;
          }
          return { senderNumber, transactionId };
        },
      });
      if (!pay.isConfirmed) {
        setLoading(false);
        return;
      }
      payload.payment_reference = pay.value?.transactionId || undefined;
    }

    const res = await orderService.checkout({
      ...payload,
      coupon_code: coupon || undefined,
    });
    setLoading(false);
    if (res.success) {
      sessionStorage.removeItem("loomify_checkout_coupon");
      sessionStorage.removeItem("loomify_checkout_discount");
      await refreshCart();
      await Swal.fire({
        icon: "success",
        title: "Order placed!",
        text: `Order #${res.data?.order?.order_number} confirmed.`,
        confirmButtonColor: "#141414",
      });
      navigate(`/dashboard/orders`);
    } else {
      Swal.fire({ icon: "error", title: res.message || "Checkout failed", confirmButtonColor: "#141414" });
    }
  };

  return (
    <div className="container-loom py-8 md:py-12">
      <h1 className="section-title mb-8">Checkout</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card-loom p-6 space-y-4">
            <h3 className="font-display text-2xl">Billing information</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <input className="input-loom" placeholder="Full name" {...register("billing_name", { required: true })} />
              <input className="input-loom" type="email" placeholder="Email" {...register("billing_email", { required: true })} />
              <input className="input-loom sm:col-span-2" placeholder="Phone" {...register("billing_phone", { required: true })} />
              <textarea className="input-loom sm:col-span-2 min-h-28" placeholder="Shipping address" {...register("shipping_address", { required: true })} />
              <textarea className="input-loom sm:col-span-2 min-h-20" placeholder="Order notes (optional)" {...register("notes")} />
            </div>
          </div>
          <div className="card-loom p-6 space-y-3">
            <h3 className="font-display text-2xl">Payment method</h3>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-line dark:border-[#2a2a2a] cursor-pointer">
              <input type="radio" value="cod" {...register("payment_method")} />
              <div>
                <p className="font-medium">Cash on Delivery</p>
                <p className="text-xs text-muted">Pay when your order arrives</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-line dark:border-[#2a2a2a] cursor-pointer">
              <input type="radio" value="bkash" {...register("payment_method")} />
              <div>
                <p className="font-medium">bKash</p>
                <p className="text-xs text-muted">Mobile money checkout</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-line dark:border-[#2a2a2a] cursor-pointer">
              <input type="radio" value="nagad" {...register("payment_method")} />
              <div>
                <p className="font-medium">Nagad</p>
                <p className="text-xs text-muted">Mobile money checkout</p>
              </div>
            </label>
          </div>
        </div>

        <div className="card-loom p-6 h-fit space-y-4">
          <h3 className="font-display text-2xl">Order summary</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 text-sm">
                <span className="text-muted">{item.name} × {item.quantity}</span>
                <span>{formatBDT(item.line_total)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2 text-sm border-t border-line dark:border-[#2a2a2a] pt-4">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatBDT(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Discount</span><span>-{formatBDT(discount)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Shipping</span><span>{shipping === 0 ? "Free" : formatBDT(shipping)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Tax</span><span>{formatBDT(tax)}</span></div>
            <div className="flex justify-between font-medium text-base pt-2"><span>Total</span><span>{formatBDT(grand)}</span></div>
          </div>
          <button disabled={loading} className="btn-primary w-full">{loading ? "Placing order..." : "Place order"}</button>
        </div>
      </form>
    </div>
  );
}
