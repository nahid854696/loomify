import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { FiDownload, FiPackage } from "react-icons/fi";
import { useApp } from "@/context/AppContext";
import { orderService, userService, wishlistService } from "@/services/api";
import type { Address, Notification, Order, Product } from "@/data/demoData";
import ProductCard from "@/components/ui/ProductCard";
import Swal from "sweetalert2";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatBDT, formatBDTForPdf } from "@/utils/currency";

function paymentLabel(method: string): string {
  const labels: Record<string, string> = {
    cod: "Cash on Delivery",
    bkash: "bKash",
    nagad: "Nagad",
  };
  return labels[method] || method;
}

export function DashboardHome() {
  const { user } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    orderService.myOrders().then((r) => setOrders(r.data?.orders || []));
    userService.notifications().then((r) => setNotifications(r.data?.notifications || []));
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          ["Orders", orders.length, "/dashboard/orders"],
          ["Pending", orders.filter((o) => o.status === "pending" || o.status === "processing").length, "/dashboard/orders"],
          ["Notifications", notifications.filter((n) => !n.is_read).length, "/dashboard/notifications"],
        ].map(([label, value, to]) => (
          <Link key={label as string} to={to as string} className="card-loom p-5 hover:border-gold transition">
            <p className="text-xs tracking-[0.2em] uppercase text-muted">{label as string}</p>
            <p className="font-display text-4xl mt-2">{value as number}</p>
          </Link>
        ))}
      </div>
      <div className="card-loom p-6">
        <h3 className="font-display text-2xl mb-4">Recent orders</h3>
        {orders.slice(0, 3).map((o) => (
          <div key={o.id} className="flex items-center justify-between py-3 border-b border-line dark:border-[#2a2a2a] last:border-0">
            <div>
              <p className="font-medium">#{o.order_number}</p>
              <p className="text-xs text-muted capitalize">{o.status} · {formatBDT(o.grand_total)}</p>
            </div>
            <Link to="/dashboard/orders" className="text-sm text-gold">View</Link>
          </div>
        ))}
        {!orders.length && <p className="text-muted text-sm">No orders yet. <Link to="/shop" className="text-gold">Start shopping</Link></p>}
      </div>
      <div className="card-loom p-6">
        <h3 className="font-display text-2xl mb-2">Profile snapshot</h3>
        <p className="text-sm text-muted">{user?.email} · @{user?.username}</p>
      </div>
    </div>
  );
}

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    orderService.myOrders().then((r) => setOrders(r.data?.orders || []));
  }, []);

  const downloadInvoice = (order: Order) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("LOOMIFY Invoice", 14, 20);
    doc.setFontSize(11);
    doc.text(`Order: #${order.order_number}`, 14, 32);
    doc.text(`Date: ${new Date(order.created_at).toLocaleString()}`, 14, 40);
    doc.text(`Customer: ${order.billing_name}`, 14, 48);
    doc.text(`Email: ${order.billing_email}`, 14, 56);
    doc.text(`Ship to: ${order.shipping_address}`, 14, 64, { maxWidth: 180 });
    autoTable(doc, {
      startY: 75,
      head: [["Item", "Qty", "Price (BDT)", "Total (BDT)"]],
      body: (order.items || []).map((i) => [i.product_name, String(i.quantity), formatBDTForPdf(i.price), formatBDTForPdf(i.total)]),
    });
    const y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 100;
    doc.text(`Grand Total: ${formatBDTForPdf(order.grand_total)}`, 14, y + 12);
    doc.text(`Status: ${order.status}`, 14, y + 20);
    doc.save(`loomify-${order.order_number}.pdf`);
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-3xl">Order history</h2>
      {orders.map((order) => (
        <div key={order.id} className="card-loom p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <p className="font-medium inline-flex items-center gap-2"><FiPackage /> #{order.order_number}</p>
              <p className="text-xs text-muted mt-1">{new Date(order.created_at).toLocaleString()}</p>
            </div>
            <div className="text-right">
              <span className="text-xs uppercase tracking-wider px-2 py-1 rounded-full bg-sand dark:bg-[#1f1f1f] capitalize">{order.status}</span>
              <p className="font-medium mt-2">{formatBDT(order.grand_total)}</p>
            </div>
          </div>
          <div className="space-y-2 mb-4">
            {(order.items || []).map((item) => (
              <div key={item.id} className="flex items-center gap-3 text-sm">
                {item.product_image && <img src={item.product_image} alt="" className="h-12 w-10 rounded object-cover" />}
                <div className="flex-1">
                  <p>{item.product_name}</p>
                  <p className="text-xs text-muted">Qty {item.quantity} · {item.size} · {item.color}</p>
                </div>
                <p>{formatBDT(item.total)}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => downloadInvoice(order)} className="btn-outline py-2 px-4 text-xs">
              <FiDownload /> Invoice PDF
            </button>
            <span className="text-xs text-muted self-center capitalize">
              Payment: {paymentLabel(order.payment_method)} · {order.payment_status}
              {order.payment_reference ? ` · Ref: ${order.payment_reference}` : ""}
            </span>
          </div>
        </div>
      ))}
      {!orders.length && <div className="card-loom p-8 text-center text-muted">No orders yet.</div>}
    </div>
  );
}

export function DashboardWishlist() {
  const [items, setItems] = useState<Product[]>([]);
  useEffect(() => {
    wishlistService.list().then((r) => setItems(r.data?.items || []));
  }, []);
  return (
    <div>
      <h2 className="font-display text-3xl mb-6">Wishlist</h2>
      {items.length ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      ) : (
        <div className="card-loom p-8 text-center text-muted">Wishlist is empty.</div>
      )}
    </div>
  );
}

export function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const { register, handleSubmit, reset } = useForm<Partial<Address>>();

  const load = () => userService.addresses().then((r) => setAddresses(r.data?.addresses || []));
  useEffect(() => { load(); }, []);

  const onSubmit = async (data: Partial<Address>) => {
    const res = await userService.addAddress(data);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) {
      reset();
      load();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl">Addresses</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {addresses.map((a) => (
          <div key={a.id} className="card-loom p-5">
            <div className="flex justify-between gap-3">
              <p className="font-medium">{a.label} {a.is_default ? "· Default" : ""}</p>
              <button
                className="text-xs text-rose"
                onClick={async () => {
                  await userService.deleteAddress(a.id);
                  load();
                }}
              >
                Delete
              </button>
            </div>
            <p className="text-sm mt-2">{a.full_name}</p>
            <p className="text-sm text-muted">{a.address_line1}, {a.city}, {a.state} {a.postal_code}</p>
            <p className="text-sm text-muted">{a.phone}</p>
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="card-loom p-6 grid sm:grid-cols-2 gap-3">
        <h3 className="font-display text-xl sm:col-span-2">Add address</h3>
        <input className="input-loom" placeholder="Label" {...register("label")} />
        <input className="input-loom" placeholder="Full name" {...register("full_name", { required: true })} />
        <input className="input-loom" placeholder="Phone" {...register("phone", { required: true })} />
        <input className="input-loom" placeholder="Postal code" {...register("postal_code", { required: true })} />
        <input className="input-loom sm:col-span-2" placeholder="Address line" {...register("address_line1", { required: true })} />
        <input className="input-loom" placeholder="City" {...register("city", { required: true })} />
        <input className="input-loom" placeholder="State" {...register("state", { required: true })} />
        <button className="btn-primary sm:col-span-2">Save address</button>
      </form>
    </div>
  );
}

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  useEffect(() => {
    userService.notifications().then((r) => setItems(r.data?.notifications || []));
  }, []);
  return (
    <div className="space-y-4">
      <h2 className="font-display text-3xl">Notifications</h2>
      {items.map((n) => (
        <div key={n.id} className="card-loom p-5">
          <div className="flex justify-between gap-3">
            <p className="font-medium">{n.title}</p>
            <span className="text-[11px] uppercase tracking-wider text-muted">{n.type}</span>
          </div>
          <p className="text-sm text-muted mt-1">{n.message}</p>
        </div>
      ))}
      {!items.length && <div className="card-loom p-8 text-center text-muted">No notifications.</div>}
    </div>
  );
}

export function ProfilePage() {
  const { user, setUser } = useApp();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      full_name: user?.full_name || "",
      username: user?.username || "",
      phone: user?.phone || "",
    },
  });

  const onSubmit = async (data: Record<string, string>) => {
    const res = await userService.updateProfile(data);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      Swal.fire({ icon: "success", title: "Profile updated", confirmButtonColor: "#141414" });
    } else {
      Swal.fire({ icon: "error", title: res.message || "Failed", confirmButtonColor: "#141414" });
    }
  };

  return (
    <div className="card-loom p-6 max-w-xl">
      <h2 className="font-display text-3xl mb-6">Edit profile</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <input className="input-loom" placeholder="Full name" {...register("full_name")} />
        <input className="input-loom" placeholder="Username" {...register("username")} />
        <input className="input-loom" placeholder="Phone" {...register("phone")} />
        <input className="input-loom" value={user?.email || ""} disabled />
        <button className="btn-primary">Save changes</button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { register, handleSubmit, reset } = useForm<{ current_password: string; new_password: string; confirm_password: string }>();

  const onSubmit = async (data: { current_password: string; new_password: string; confirm_password: string }) => {
    const res = await userService.changePassword(data);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) reset();
  };

  return (
    <div className="card-loom p-6 max-w-xl">
      <h2 className="font-display text-3xl mb-6">Change password</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <input className="input-loom" type="password" placeholder="Current password" {...register("current_password", { required: true })} />
        <input className="input-loom" type="password" placeholder="New password" {...register("new_password", { required: true, minLength: 8 })} />
        <input className="input-loom" type="password" placeholder="Confirm password" {...register("confirm_password", { required: true })} />
        <button className="btn-primary">Update password</button>
      </form>
    </div>
  );
}
