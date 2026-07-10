import { Link } from "react-router-dom";

export function FAQ() {
  const faqs = [
    ["How long does shipping take?", "Standard shipping takes 3–7 business days. Free shipping applies on orders over ৳18,000."],
    ["What is your return policy?", "You may return unused items within 14 days of delivery for a full refund or exchange."],
    ["How do I track my order?", "Sign in and open Dashboard → Orders to view live status updates."],
    ["Are payments secure?", "Yes. Demo bKash and Nagad payments are simulated; production deployments should use secure gateways with HTTPS."],
  ];
  return (
    <div className="container-loom py-12 max-w-3xl">
      <h1 className="section-title mb-8">FAQs</h1>
      <div className="space-y-4">
        {faqs.map(([q, a]) => (
          <div key={q} className="card-loom p-5">
            <h3 className="font-display text-xl mb-2">{q}</h3>
            <p className="text-muted text-sm leading-relaxed">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="container-loom py-12 max-w-3xl prose-like">
      <h1 className="section-title mb-6">Privacy Policy</h1>
      <div className="card-loom p-6 md:p-8 space-y-4 text-sm text-muted leading-relaxed">
        <p>Loomify collects account information required for authentication, order fulfillment, and customer support.</p>
        <p>Passwords are hashed using bcrypt. Session tokens and cookies are used for secure authentication.</p>
        <p>We never sell personal data. Contact messages and newsletter emails are stored only for communication purposes.</p>
        <p>For data requests, email support@loomify.com.</p>
        <Link to="/contact" className="text-gold hover:underline">Contact support</Link>
      </div>
    </div>
  );
}
