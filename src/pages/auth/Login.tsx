import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useApp } from "@/context/AppContext";
import Logo from "@/components/ui/Logo";
import Swal from "sweetalert2";

type Form = { email: string; password: string; remember: boolean };

export default function Login() {
  const { login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    defaultValues: { email: "customer@loomify.com", password: "password", remember: true },
  });

  const onSubmit = async (data: Form) => {
    setLoading(true);
    const res = await login(data.email, data.password, data.remember);
    setLoading(false);
    if (res.success) {
      const from = (location.state as { from?: string })?.from;
      const userRaw = localStorage.getItem("loomify_user");
      const role = userRaw ? JSON.parse(userRaw).role : "customer";
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Welcome back", showConfirmButton: false, timer: 1500 });
      navigate(from || (role === "admin" ? "/admin" : "/dashboard"));
    } else {
      if ((res.errors as { needs_verification?: boolean })?.needs_verification) {
        navigate(`/verify-email?email=${encodeURIComponent(data.email)}`);
        return;
      }
      Swal.fire({ icon: "error", title: res.message || "Login failed", confirmButtonColor: "#141414" });
    }
  };

  return (
    <div className="min-h-[80vh] grid lg:grid-cols-2">
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-ink/50" />
        <div className="relative h-full flex items-end p-12 text-white">
          <div>
            <p className="tracking-[0.3em] text-xs uppercase text-champagne mb-3">Welcome back</p>
            <h1 className="font-display text-5xl">Your style profile awaits.</h1>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <Logo className="mb-8" />
          <h2 className="font-display text-4xl mb-2">Sign in</h2>
          <p className="text-muted text-sm mb-8">
            Demo: customer@loomify.com / admin@loomify.com · password
          </p>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-sm mb-1 block">Email</label>
              <input className="input-loom" type="email" {...register("email", { required: "Email is required" })} />
              {errors.email && <p className="text-rose text-xs mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block">Password</label>
              <input className="input-loom" type="password" {...register("password", { required: "Password is required" })} />
              {errors.password && <p className="text-rose text-xs mt-1">{errors.password.message}</p>}
            </div>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" {...register("remember")} /> Remember me
              </label>
              <Link to="/forgot-password" className="text-gold hover:underline">Forgot password?</Link>
            </div>
            <button disabled={loading} className="btn-primary w-full">
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
          <p className="text-sm text-muted mt-6 text-center">
            New to Loomify? <Link to="/register" className="text-gold hover:underline">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
