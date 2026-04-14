import React from "react";

const Privacy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-20">
      <h1 className="text-3xl font-bold text-[#2E3192] mb-8">Privacy Policy</h1>

      <div className="prose prose-sm text-gray-600 space-y-6">
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">1. Information We Collect</h2>
          <p>
            We collect personal information you provide during registration (name, email, phone number,
            location) and transaction data related to task requests, invoices, and payments.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">2. How We Use Your Information</h2>
          <p>
            Your information is used to provide and improve our services, process transactions,
            communicate with you, and ensure platform security. We do not sell personal data to
            third parties.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">3. Data Security</h2>
          <p>
            We implement industry-standard security measures including encryption, secure storage,
            and access controls. Payment proofs and sensitive documents are stored in private,
            access-controlled storage buckets.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">4. Data Retention</h2>
          <p>
            We retain your data for as long as your account is active or as needed to provide
            services. You may request deletion of your account and associated data by contacting us.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">5. Cookies</h2>
          <p>
            We use essential cookies for authentication and session management. No third-party
            tracking cookies are used.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">6. Contact</h2>
          <p>
            For privacy-related inquiries, contact us at{" "}
            <a href="mailto:info@oneusglobal.com" className="text-[#2E3192] font-bold">
              info@oneusglobal.com
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
};

export default Privacy;
