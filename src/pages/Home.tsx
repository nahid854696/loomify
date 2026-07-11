import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowRight, FiClock, FiStar } from "react-icons/fi";
import ProductCard from "@/components/ui/ProductCard";
import { ProductSkeleton } from "@/components/ui/Skeleton";
import { productService, categoryService, brandService } from "@/services/api";
import type { Brand, Category, Product } from "@/data/demoData";

export default function Home() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [flash, setFlash] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);

  const heroes = [
    {
      title: "The Evening Edit",
      subtitle: "Silk silhouettes for nights that matter",
      cta: "Shop Women",
      to: "/shop?category=women",
      image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1600",
    },
    {
      title: "Tailored for Now",
      subtitle: "Modern menswear with quiet confidence",
      cta: "Shop Men",
      to: "/shop?category=men",
      image: "https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=1600",
    },
    {
      title: "Flash Weekend",
      subtitle: "Limited pieces. Elevated prices, lowered.",
      cta: "View Sale",
      to: "/shop?flash=1",
      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600",
    },
  ];

  const blogPosts = [
    { id: 1, title: "Spring 2026 Color Forecast", excerpt: "Soft metallics and botanical greens define the season's most wearable palette.", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800", date: "Mar 2, 2026", author: "Editorial" },
    { id: 2, title: "The Quiet Luxury Edit", excerpt: "Why understated craftsmanship is outshining logos this year.", image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=800", date: "Feb 18, 2026", author: "Style Desk" },
    { id: 3, title: "How to Style Linen Year-Round", excerpt: "Layering tricks that keep linen relevant beyond summer.", image: "https://images.unsplash.com/photo-1558171813-4c088753af8f?w=800", date: "Jan 30, 2026", author: "Loom Lab" },
  ];

  const testimonials = [
    { id: 1, name: "Maya R.", role: "Stylist", text: "Loomify feels like a boutique that actually gets modern luxury. Packaging alone is worth the order.", rating: 5 },
    { id: 2, name: "Daniel K.", role: "Creative Director", text: "The Midnight Blazer has become my uniform. Fit is impeccable.", rating: 5 },
    { id: 3, name: "Priya S.", role: "Founder", text: "From checkout to delivery, everything felt premium. Already on my third order.", rating: 5 },
  ];

  const instagramImages = [
    "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400",
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400",
    "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=400",
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=400",
    "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=400",
    "https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=400",
  ];

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % heroes.length), 5500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [f, tr, n, fl, c, b] = await Promise.all([
          productService.list({ featured: "1", limit: "8" }),
          productService.list({ trending: "1", limit: "8" }),
          productService.list({ new: "1", limit: "8" }),
          productService.list({ flash: "1", limit: "8" }),
          categoryService.list(),
          brandService.list(),
        ]);
        setFeatured(f.data?.products || []);
        setTrending(tr.data?.products || []);
        setNewArrivals(n.data?.products || []);
        setFlash(fl.data?.products || []);
        setCategories(c.data?.categories || []);
        setBrands(b.data?.brands || []);
      } catch {
        setFeatured([]);
        setTrending([]);
        setNewArrivals([]);
        setFlash([]);
        setCategories([]);
        setBrands([]);
      }
      setLoading(false);
    })();
  }, []);

  const hero = heroes[slide];

  return (
    <div>
      {/* Hero */}
      <section className="relative min-h-[78vh] md:min-h-[88vh] overflow-hidden">
        {heroes.map((h, i) => (
          <div
            key={h.title}
            className={`absolute inset-0 transition-opacity duration-1000 ${i === slide ? "opacity-100" : "opacity-0"}`}
          >
            <img src={h.image} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/20" />
          </div>
        ))}
        <div className="relative container-loom min-h-[78vh] md:min-h-[88vh] flex items-center py-20">
          <motion.div
            key={slide}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-xl text-white"
          >
            <p className="text-xs tracking-[0.35em] uppercase text-champagne mb-4">Loomify Collection</p>
            <h1 className="font-display text-5xl md:text-7xl leading-[1.05] mb-4">{hero.title}</h1>
            <p className="text-lg text-white/80 mb-8">{hero.subtitle}</p>
            <div className="flex flex-wrap gap-3">
              <Link to={hero.to} className="btn-primary bg-white text-ink border-white hover:bg-champagne">
                {hero.cta} <FiArrowRight />
              </Link>
              <Link to="/shop" className="btn-outline border-white text-white hover:bg-white hover:text-ink">
                Explore All
              </Link>
            </div>
          </motion.div>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
          {heroes.map((_, i) => (
            <button
              key={i}
              onClick={() => setSlide(i)}
              className={`h-1.5 rounded-full transition-all ${i === slide ? "w-8 bg-champagne" : "w-3 bg-white/40"}`}
            />
          ))}
        </div>
      </section>

      {/* Promo strip */}
      <section className="border-y border-line dark:border-[#222] bg-white dark:bg-[#121212]">
        <div className="container-loom py-5 grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-xs md:text-sm tracking-wide">
          {["Free shipping ৳18,000+", "Secure checkout", "14-day returns", "Verified reviews"].map((t) => (
            <div key={t} className="uppercase tracking-[0.14em] text-muted">{t}</div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-loom py-16 md:py-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Browse</p>
            <h2 className="section-title">Shop by Category</h2>
          </div>
          <Link to="/shop" className="hidden md:inline-flex items-center gap-2 text-sm tracking-wider uppercase hover:text-gold">
            View all <FiArrowRight />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          {categories.slice(0, 9).map((c, i) => (
            <Link
              key={c.id}
              to={`/shop?category=${c.slug}`}
              className="group relative overflow-hidden rounded-2xl aspect-[4/5] bg-sand dark:bg-[#1a1a1a]"
            >
              <img
                src={`https://images.unsplash.com/photo-${
                  [
                    "1490578474895-699cd4e2cf59",
                    "1483985988355-763728e1935b",
                    "1503919545889-aef636e10ad4",
                    "1542291026-7eec264c27ff",
                    "1584917865442-de89df76afd3",
                    "1523275335684-37898b6baf30",
                    "1520903920243-00d872a2d1c9",
                    "1620916564004-7a22670e4675",
                    "1506629082955-511b1aa562c8",
                  ][i % 9]
                }?w=600`}
                alt={c.name}
                className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="font-display text-xl text-white">{c.name}</h3>
                <p className="text-white/70 text-xs mt-1">{c.product_count || 0} styles</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-loom pb-16 md:pb-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Curated</p>
            <h2 className="section-title">Featured Collection</h2>
          </div>
          <Link to="/shop?featured=1" className="text-sm tracking-wider uppercase hover:text-gold inline-flex items-center gap-2">
            See more <FiArrowRight />
          </Link>
        </div>
        {loading ? <ProductSkeleton /> : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        )}
      </section>

      {/* Banner split */}
      <section className="container-loom pb-16 md:pb-20">
        <div className="grid md:grid-cols-2 gap-4">
          {[
            { title: "Men's Collection", text: "Structured layers & refined essentials", to: "/shop?category=men", img: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=1000" },
            { title: "Women's Collection", text: "Fluid silhouettes & evening glamour", to: "/shop?category=women", img: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000" },
          ].map((b) => (
            <Link key={b.title} to={b.to} className="group relative overflow-hidden rounded-3xl min-h-[320px]">
              <img src={b.img} alt={b.title} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition" />
              <div className="relative h-full min-h-[320px] flex flex-col justify-end p-8 text-white">
                <h3 className="font-display text-3xl md:text-4xl mb-2">{b.title}</h3>
                <p className="text-white/80 mb-4">{b.text}</p>
                <span className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase">Discover <FiArrowRight /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Flash sale */}
      <section className="bg-ink text-cream py-16 md:py-20 mb-16 md:mb-20">
        <div className="container-loom">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs tracking-[0.3em] uppercase text-champagne mb-2 inline-flex items-center gap-2">
                <FiClock /> Limited time
              </p>
              <h2 className="section-title text-cream">Flash Sale</h2>
            </div>
            <Link to="/shop?flash=1" className="btn-outline border-cream text-cream hover:bg-cream hover:text-ink">
              Shop flash deals
            </Link>
          </div>
          {loading ? <ProductSkeleton /> : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {flash.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </div>
      </section>

      {/* Trending + New */}
      <section className="container-loom pb-16 md:pb-20 space-y-16">
        <div>
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Now trending</p>
              <h2 className="section-title">Trending Fashion</h2>
            </div>
          </div>
          {loading ? <ProductSkeleton /> : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {trending.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </div>
        <div>
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Just dropped</p>
              <h2 className="section-title">New Arrivals</h2>
            </div>
            <Link to="/shop?new=1" className="text-sm tracking-wider uppercase hover:text-gold inline-flex items-center gap-2">
              View all <FiArrowRight />
            </Link>
          </div>
          {loading ? <ProductSkeleton /> : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {newArrivals.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </div>
      </section>

      {/* Brands */}
      <section className="border-y border-line dark:border-[#222] py-12 bg-white/60 dark:bg-[#121212]">
        <div className="container-loom">
          <p className="text-center text-xs tracking-[0.3em] uppercase text-muted mb-8">Premium Brands</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {brands.map((b) => (
              <Link
                key={b.id}
                to={`/shop?brand=${b.slug}`}
                className="card-loom py-6 text-center font-display text-xl hover:border-gold transition"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="container-loom py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Testimonials</p>
          <h2 className="section-title">Loved by Style Seekers</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <div key={t.id} className="card-loom p-6 md:p-8">
              <div className="flex gap-1 text-gold mb-4">
                {Array.from({ length: t.rating }).map((_, i) => <FiStar key={i} className="fill-current" />)}
              </div>
              <p className="text-muted leading-relaxed mb-6">“{t.text}”</p>
              <div>
                <p className="font-medium">{t.name}</p>
                <p className="text-xs text-muted tracking-wide uppercase mt-1">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Blog */}
      <section className="container-loom pb-16 md:pb-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Journal</p>
            <h2 className="section-title">Fashion Blog</h2>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {blogPosts.map((post) => (
            <article key={post.id} className="group card-loom overflow-hidden">
              <div className="aspect-[16/10] overflow-hidden">
                <img src={post.image} alt={post.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
              </div>
              <div className="p-5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">{post.date} · {post.author}</p>
                <h3 className="font-display text-2xl mb-2 group-hover:text-gold transition">{post.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{post.excerpt}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Instagram */}
      <section className="pb-4">
        <div className="container-loom mb-6 text-center">
          <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">@loomify</p>
          <h2 className="section-title">Instagram Gallery</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {instagramImages.map((src, i) => (
            <a key={i} href="#" className="relative aspect-square overflow-hidden group">
              <img src={src} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" loading="lazy" />
              <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/30 transition" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
