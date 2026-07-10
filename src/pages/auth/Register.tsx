import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useApp } from "@/context/AppContext";
import Logo from "@/components/ui/Logo";
import Swal from "sweetalert2";

type Form = {
  full_name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirm_password: string;
};

export default function Register() {
  const { register: registerUser } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Form>();

  const onSubmit = async (data: Form) => {
    setLoading(true);
    const res = await registerUser(data);
    setLoading(false);
    if (res.success) {
      const otp = (res.data as { dev_otp?: string })?.dev_otp;
      await Swal.fire({
        icon: "success",
        title: "Account created",
        html: otp
          ? `Please verify your email.<br/><strong>Dev OTP: ${otp}</strong>`
          : "Please check your email for the verification code.",
        confirmButtonColor: "#141414",
      });
      navigate(`/verify-email?email=${encodeURIComponent(data.email)}`);
    } else {
      Swal.fire({ icon: "error", title: res.message || "Registration failed", confirmButtonColor: "#141414" });
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6 md:p-12">
      <div className="w-full max-w-xl card-loom p-6 md:p-10">
        <Logo className="mb-6" />
        <h2 className="font-display text-4xl mb-2">Create account</h2>
        <p className="text-muted text-sm mb-8">Join Loomify and unlock member styling perks.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="text-sm mb-1 block">Full name</label>
            <input className="input-loom" {...register("full_name", { required: true })} />
          </div>
          <div>
            <label className="text-sm mb-1 block">Username</label>
            <input className="input-loom" {...register("username", { required: true, minLength: 3 })} />
          </div>
          <div>
            <label className="text-sm mb-1 block">Phone</label>
            <input className="input-loom" {...register("phone", { required: true })} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm mb-1 block">Email</label>
            <input className="input-loom" type="email" {...register("email", { required: true })} />
          </div>
          <div>
            <label className="text-sm mb-1 block">Password</label>
            <input className="input-loom" type="password" {...register("password", { required: true, minLength: 8 })} />
          </div>
          <div>
            <label className="text-sm mb-1 block">Confirm password</label>
            <input
              className="input-loom"
              type="password"
              {...register("confirm_password", {
                required: true,
                validate: (v) => v === watch("password") || "Passwords must match",
              })}
            />
            {errors.confirm_password && <p className="text-rose text-xs mt-1">{errors.confirm_password.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <button disabled={loading} className="btn-primary w-full mt-2">
              {loading ? "Creating..." : "Create account"}
            </button>
          </div>
        </form>
        <p className="text-sm text-muted mt-6 text-center">
          Already have an account? <Link to="/login" className="text-gold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
