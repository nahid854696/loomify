import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "@/services/api";
import Logo from "@/components/ui/Logo";
import Swal from "sweetalert2";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await authService.verifyEmail({ email, otp, token: params.get("token") || undefined });
    setLoading(false);
    if (res.success) {
      await Swal.fire({ icon: "success", title: res.message, confirmButtonColor: "#141414" });
      navigate("/login");
    } else {
      Swal.fire({ icon: "error", title: res.message || "Verification failed", confirmButtonColor: "#141414" });
    }
  };

  const resend = async () => {
    const res = await authService.resendOtp(email);
    const otpCode = res.data?.dev_otp;
    Swal.fire({
      icon: "success",
      title: res.message,
      html: otpCode ? `<strong>Dev OTP: ${otpCode}</strong>` : undefined,
      confirmButtonColor: "#141414",
    });
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md card-loom p-8">
        <Logo className="mb-6" />
        <h2 className="font-display text-3xl mb-2">Verify email</h2>
        <p className="text-sm text-muted mb-6">Enter the OTP sent to your inbox. Demo OTP also accepts <strong>123456</strong>.</p>
        <form onSubmit={verify} className="space-y-4">
          <input className="input-loom" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <input className="input-loom tracking-[0.3em] text-center text-lg" required value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="OTP" maxLength={6} />
          <button disabled={loading} className="btn-primary w-full">{loading ? "Verifying..." : "Verify"}</button>
        </form>
        <button onClick={resend} className="text-sm text-gold mt-4 hover:underline">Resend code</button>
        <p className="text-sm text-muted mt-6"><Link to="/login" className="hover:text-gold">Back to login</Link></p>
      </div>
    </div>
  );
}
