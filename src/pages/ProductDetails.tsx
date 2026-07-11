import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiHeart, FiMinus, FiPlus, FiStar } from "react-icons/fi";
import { motion } from "framer-motion";
import ProductCard from "@/components/ui/ProductCard";
import { PageLoader } from "@/components/ui/Skeleton";
import { productService, reviewService } from "@/services/api";
import type { Product } from "@/data/demoData";
import { useApp } from "@/context/AppContext";
import Swal from "sweetalert2";
import { formatBDT } from "@/utils/currency";

export default function ProductDetails() {
  const { slug } = useParams();
  const { addToCart, toggleWishlist, isWishlisted, user } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [activeImg, setActiveImg] = useState("");
  const [zoom, setZoom] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", comment: "" });

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      try {
        const res = await productService.get(slug);
        if (res.success && res.data?.product) {
          const p = res.data.product as Product;
          setProduct(p);
          setSize(p.sizes?.[0] || "");
          setColor(p.colors?.[0] || "");
          setActiveImg(p.images?.[0]?.image_path || p.thumbnail);
        } else {
          setProduct(null);
        }
      } catch {
        setProduct(null);
      }
      setLoading(false);
    })();
  }, [slug]);

  if (loading) return <PageLoader />;
  if (!product) {
    return (
      <div className="container-loom py-20 text-center">
        <h1 className="section-title mb-4">Product not found</h1>
        <Link to="/shop" className="btn-primary">Back to shop</Link>
      </div>
    );
  }

  const price = product.final_price ?? product.discount_price ?? product.price;
  const wishlisted = isWishlisted(product.id);
  const specs = (product.specifications || "").split("|").filter(Boolean);
  const features = (product.features || "").split("|").filter(Boolean);
  const gallery = product.images?.length
    ? product.images.map((i) => i.image_path)
    : [product.thumbnail];

  const handleAdd = async () => {
    if (!user) {
      Swal.fire({ icon: "info", title: "Please log in", confirmButtonColor: "#141414" });
      return;
    }
    const res = await addToCart({ product_id: product.id, quantity: qty, size, color });
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: res.success ? "success" : "error",
      title: res.message,
      showConfirmButton: false,
      timer: 1800,
    });
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      Swal.fire({ icon: "info", title: "Login required", confirmButtonColor: "#141414" });
      return;
    }
    const res = await reviewService.create({
      product_id: product.id,
      rating: reviewForm.rating,
      title: reviewForm.title,
      comment: reviewForm.comment,
    });
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) setReviewForm({ rating: 5, title: "", comment: "" });
  };

  return (
    <div className="container-loom py-8 md:py-12">
      <nav className="text-sm text-muted mb-6 flex flex-wrap gap-2">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-gold">Shop</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category_slug}`} className="hover:text-gold">{product.category_name}</Link>
        <span>/</span>
        <span className="text-ink dark:text-cream">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-2 gap-10">
        <div>
          <div
            className={`relative overflow-hidden rounded-3xl bg-sand/40 dark:bg-[#1a1a1a] aspect-square ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            onClick={() => setZoom((z) => !z)}
          >
            <motion.img
              key={activeImg}
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1, scale: zoom ? 1.35 : 1 }}
              src={activeImg}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-300"
            />
          </div>
          <div className="flex gap-3 mt-3 overflow-x-auto scrollbar-hide">
            {gallery.map((src) => (
              <button
                key={src}
                onClick={() => setActiveImg(src)}
                className={`h-20 w-20 rounded-xl overflow-hidden border-2 shrink-0 ${
                  activeImg === src ? "border-gold" : "border-transparent"
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs tracking-[0.25em] uppercase text-gold mb-2">{product.brand_name}</p>
          <h1 className="font-display text-4xl md:text-5xl mb-3">{product.name}</h1>
          <div className="flex items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1 text-sm">
              <FiStar className="text-gold fill-gold" /> {product.rating.toFixed(1)}
            </span>
            <span className="text-sm text-muted">({product.review_count} reviews)</span>
            <span className="text-sm text-muted">SKU: {product.sku}</span>
          </div>
          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-3xl font-medium">{formatBDT(price)}</span>
            {product.discount_price && (
              <>
                <span className="text-lg text-muted line-through">{formatBDT(product.price)}</span>
                <span className="text-sm bg-rose/15 text-rose px-2 py-1 rounded-full">-{product.discount_percent}%</span>
              </>
            )}
          </div>
          <p className="text-muted leading-relaxed mb-8">{product.description}</p>

          <div className="mb-5">
            <p className="text-sm font-medium mb-2">Size: <span className="text-muted font-normal">{size}</span></p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`min-w-12 px-3 py-2 rounded-full border text-sm ${
                    size === s ? "bg-ink text-cream border-ink dark:bg-cream dark:text-ink" : "border-line dark:border-[#333]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <p className="text-sm font-medium mb-2">Color: <span className="text-muted font-normal">{color}</span></p>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`px-4 py-2 rounded-full border text-sm ${
                    color === c ? "bg-ink text-cream border-ink dark:bg-cream dark:text-ink" : "border-line dark:border-[#333]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="flex items-center border border-line dark:border-[#333] rounded-full">
              <button className="p-3" onClick={() => setQty((q) => Math.max(1, q - 1))}><FiMinus /></button>
              <span className="w-10 text-center">{qty}</span>
              <button className="p-3" onClick={() => setQty((q) => Math.min(product.stock, q + 1))}><FiPlus /></button>
            </div>
            <button onClick={handleAdd} className="btn-primary flex-1 min-w-[160px]">Add to Cart</button>
            <button
              onClick={() => user ? toggleWishlist(product.id) : Swal.fire({ icon: "info", title: "Please log in", confirmButtonColor: "#141414" })}
              className={`h-12 w-12 rounded-full border flex items-center justify-center ${
                wishlisted ? "bg-rose text-white border-rose" : "border-line dark:border-[#333]"
              }`}
            >
              <FiHeart className={wishlisted ? "fill-current" : ""} />
            </button>
          </div>

          <p className={`text-sm mb-8 ${product.stock > 10 ? "text-green-700 dark:text-green-400" : "text-rose"}`}>
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </p>

          {features.length > 0 && (
            <div className="mb-6">
              <h3 className="font-display text-xl mb-2">Features</h3>
              <ul className="grid sm:grid-cols-2 gap-2 text-sm text-muted">
                {features.map((f) => <li key={f} className="before:content-['•'] before:mr-2 before:text-gold">{f}</li>)}
              </ul>
            </div>
          )}

          {specs.length > 0 && (
            <div className="card-loom p-5">
              <h3 className="font-display text-xl mb-3">Specifications</h3>
              <dl className="space-y-2 text-sm">
                {specs.map((s) => {
                  const [k, v] = s.split(":").map((x) => x.trim());
                  return (
                    <div key={s} className="flex justify-between gap-4 border-b border-line/70 dark:border-[#2a2a2a] pb-2">
                      <dt className="text-muted">{k}</dt>
                      <dd className="font-medium text-right">{v || s}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16">
        <h2 className="section-title mb-6">Customer Reviews</h2>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {(product.reviews || []).length === 0 && (
              <div className="card-loom p-6 text-muted">No reviews yet. Be the first to review this piece.</div>
            )}
            {(product.reviews || []).map((r) => (
              <div key={r.id} className="card-loom p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium">{r.full_name || "Customer"}</p>
                  <span className="inline-flex items-center gap-1 text-sm text-gold">
                    <FiStar className="fill-current" /> {r.rating}
                  </span>
                </div>
                {r.title && <p className="font-display text-lg mb-1">{r.title}</p>}
                <p className="text-sm text-muted leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
          <form onSubmit={submitReview} className="card-loom p-5 h-fit space-y-3">
            <h3 className="font-display text-xl">Write a review</h3>
            <select
              className="input-loom"
              value={reviewForm.rating}
              onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
            >
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
            </select>
            <input
              className="input-loom"
              placeholder="Title"
              value={reviewForm.title}
              onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
            />
            <textarea
              className="input-loom min-h-28"
              placeholder="Your experience"
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              required
            />
            <button className="btn-primary w-full">Submit Review</button>
          </form>
        </div>
      </section>

      {/* Related */}
      {(product.related || []).length > 0 && (
        <section className="mt-16">
          <h2 className="section-title mb-6">Related Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {product.related!.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}
