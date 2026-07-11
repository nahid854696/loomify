import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiFilter, FiX } from "react-icons/fi";
import ProductCard from "@/components/ui/ProductCard";
import { ProductSkeleton } from "@/components/ui/Skeleton";
import { brandService, categoryService, productService } from "@/services/api";
import type { Brand, Category, Product } from "@/data/demoData";

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const filters = useMemo(
    () => ({
      search: params.get("search") || "",
      category: params.get("category") || "",
      brand: params.get("brand") || "",
      sort: params.get("sort") || "latest",
      min_price: params.get("min_price") || "",
      max_price: params.get("max_price") || "",
      color: params.get("color") || "",
      size: params.get("size") || "",
      featured: params.get("featured") || "",
      trending: params.get("trending") || "",
      new: params.get("new") || "",
      flash: params.get("flash") || "",
    }),
    [params]
  );

  useEffect(() => {
    categoryService.list().then((r) => setCategories(r.data?.categories || []));
    brandService.list().then((r) => setBrands(r.data?.brands || []));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [params]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await productService.list({
          ...filters,
          page: String(page),
          limit: "12",
        });
        setProducts(res.data?.products || []);
        setTotalPages(res.data?.pagination?.pages || 1);
      } catch {
        setProducts([]);
        setTotalPages(1);
      }
      setLoading(false);
    })();
  }, [filters, page]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  const clearAll = () => setParams({});

  const colors = ["Black", "White", "Navy", "Champagne", "Emerald", "Burgundy", "Grey", "Ivory"];
  const sizes = ["XS", "S", "M", "L", "XL", "One Size"];

  const FilterPanel = () => (
    <div className="space-y-6">
      <div>
        <h4 className="font-medium mb-3 text-sm tracking-wide uppercase">Category</h4>
        <div className="space-y-2">
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="category"
                checked={filters.category === c.slug}
                onChange={() => update("category", c.slug)}
              />
              {c.name}
            </label>
          ))}
          {filters.category && (
            <button className="text-xs text-gold" onClick={() => update("category", "")}>Clear</button>
          )}
        </div>
      </div>
      <div>
        <h4 className="font-medium mb-3 text-sm tracking-wide uppercase">Brand</h4>
        <div className="space-y-2">
          {brands.map((b) => (
            <label key={b.id} className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="brand"
                checked={filters.brand === b.slug}
                onChange={() => update("brand", b.slug)}
              />
              {b.name}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h4 className="font-medium mb-3 text-sm tracking-wide uppercase">Price (BDT)</h4>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            className="input-loom"
            value={filters.min_price}
            onChange={(e) => update("min_price", e.target.value)}
          />
          <input
            type="number"
            placeholder="Max"
            className="input-loom"
            value={filters.max_price}
            onChange={(e) => update("max_price", e.target.value)}
          />
        </div>
      </div>
      <div>
        <h4 className="font-medium mb-3 text-sm tracking-wide uppercase">Color</h4>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => update("color", filters.color === c ? "" : c)}
              className={`px-3 py-1.5 rounded-full text-xs border ${
                filters.color === c ? "bg-ink text-cream border-ink" : "border-line dark:border-[#333]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="font-medium mb-3 text-sm tracking-wide uppercase">Size</h4>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <button
              key={s}
              onClick={() => update("size", filters.size === s ? "" : s)}
              className={`px-3 py-1.5 rounded-full text-xs border ${
                filters.size === s ? "bg-ink text-cream border-ink" : "border-line dark:border-[#333]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <button onClick={clearAll} className="btn-outline w-full">Clear filters</button>
    </div>
  );

  return (
    <div className="container-loom py-8 md:py-12">
      <div className="mb-8">
        <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Catalog</p>
        <h1 className="section-title">Shop Loomify</h1>
        {filters.search && <p className="text-muted mt-2">Results for “{filters.search}”</p>}
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="card-loom p-5 sticky top-28">
            <FilterPanel />
          </div>
        </aside>

        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              className="lg:hidden btn-outline py-2 px-4"
              onClick={() => setFiltersOpen(true)}
            >
              <FiFilter /> Filters
            </button>
            <p className="text-sm text-muted">{products.length} products</p>
            <select
              className="input-loom w-auto"
              value={filters.sort}
              onChange={(e) => update("sort", e.target.value)}
            >
              <option value="latest">Latest</option>
              <option value="popular">Popular</option>
              <option value="rating">Top rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {loading ? (
            <ProductSkeleton count={8} />
          ) : products.length === 0 ? (
            <div className="card-loom p-12 text-center">
              <h3 className="font-display text-2xl mb-2">No products found</h3>
              <p className="text-muted mb-4">Try adjusting your filters.</p>
              <button onClick={clearAll} className="btn-primary">Reset</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-10">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`h-10 w-10 rounded-full text-sm ${
                    page === i + 1 ? "bg-ink text-cream dark:bg-cream dark:text-ink" : "border border-line dark:border-[#333]"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm bg-cream dark:bg-[#121212] p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-2xl">Filters</h3>
              <button onClick={() => setFiltersOpen(false)}><FiX /></button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}
