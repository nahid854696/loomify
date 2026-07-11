import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "@/components/ui/ProductCard";
import { ProductSkeleton } from "@/components/ui/Skeleton";
import { wishlistService } from "@/services/api";
import type { Product } from "@/data/demoData";
import { useApp } from "@/context/AppContext";

export default function Wishlist() {
  const { user } = useApp();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      try {
        const res = await wishlistService.list();
        setItems(res.data?.items || []);
      } catch {
        setItems([]);
      }
      setLoading(false);
    })();
  }, [user]);

  if (!user) {
    return (
      <div className="container-loom py-20 text-center">
        <h1 className="section-title mb-3">Wishlist</h1>
        <p className="text-muted mb-6">Sign in to save your favorite pieces.</p>
        <Link to="/login" className="btn-primary">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="container-loom py-8 md:py-12">
      <h1 className="section-title mb-8">My Wishlist</h1>
      {loading ? (
        <ProductSkeleton />
      ) : items.length === 0 ? (
        <div className="card-loom p-12 text-center">
          <p className="text-muted mb-4">No saved items yet.</p>
          <Link to="/shop" className="btn-primary">Explore collection</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}
    </div>
  );
}
