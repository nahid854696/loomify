import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FiAlertTriangle, FiDownload } from "react-icons/fi";
import { adminService, categoryService, brandService } from "@/services/api";
import type { Category, Coupon, Order, Product, User, Brand } from "@/data/demoData";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatBDT, formatBDTForPdf } from "@/utils/currency";

export function AdminOverview() {
  const [data, setData] = useState<{
    stats: Record<string, number>;
    monthly_sales: { month: string; revenue: number; orders: number }[];
    recent_orders: Order[];
    recent_customers: User[];
    low_stock_products: Product[];
  } | null>(null);

  useEffect(() => {
    adminService.dashboard().then((r) => {
      if (r.success) setData(r.data);
    });
  }, []);

  if (!data) return <div className="card-loom p-8 animate-pulse">Loading dashboard...</div>;

  const cards = [
    ["Revenue", formatBDT(data.stats.total_revenue)],
    ["Orders", data.stats.total_orders],
    ["Products", data.stats.total_products],
    ["Customers", data.stats.total_users],
    ["Pending", data.stats.pending_orders],
    ["Delivered", data.stats.delivered_orders],
    ["Verified", data.stats.verified_users],
    ["Low stock", data.stats.low_stock],
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Analytics</p>
        <h1 className="font-display text-4xl">Dashboard Overview</h1>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(([label, value]) => (
          <div key={label as string} className="card-loom p-5">
            <p className="text-xs tracking-[0.18em] uppercase text-muted">{label as string}</p>
            <p className="font-display text-3xl mt-2">{value as string | number}</p>
          </div>
        ))}
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 card-loom p-5">
          <h3 className="font-display text-2xl mb-4">Monthly sales</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_sales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d9" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => [formatBDT(Number(value)), "Revenue"]} />
                <Bar dataKey="revenue" fill="#b8956c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card-loom p-5">
          <h3 className="font-display text-2xl mb-4 inline-flex items-center gap-2">
            <FiAlertTriangle className="text-rose" /> Low stock
          </h3>
          <div className="space-y-3">
            {data.low_stock_products.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span className="truncate pr-3">{p.name}</span>
                <span className="text-rose font-medium">{p.stock}</span>
              </div>
            ))}
            {!data.low_stock_products.length && <p className="text-sm text-muted">Stock looks healthy.</p>}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-loom p-5">
          <h3 className="font-display text-2xl mb-4">Recent orders</h3>
          {data.recent_orders.map((o) => (
            <div key={o.id} className="flex justify-between py-2 border-b border-line dark:border-[#2a2a2a] text-sm last:border-0">
              <div>
                <p className="font-medium">#{o.order_number}</p>
                <p className="text-xs text-muted">{o.customer_name || o.billing_name}</p>
              </div>
              <div className="text-right">
                <p>{formatBDT(o.grand_total)}</p>
                <p className="text-xs capitalize text-muted">{o.status}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="card-loom p-5">
          <h3 className="font-display text-2xl mb-4">Recent customers</h3>
          {data.recent_customers.map((u) => (
            <div key={u.id} className="flex justify-between py-2 border-b border-line dark:border-[#2a2a2a] text-sm last:border-0">
              <div>
                <p className="font-medium">{u.full_name}</p>
                <p className="text-xs text-muted">{u.email}</p>
              </div>
              <span className="text-xs">{u.is_verified ? "Verified" : "Unverified"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const { register, handleSubmit, reset, setValue } = useForm();

  const load = async () => {
    const [p, c, b] = await Promise.all([adminService.products(), categoryService.list(), brandService.list()]);
    setProducts(p.data?.products || []);
    setCategories(c.data?.categories || []);
    setBrands(b.data?.brands || []);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    reset({
      name: "", sku: "", category_id: categories[0]?.id || 1, brand_id: brands[0]?.id || 1,
      price: 99, discount_price: "", stock: 20, description: "", thumbnail: "",
      is_featured: false, is_new: true, is_trending: false, is_flash_sale: false, status: "active",
    });
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    Object.entries(p).forEach(([k, v]) => setValue(k, v as never));
  };

  const onSubmit = async (data: Record<string, unknown>) => {
    const payload = {
      ...data,
      price: Number(data.price),
      discount_price: data.discount_price === "" || data.discount_price == null ? null : Number(data.discount_price),
      stock: Number(data.stock),
      category_id: Number(data.category_id),
      brand_id: Number(data.brand_id),
      sizes: typeof data.sizes === "string" ? String(data.sizes).split(",").map((s) => s.trim()).filter(Boolean) : data.sizes,
      colors: typeof data.colors === "string" ? String(data.colors).split(",").map((s) => s.trim()).filter(Boolean) : data.colors,
    };
    const res = editing
      ? await adminService.updateProduct(editing.id, payload)
      : await adminService.createProduct(payload);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) {
      setEditing(null);
      reset();
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">Products</h1>
        <button className="btn-primary" onClick={openCreate}>Add product</button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card-loom p-5 grid md:grid-cols-3 gap-3">
        <h3 className="font-display text-xl md:col-span-3">{editing ? `Edit #${editing.id}` : "New product"}</h3>
        <input className="input-loom" placeholder="Name" {...register("name", { required: true })} />
        <input className="input-loom" placeholder="SKU" {...register("sku", { required: true })} />
        <input className="input-loom" placeholder="Thumbnail URL" {...register("thumbnail")} />
        <select className="input-loom" {...register("category_id")}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input-loom" {...register("brand_id")}>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <input className="input-loom" type="number" step="0.01" placeholder="Price (BDT)" {...register("price", { required: true })} />
        <input className="input-loom" type="number" step="0.01" placeholder="Discount price (BDT)" {...register("discount_price")} />
        <input className="input-loom" type="number" placeholder="Stock" {...register("stock")} />
        <input className="input-loom" placeholder="Sizes (comma separated)" {...register("sizes")} defaultValue="S,M,L" />
        <input className="input-loom" placeholder="Colors (comma separated)" {...register("colors")} defaultValue="Black,White" />
        <select className="input-loom" {...register("status")}>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
        </select>
        <textarea className="input-loom md:col-span-3 min-h-24" placeholder="Description" {...register("description")} />
        <div className="md:col-span-3 flex flex-wrap gap-4 text-sm">
          {["is_featured", "is_trending", "is_new", "is_flash_sale"].map((f) => (
            <label key={f} className="inline-flex items-center gap-2">
              <input type="checkbox" {...register(f)} /> {f.replace("is_", "").replace("_", " ")}
            </label>
          ))}
        </div>
        <button className="btn-primary md:col-span-3">{editing ? "Update product" : "Create product"}</button>
      </form>

      <div className="card-loom overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand/50 dark:bg-[#1a1a1a] text-left">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-line dark:border-[#2a2a2a]">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <img src={p.thumbnail} alt="" className="h-12 w-10 rounded object-cover" />
                    <span>{p.name}</span>
                  </div>
                </td>
                <td className="p-3">{p.sku}</td>
                <td className="p-3">{formatBDT(p.discount_price ?? p.price)}</td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3 capitalize">{p.status}</td>
                <td className="p-3 space-x-2">
                  <button className="text-gold" onClick={() => openEdit(p)}>Edit</button>
                  <button
                    className="text-rose"
                    onClick={async () => {
                      const conf = await Swal.fire({ title: "Delete product?", showCancelButton: true, confirmButtonColor: "#141414" });
                      if (conf.isConfirmed) {
                        await adminService.deleteProduct(p.id);
                        load();
                      }
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const { register, handleSubmit, reset } = useForm<{ name: string; description: string }>();

  const load = () => categoryService.list().then((r) => setCategories(r.data?.categories || []));
  useEffect(() => { load(); }, []);

  const onSubmit = async (data: { name: string; description: string }) => {
    const res = await categoryService.create(data);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) {
      reset();
      load();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Categories</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="card-loom p-5 grid md:grid-cols-3 gap-3">
        <input className="input-loom" placeholder="Name" {...register("name", { required: true })} />
        <input className="input-loom" placeholder="Description" {...register("description")} />
        <button className="btn-primary">Add category</button>
      </form>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <div key={c.id} className="card-loom p-5">
            <div className="flex justify-between gap-3">
              <div>
                <h3 className="font-display text-xl">{c.name}</h3>
                <p className="text-xs text-muted mt-1">{c.slug} · {c.product_count || 0} products</p>
              </div>
               <button
                 className="text-rose text-sm"
                 onClick={async () => {
                   const conf = await Swal.fire({
                     title: "Delete category?",
                     text: "This action cannot be undone.",
                     showCancelButton: true,
                     confirmButtonColor: "#141414",
                   });
                   if (conf.isConfirmed) {
                     const res = await categoryService.remove(c.id);
                     if (res.success) {
                       Swal.fire({ icon: "success", title: "Category deleted.", confirmButtonColor: "#141414", timer: 1200, toast: true, position: "top-end" });
                       load();
                     } else {
                       Swal.fire({ icon: "error", title: res.message || "Delete failed", confirmButtonColor: "#141414" });
                     }
                   }
                 }}
               >
                 Delete
               </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("");

  const load = () => adminService.orders(status || undefined).then((r) => setOrders(r.data?.orders || []));
  useEffect(() => { load(); }, [status]);

  const exportExcel = () => {
    const rows = orders.map((o) => ({
      Order: o.order_number,
      Customer: o.customer_name || o.billing_name,
      Status: o.status,
      Payment: o.payment_method,
      "Total (BDT)": o.grand_total,
      Date: o.created_at,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Orders");
    XLSX.writeFile(book, "loomify-orders.xlsx");
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.text("Loomify Orders Report", 14, 16);
    autoTable(doc, {
      startY: 24,
      head: [["Order", "Customer", "Status", "Total (BDT)"]],
      body: orders.map((o) => [o.order_number, o.customer_name || o.billing_name, o.status, formatBDTForPdf(o.grand_total)]),
    });
    doc.save("loomify-orders.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">Orders</h1>
        <div className="flex flex-wrap gap-2">
          <select className="input-loom w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {["pending", "processing", "shipped", "delivered", "cancelled"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button className="btn-outline py-2" onClick={exportExcel}><FiDownload /> Excel</button>
          <button className="btn-outline py-2" onClick={exportPdf}><FiDownload /> PDF</button>
        </div>
      </div>
      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="card-loom p-5">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-medium">#{o.order_number}</p>
                <p className="text-sm text-muted">{o.customer_name || o.billing_name} · {o.billing_email}</p>
                <p className="text-xs text-muted mt-1">{new Date(o.created_at).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatBDT(o.grand_total)}</p>
                <select
                  className="input-loom mt-2 w-auto capitalize"
                  value={o.status}
                  onChange={async (e) => {
                    await adminService.updateOrderStatus(o.id, e.target.value);
                    load();
                    Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Status updated", showConfirmButton: false, timer: 1200 });
                  }}
                >
                  {["pending", "processing", "shipped", "delivered", "cancelled"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
        {!orders.length && <div className="card-loom p-8 text-center text-muted">No orders found.</div>}
      </div>
    </div>
  );
}

export function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  useEffect(() => {
    adminService.users().then((r) => setUsers(r.data?.users || []));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Users</h1>
      <div className="card-loom overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand/50 dark:bg-[#1a1a1a] text-left">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Verified</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line dark:border-[#2a2a2a]">
                <td className="p-3">{u.full_name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3 capitalize">{u.role}</td>
                <td className="p-3">{u.is_verified ? "Yes" : "No"}</td>
                <td className="p-3 capitalize">{u.status}</td>
                <td className="p-3">
                  {u.role !== "admin" && (
                    <button
                      className="text-gold"
                      onClick={async () => {
                        const next = u.status === "active" ? "blocked" : "active";
                        await adminService.updateUserStatus(u.id, next);
                        const res = await adminService.users();
                        setUsers(res.data?.users || []);
                      }}
                    >
                      {u.status === "active" ? "Block" : "Unblock"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const { register, handleSubmit, reset } = useForm<Partial<Coupon>>();

  const load = () => adminService.coupons().then((r) => setCoupons(r.data?.coupons || []));
  useEffect(() => { load(); }, []);

  const onSubmit = async (data: Partial<Coupon>) => {
    const res = await adminService.createCoupon(data);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) {
      reset();
      load();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Coupons</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="card-loom p-5 grid md:grid-cols-4 gap-3">
        <input className="input-loom" placeholder="Code" {...register("code", { required: true })} />
        <select className="input-loom" {...register("type")}>
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed</option>
        </select>
        <input className="input-loom" type="number" placeholder="Value" {...register("value", { required: true })} />
        <input className="input-loom" type="number" placeholder="Min order" {...register("min_order")} />
        <button className="btn-primary md:col-span-4">Create coupon</button>
      </form>
      <div className="grid md:grid-cols-2 gap-4">
        {coupons.map((c) => (
          <div key={c.id} className="card-loom p-5 flex justify-between gap-3">
            <div>
              <p className="font-display text-2xl tracking-wider">{c.code}</p>
              <p className="text-sm text-muted mt-1">
                {c.type === "percentage" ? `${c.value}%` : formatBDT(c.value)} off · min {formatBDT(c.min_order)}
              </p>
            </div>
            <button
              className="text-rose text-sm"
              onClick={async () => {
                await adminService.deleteCoupon(c.id);
                load();
              }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMessages() {
  const [messages, setMessages] = useState<{ id: number; name: string; email: string; subject: string; message: string; created_at: string }[]>([]);
  useEffect(() => {
    adminService.messages().then((r) => setMessages(r.data?.messages || []));
  }, []);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl">Contact messages</h1>
      {messages.map((m) => (
        <div key={m.id} className="card-loom p-5">
          <div className="flex justify-between gap-3 mb-2">
            <p className="font-medium">{m.subject}</p>
            <span className="text-xs text-muted">{new Date(m.created_at).toLocaleString()}</span>
          </div>
          <p className="text-sm text-muted mb-2">{m.name} · {m.email}</p>
          <p className="text-sm">{m.message}</p>
        </div>
      ))}
      {!messages.length && <div className="card-loom p-8 text-center text-muted">No messages yet.</div>}
    </div>
  );
}

export function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    adminService.settings().then((r) => setSettings(r.data?.settings || {}));
  }, []);

  const entries = useMemo(() => Object.entries(settings), [settings]);

  const save = async () => {
    setSaving(true);
    const res = await adminService.updateSettings(settings);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message || "Settings saved", confirmButtonColor: "#141414" });
    setSaving(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-4xl">Settings</h1>
      <div className="card-loom p-6 space-y-4">
        {entries.map(([key, value]) => (
          <div key={key}>
            <label className="text-xs uppercase tracking-wider text-muted">{key.replace(/_/g, " ")}</label>
            <input
              className="input-loom mt-1"
              value={value}
              onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.value }))}
            />
          </div>
        ))}
        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save settings"}
        </button>
      </div>
    </div>
  );
}
