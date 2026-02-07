import React from "react";

const Contact: React.FC = () => {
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
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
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
            <div className="bg-gray-50 p-10 rounded-3xl border border-gray-100">
              <form className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2E3192] transition-all"
                    placeholder="Your full name"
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
                  ></textarea>
                </div>
                <button className="w-full py-4 bg-brand-blue text-white rounded-xl font-bold hover:opacity-90 transition-all">
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
