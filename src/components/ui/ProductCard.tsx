import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiHeart, FiShoppingBag, FiStar } from "react-icons/fi";
import type { Product } from "@/data/demoData";
import { useApp } from "@/context/AppContext";
import Swal from "sweetalert2";
import { formatBDT } from "@/utils/currency";

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart, toggleWishlist, isWishlisted, user } = useApp();
  const wishlisted = isWishlisted(product.id);
  const price = product.final_price ?? product.discount_price ?? product.price;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      Swal.fire({ icon: "info", title: "Please log in", text: "Sign in to add items to your cart.", confirmButtonColor: "#141414" });
      return;
    }
    const res = await addToCart({
      product_id: product.id,
      quantity: 1,
      size: product.sizes[0],
      color: product.colors[0],
    });
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: res.success ? "success" : "error",
      title: res.message,
      showConfirmButton: false,
      timer: 1800,
    });
  };

  const handleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      Swal.fire({ icon: "info", title: "Please log in", text: "Sign in to save wishlist items.", confirmButtonColor: "#141414" });
      return;
    }
    await toggleWishlist(product.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: (index % 4) * 0.05, duration: 0.4 }}
    >
      <Link to={`/product/${product.slug}`} className="group block">
        <div className="relative overflow-hidden rounded-2xl bg-sand/50 dark:bg-[#1a1a1a] aspect-[3/4]">
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition" />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.is_flash_sale && (
              <span className="bg-rose text-white text-[10px] tracking-wider uppercase px-2 py-1 rounded-full">Flash</span>
            )}
            {product.is_new && (
              <span className="bg-ink text-cream text-[10px] tracking-wider uppercase px-2 py-1 rounded-full">New</span>
            )}
            {(product.discount_percent ?? 0) > 0 && (
              <span className="bg-gold text-white text-[10px] tracking-wider uppercase px-2 py-1 rounded-full">
                -{product.discount_percent}%
              </span>
            )}
          </div>
          <button
            onClick={handleWish}
            className={`absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center backdrop-blur-md transition ${
              wishlisted ? "bg-rose text-white" : "bg-white/85 text-ink hover:bg-white"
            }`}
            aria-label="Wishlist"
          >
            <FiHeart className={wishlisted ? "fill-current" : ""} />
          </button>
          <button
            onClick={handleAdd}
            className="absolute bottom-3 left-3 right-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition bg-white/95 dark:bg-ink text-ink dark:text-cream rounded-full py-2.5 text-xs tracking-[0.15em] uppercase font-medium flex items-center justify-center gap-2"
          >
            <FiShoppingBag /> Add to Cart
          </button>
        </div>
        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{product.brand_name || product.category_name}</p>
            <span className="flex items-center gap-1 text-xs text-muted">
              <FiStar className="text-gold fill-gold" /> {product.rating.toFixed(1)}
            </span>
          </div>
          <h3 className="font-display text-lg leading-snug group-hover:text-gold transition">{product.name}</h3>
          <div className="flex items-baseline gap-2">
            <span className="font-medium">{formatBDT(price)}</span>
            {product.discount_price && (
              <span className="text-sm text-muted line-through">{formatBDT(product.price)}</span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
