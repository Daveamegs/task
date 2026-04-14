import React from "react";

const Terms: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-20">
      <h1 className="text-3xl font-bold text-[#2E3192] mb-8">Terms of Service</h1>

      <div className="prose prose-sm text-gray-600 space-y-6">
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">1. Acceptance of Terms</h2>
          <p>
            By accessing or using the OneUs Global Services platform, you agree to be bound by these
            Terms of Service. If you do not agree, you may not use the platform.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">2. Services</h2>
          <p>
            OneUs Global Services provides a remote execution and representation platform connecting
            clients with vetted agents for tasks including document procurement, court representation,
            event representation, property verification, business registration, and affidavit processing.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">3. User Accounts</h2>
          <p>
            Users must provide accurate information during registration. You are responsible for
            maintaining the confidentiality of your account credentials and for all activities under
            your account.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">4. Payments</h2>
          <p>
            Clients agree to pay for services as quoted. Payment proof must be submitted via the
            platform. All payments are subject to verification before task assignment.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">5. Liability</h2>
          <p>
            OneUs Global Services acts as an intermediary. While we vet all agents, we are not
            liable for the actions of individual agents beyond the scope of the agreed task.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-3">6. Contact</h2>
          <p>
            For questions regarding these terms, contact us at{" "}
            <a href="mailto:info@oneusglobal.com" className="text-[#2E3192] font-bold">
              info@oneusglobal.com
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
};

export default Terms;
