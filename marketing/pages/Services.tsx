import React from "react";
import { Link } from "react-router-dom";

const services = [
  {
    icon: (
      <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
    title: "Remote Errand Execution",
    desc: "Time-sensitive and location-specific tasks executed by vetted agents on the ground. From picking up documents to delivering packages across states.",
    examples: ["Document pickup & delivery", "Government office submissions", "Bank-related errands", "Procurement of supplies"],

  },
  {
    icon: (
      <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    title: "Event Representation",
    desc: "Professional physical presence at meetings, conferences, family events, and ceremonies when you can't attend in person.",
    examples: ["Conference attendance & reporting", "Family ceremony representation", "Business meeting proxies", "Court hearing attendance"],

  },
  {
    icon: (
      <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
    title: "Property & Background Verification",
    desc: "On-ground inspections, identity checks, and verified reports with timestamped photo and video evidence.",
    examples: ["Property inspection & condition reports", "Tenant/employee background checks", "Address verification", "Asset confirmation visits"],

  },
  {
    icon: (
      <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    title: "Document Procurement & Filing",
    desc: "Official document collection, filing, and submission at government offices, courts, and regulatory bodies across Nigeria.",
    examples: ["CAC business registration", "Tax filing at FIRS offices", "Court document filing", "Affidavit processing & notarization"],

  },
  {
    icon: (
      <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
    title: "Business Advisory & Intelligence",
    desc: "Market intelligence, partner vetting, competitor analysis, and field-based assessments to support strategic business decisions.",
    examples: ["Market entry research", "Partner/vendor vetting", "Competitor location audits", "Feasibility site visits"],

  },
  {
    icon: (
      <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
      </svg>
    ),
    title: "Visa & Travel Documentation",
    desc: "Assistance with visa application documentation, embassy submissions, and travel-related administrative tasks.",
    examples: ["Visa application document collection", "Embassy appointment representation", "Passport renewal assistance", "Travel permit processing"],

  },
];

const Services: React.FC = () => {
  return (
    <div>
      {/* Header */}
      <section className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Our Services</h1>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Every service includes vetted agent execution, real-time tracking, and photo-verified reporting. No travel required.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-12 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((svc, i) => (
              <div key={i} className="bg-gray-50 rounded-2xl border border-gray-100 p-8 hover:shadow-lg transition-all flex flex-col">
                <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center mb-5 shadow-sm">
                  {svc.icon}
                </div>
                <h3 className="text-xl font-bold brand-blue mb-2">{svc.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed mb-5">{svc.desc}</p>

                <div className="flex-1">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">What's included</h4>
                  <ul className="space-y-1.5 mb-5">
                    {svc.examples.map((ex, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-gray-600">
                        <svg className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        {ex}
                      </li>
                    ))}
                  </ul>
                </div>

              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works summary */}
      <section className="py-16 bg-gray-50 border-t border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-bold brand-blue mb-3">Every task follows the same reliable process</h2>
          <p className="text-gray-500 mb-8 max-w-2xl mx-auto">Submit your request, receive a quote, confirm payment, and a vetted agent executes on the ground with photo-verified reporting.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="px-8 py-4 gradient-brand text-white rounded-full font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all"
            >
              Get Started Free
            </Link>
            <Link
              to="/how-it-works"
              className="px-8 py-4 bg-white text-[#2E3192] border border-gray-200 rounded-full font-medium hover:border-[#2E3192] transition-all"
            >
              See How It Works
            </Link>
          </div>
        </div>
      </section>

      {/* Enterprise */}
      <section className="bg-gray-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Need a custom or enterprise solution?</h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-8">
            For recurring tasks, high-volume operations, or bespoke protocols, our advisory team will design a solution tailored to your needs.
          </p>
          <Link
            to="/contact"
            className="inline-block px-10 py-4 bg-[#4ade80] text-white rounded-xl font-bold hover:bg-[#22c55e] transition-all"
          >
            Contact Our Team
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Services;
