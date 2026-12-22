import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order & Delivery');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-3xl font-bold text-[#071124] tracking-tight mb-2">
        Contact NEXORA TECH
      </h1>
      <p className="text-sm text-[#64748B] mb-8">
        Questions about bulk component quotes, ESP32/Arduino wiring, GST tax invoices, or delivery status? Reach our engineering support desk below.
      </p>

      {submitted ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#0F172A] mb-1">Message received</h2>
          <p className="text-sm text-[#64748B] mb-6">
            Thank you, {name}. Our support desk will follow up at <span className="font-mono">{email}</span> regarding {topic}.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setName('');
              setEmail('');
              setMessage('');
            }}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-[#2563EB]"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">Topic</label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option>Order &amp; Delivery</option>
              <option>ESP32 / IoT Technical Support</option>
              <option>Bulk &amp; Enterprise Quotes</option>
              <option>Returns &amp; Warranty</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">Message</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              placeholder="Share your order ID or hardware requirements..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors"
          >
            Submit Inquiry
          </button>
        </form>
      )}
    </div>
  );
}
