import { Link } from "react-router-dom";

export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <Link to="/" className={`inline-flex flex-col leading-none ${className}`}>
      <span
        className={`font-display text-2xl md:text-3xl tracking-[0.28em] font-semibold ${
          light ? "text-[#f5e6d3]" : "text-ink dark:text-[#f3efe8]"
        }`}
      >
        LOOMIFY
      </span>
      <span
        className={`text-[9px] md:text-[10px] tracking-[0.22em] uppercase mt-1 ${
          light ? "text-[#f5e6d3]/70" : "text-muted"
        }`}
      >
        Where Style Comes to Life
      </span>
    </Link>
  );
}
