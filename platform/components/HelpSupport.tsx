import React, { useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "./Toast";

const faqs = [
  {
    q: "How do I submit a new service request?",
    a: 'Navigate to "My Requests" from the sidebar, then click "New Request". Fill in the service type, location, and instructions, then submit.',
  },
  {
    q: "How do I view my invoices and make payments?",
    a: 'Go to "Invoices" from the sidebar. Each invoice shows the amount and status. Click on an invoice to view details and upload payment proof.',
  },
  {
    q: "How do I track the status of my request?",
    a: 'Open "My Requests" and click on any task to see its full status history, assigned agent, and any reports submitted.',
  },
  {
    q: "How do I update my profile information?",
    a: 'Click "My Profile" at the bottom of the sidebar. You can update your name, phone number, location, and other details.',
  },
  {
    q: "I forgot my password. How do I reset it?",
    a: 'On the login page, click "Forgot password?" and enter your email. You\'ll receive a link to set a new password.',
  },
  {
    q: "How long does it take for my request to be processed?",
    a: "After submission, an admin reviews and invoices your request. Once payment is confirmed, an agent is assigned. Typical turnaround is 2-5 business days depending on the service type.",
  },
  {
    q: "Who do I contact for urgent issues?",
    a: "For urgent matters, email support@oneusglobal.com with 'URGENT' in the subject line, or use the contact form below.",
  },
];

const HelpSupport: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [isSending, setIsSending] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    variant: "info" | "success" | "warning" | "error";
  } | null>(null);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    if (!subject.trim() || !message.trim()) {
      setToast({ message: "Please fill in all fields.", variant: "warning" });
      return;
    }

    setIsSending(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setToast({ message: "You must be logged in.", variant: "error" });
        setIsSending(false);
        return;
      }

      const { error } = await supabaseAdmin.from("support_tickets").insert({
        user_id: user.id,
        email: user.email,
        subject,
        message,
        category,
        status: "open",
      });

      if (error) {
        // Table may not exist yet — fall back to mailto
        const mailSubject = `[${category.toUpperCase()}] ${subject}`;
        const mailBody = `From: ${user.email}\n\n${message}`;
        window.location.href = `mailto:support@oneusglobal.com?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
        setToast({
          message: "Opening your email client to send the support request...",
          variant: "info",
        });
        setIsSending(false);
        return;
      }

      setToast({
        message: "Support ticket submitted! We'll get back to you shortly.",
        variant: "success",
      });
      setSubject("");
      setMessage("");
      setCategory("general");
    } catch (err: any) {
      setToast({
        message: "Unexpected error: " + (err?.message || String(err)),
        variant: "error",
      });
    }

    setIsSending(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Help & Support</h1>
        <p className="text-gray-500 text-sm mt-1">
          Find answers to common questions or contact our support team.
        </p>
      </div>

      {/* Quick Contact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
          <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
            &#9993;
          </div>
          <h3 className="font-bold text-sm text-gray-900">Email Us</h3>
          <a
            href="mailto:support@oneusglobal.com"
            className="text-xs text-[#2E3192] font-medium hover:underline mt-1 inline-block"
          >
            support@oneusglobal.com
          </a>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
          <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
            &#128222;
          </div>
          <h3 className="font-bold text-sm text-gray-900">Call Us</h3>
          <p className="text-xs text-gray-500 mt-1">Mon-Fri, 9 AM - 6 PM</p>
          <a
            href="tel:08023145932"
            className="text-xs text-[#2E3192] font-medium hover:underline mt-1 inline-block"
          >
            08023145932
          </a>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
          <div className="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
            &#128337;
          </div>
          <h3 className="font-bold text-sm text-gray-900">Response Time</h3>
          <p className="text-xs text-gray-500 mt-1">
            We typically respond within 24 hours on business days.
          </p>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-gray-100">
          {faqs.map((faq, i) => (
            <div key={i} className="py-3">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between text-left group"
              >
                <span className="text-sm font-medium text-gray-800 group-hover:text-[#2E3192] transition-colors pr-4">
                  {faq.q}
                </span>
                <svg
                  className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${
                    openFaq === i ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              {openFaq === i && (
                <p className="text-sm text-gray-500 mt-2 pl-0 leading-relaxed animate-fade-in">
                  {faq.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Contact Support Form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-1">
          Contact Support
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          Can't find what you're looking for? Send us a message.
        </p>

        <form onSubmit={handleSubmitTicket} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] text-sm"
              >
                <option value="general">General Inquiry</option>
                <option value="billing">Billing & Payments</option>
                <option value="technical">Technical Issue</option>
                <option value="account">Account & Access</option>
                <option value="service">Service Request</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief description of your issue"
                className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              placeholder="Describe your issue or question in detail..."
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] text-sm resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSending}
            className="bg-[#2E3192] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-900/20 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isSending ? "Submitting..." : "Submit Support Ticket"}
          </button>
        </form>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default HelpSupport;
