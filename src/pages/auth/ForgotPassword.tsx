import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "@/services/api";
import Logo from "@/components/ui/Logo";
import Swal from "sweetalert2";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await authService.forgotPassword(email);
    setLoading(false);
    const otp = res.data?.dev_otp;
    await Swal.fire({
      icon: "success",
      title: res.message,
      html: otp ? `<strong>Dev OTP: ${otp}</strong>` : undefined,
      confirmButtonColor: "#141414",
    });
    navigate(`/reset-password?email=${encodeURIComponent(email)}`);
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md card-loom p-8">
        <Logo className="mb-6" />
        <h2 className="font-display text-3xl mb-2">Forgot password</h2>
        <p className="text-sm text-muted mb-6">We’ll send a reset code to your email.</p>
        <form onSubmit={submit} className="space-y-4">
          <input className="input-loom" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" />
          <button disabled={loading} className="btn-primary w-full">{loading ? "Sending..." : "Send reset code"}</button>
        </form>
        <p className="text-sm text-muted mt-6"><Link to="/login" className="hover:text-gold">Back to login</Link></p>
      </div>
    </div>
  );
}
