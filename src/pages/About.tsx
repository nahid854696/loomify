import { Link } from "react-router-dom";

export default function About() {
  return (
    <div>
      <section className="relative min-h-[50vh] flex items-end">
        <img
          src="https://images.unsplash.com/photo-1558171813-4c088753af8f?w=1600"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20" />
        <div className="relative container-loom py-16 text-white">
          <p className="text-xs tracking-[0.3em] uppercase text-champagne mb-3">Our story</p>
          <h1 className="font-display text-5xl md:text-6xl max-w-2xl">Where Style Comes to Life.</h1>
        </div>
      </section>

      <section className="container-loom py-16 md:py-20 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <h2 className="section-title mb-4">Crafted for the modern wardrobe</h2>
          <p className="text-muted leading-relaxed mb-4">
            Loomify is a premium fashion destination built as a university final-year project that mirrors real-world e-commerce systems.
            From secure authentication and order workflows to admin analytics, every layer is production-minded.
          </p>
          <p className="text-muted leading-relaxed mb-6">
            Our design language blends quiet luxury with digital clarity — soft neutrals, refined typography, and product storytelling that feels editorial.
          </p>
          <Link to="/shop" className="btn-primary">Explore collection</Link>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600",
            "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600",
            "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600",
            "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=600",
          ].map((src) => (
            <img key={src} src={src} alt="" className="rounded-2xl aspect-[3/4] object-cover" loading="lazy" />
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-[#121212] border-y border-line dark:border-[#222]">
        <div className="container-loom py-14 grid sm:grid-cols-3 gap-6 text-center">
          {[
            ["12+", "Premium product lines"],
            ["9", "Lifestyle categories"],
            ["100%", "Core PHP + React stack"],
          ].map(([n, l]) => (
            <div key={l}>
              <p className="font-display text-4xl text-gold mb-2">{n}</p>
              <p className="text-sm tracking-wide uppercase text-muted">{l}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
