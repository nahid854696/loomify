import { useForm } from "react-hook-form";
import { useState } from "react";
import { FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { contactService } from "@/services/api";
import Swal from "sweetalert2";

type Form = { name: string; email: string; subject: string; message: string };

export default function Contact() {
  const { register, handleSubmit, reset } = useForm<Form>();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data: Form) => {
    setLoading(true);
    const res = await contactService.send(data);
    setLoading(false);
    Swal.fire({ icon: res.success ? "success" : "error", title: res.message, confirmButtonColor: "#141414" });
    if (res.success) reset();
  };

  return (
    <div className="container-loom py-8 md:py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs tracking-[0.3em] uppercase text-gold mb-2">Get in touch</p>
        <h1 className="section-title mb-3">Contact Loomify</h1>
        <p className="text-muted">Questions about orders, styling, or partnerships? We’d love to hear from you.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="space-y-4">
          {[
            { icon: FiMapPin, title: "Visit", text: "120 Fashion Avenue, New York, NY 10001" },
            { icon: FiMail, title: "Email", text: "support@loomify.com" },
            { icon: FiPhone, title: "Phone", text: "+1 (800) 555-LOOM" },
          ].map((item) => (
            <div key={item.title} className="card-loom p-5 flex gap-4">
              <div className="h-11 w-11 rounded-full bg-sand dark:bg-[#1f1f1f] flex items-center justify-center">
                <item.icon />
              </div>
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted mt-1">{item.text}</p>
              </div>
            </div>
          ))}
          <div className="card-loom overflow-hidden h-56">
            <iframe
              title="map"
              className="w-full h-full border-0 grayscale"
              loading="lazy"
              src="https://maps.google.com/maps?q=New%20York%20Fashion%20Avenue&t=&z=13&ie=UTF8&iwloc=&output=embed"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-2 card-loom p-6 md:p-8 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <input className="input-loom" placeholder="Your name" {...register("name", { required: true })} />
            <input className="input-loom" type="email" placeholder="Email" {...register("email", { required: true })} />
          </div>
          <input className="input-loom" placeholder="Subject" {...register("subject", { required: true })} />
          <textarea className="input-loom min-h-40" placeholder="Message" {...register("message", { required: true })} />
          <button disabled={loading} className="btn-primary">{loading ? "Sending..." : "Send message"}</button>
        </form>
      </div>
    </div>
  );
}
