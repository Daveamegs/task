import React, { useState, useEffect } from "react";
import { isRateLimited, recordSubmission, isHoneypotFilled, recordFormLoad, isSubmittedTooFast, generateMathChallenge, validateMathChallenge } from "../../lib/antispam";

const Contact: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [mathChallenge, setMathChallenge] = useState<{ question: string; answer: number }>({ question: "", answer: 0 });
  const [mathAnswer, setMathAnswer] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  // Record form load time and generate math challenge on mount
  useEffect(() => {
    recordFormLoad();
    setMathChallenge(generateMathChallenge());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Bot detection: honeypot field
    if (isHoneypotFilled(honeypot)) {
      // Silently pretend success to not tip off bots
      setStatus("sent");
      return;
    }

    // Bot detection: form submitted too quickly (under 3 seconds)
    if (isSubmittedTooFast()) {
      setStatus("sent"); // Silent fake success for bots
      return;
    }

    // Rate limiting
    if (isRateLimited()) {
      setError("Too many submissions. Please try again later.");
      return;
    }

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill all fields.");
      return;
    }

    if (message.trim().length < 20) {
      setError("Message must be at least 20 characters.");
      return;
    }

    if (!validateMathChallenge(mathAnswer, mathChallenge.answer)) {
      setError("Incorrect answer to the verification question. Please try again.");
      setMathChallenge(generateMathChallenge());
      setMathAnswer("");
      return;
    }

    recordSubmission();
    setStatus("sent");
    setName("");
    setEmail("");
    setMessage("");
  };

  return (
    <div>
      {/* Dark Header */}
      <section className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Get in Touch</h1>
          <p className="text-gray-400 max-w-2xl mx-auto">
            We are ready to assist you. Reach out for any inquiries or support.
          </p>
        </div>
      </section>

      {/* Contact Content */}
      <section className="py-12 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
            {/* Left - Contact Info */}
            <div>
              <h2 className="text-3xl font-bold brand-blue mb-6">
                Connect with OneUs Global
              </h2>
              <p className="text-lg text-gray-600 mb-12">
                Our support team is available to assist you with task inquiries,
                partnership proposals, and platform support.
              </p>

              <div className="space-y-8">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-gray-50 rounded-xl shadow-sm flex items-center justify-center text-xl">
                    {"\u{1F4CD}"}
                  </div>
                  <div>
                    <h4 className="font-bold brand-blue">Headquarters</h4>
                    <p className="text-gray-500 text-sm">
                      19 Chelsea Chibuzor street, Katampe Main, Abuja
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-gray-50 rounded-xl shadow-sm flex items-center justify-center text-xl">
                    {"\u{1F4E7}"}
                  </div>
                  <div>
                    <h4 className="font-bold brand-blue">Email</h4>
                    <a
                      href="mailto:info@oneusglobal.com"
                      className="text-gray-500 text-sm hover:text-[#2E3192]"
                    >
                      info@oneusglobal.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-gray-50 rounded-xl shadow-sm flex items-center justify-center text-xl">
                    {"\u{1F4DE}"}
                  </div>
                  <div>
                    <h4 className="font-bold brand-blue">Support Line</h4>
                    <p className="text-gray-500 text-sm">08023145932</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right - Contact Form */}
            <div className="bg-gray-50 p-5 sm:p-6 md:p-10 rounded-2xl md:rounded-3xl border border-gray-100">
              {status === "sent" ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-4">{"\u2705"}</div>
                  <h3 className="text-xl font-bold text-[#2E3192] mb-2">Message Sent</h3>
                  <p className="text-gray-500">We'll get back to you shortly.</p>
                  <button
                    onClick={() => setStatus("idle")}
                    className="mt-6 text-sm text-[#2E3192] font-bold hover:underline"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Honeypot - hidden from real users, bots will fill it */}
                  <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", top: "-9999px", opacity: 0, height: 0, overflow: "hidden" }}>
                    <label htmlFor="website">Website</label>
                    <input
                      type="text"
                      id="website"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2E3192] transition-all"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2E3192] transition-all"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                      Message
                    </label>
                    <textarea
                      rows={4}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2E3192] transition-all"
                      placeholder="How can we help you?"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    ></textarea>
                  </div>

                  {/* Math challenge — stops automated bots without requiring external CAPTCHA */}
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                      Verification: What is {mathChallenge.question}?
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2E3192] transition-all"
                      placeholder="Enter your answer"
                      value={mathAnswer}
                      onChange={(e) => setMathAnswer(e.target.value)}
                      autoComplete="off"
                    />
                  </div>

                  {error && (
                    <p className="text-red-500 text-sm text-center">{error}</p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-4 bg-brand-blue text-white rounded-xl font-bold hover:opacity-90 transition-all"
                  >
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
