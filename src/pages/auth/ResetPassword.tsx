import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "@/services/api";
import Logo from "@/components/ui/Logo";
import Swal from "sweetalert2";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await authService.resetPassword({
      email,
      otp,
      password,
      confirm_password: confirm,
      token: params.get("token") || undefined,
    } as never);
    setLoading(false);
    if (res.success) {
      await Swal.fire({ icon: "success", title: res.message, confirmButtonColor: "#141414" });
      navigate("/login");
    } else {
      Swal.fire({ icon: "error", title: res.message || "Reset failed", confirmButtonColor: "#141414" });
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md card-loom p-8">
        <Logo className="mb-6" />
        <h2 className="font-display text-3xl mb-2">Reset password</h2>
        <form onSubmit={submit} className="space-y-4 mt-6">
          <input className="input-loom" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <input className="input-loom" required value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="OTP code" />
          <input className="input-loom" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
          <input className="input-loom" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" />
          <button disabled={loading} className="btn-primary w-full">{loading ? "Saving..." : "Reset password"}</button>
        </form>
        <p className="text-sm text-muted mt-6"><Link to="/login" className="hover:text-gold">Back to login</Link></p>
      </div>
    </div>
  );
}
