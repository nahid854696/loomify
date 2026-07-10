import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import BackToTop from "@/components/ui/BackToTop";

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-cream dark:bg-[#0d0d0d] text-ink dark:text-[#f3efe8]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
