import React from "react";
import { Link } from "react-router-dom";

const categories = [
  {
    icon: "\u{1F464}",
    iconBg: "bg-blue-50",
    title: "Personal Services",
    description: "Discreet, high-fidelity execution for individuals.",
    capabilities: ["Errand Fulfilment", "Event Representation"],
    capDescs: [
      "Nationwide logistics and pickup",
      "Professional on-ground presence",
    ],
  },
  {
    icon: "\u{1F6E0}\uFE0F",
    iconBg: "bg-green-50",
    title: "Custom Representation",
    description:
      "High-complexity specialized tasks with bespoke protocols.",
    capabilities: [],
    capDescs: [],
    cta: { text: "Inquire via Advisory", href: "/contact" },
  },
  {
    icon: "\u{1F3E2}",
    iconBg: "bg-purple-50",
    title: "Business & Enterprise",
    description: "On-ground operational support for SMEs and corporations.",
    capabilities: ["Legal Support", "Background Checks", "Business Consultancy"],
    capDescs: [
      "Filing and administrative",
      "Identity and property verification",
      "Field intelligence",
    ],
  },
];

const Services: React.FC = () => {
  return (
    <div>
      {/* Dark Header */}
      <section className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Designed for remote control.
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Every service is built for transparency, accountability, and
            documented evidence.
          </p>
        </div>
      </section>

      {/* Service Categories */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {categories.map((cat, idx) => (
              <div
                key={idx}
                className="p-10 rounded-3xl bg-gray-50 border border-gray-100 hover:shadow-xl transition-all"
              >
                <div
                  className={`w-16 h-16 ${cat.iconBg} rounded-2xl flex items-center justify-center mb-6 text-3xl`}
                >
                  {cat.icon}
                </div>
                <h3 className="text-2xl font-bold brand-blue mb-3">
                  {cat.title}
                </h3>
                <p className="text-gray-500 text-sm mb-6">{cat.description}</p>

                {cat.capabilities.length > 0 && (
                  <ul className="space-y-4">
                    {cat.capabilities.map((cap, i) => (
                      <li key={i}>
                        <span className="font-bold text-gray-800 text-sm">
                          {cap}
                        </span>
                        {cat.capDescs[i] && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            {cat.capDescs[i]}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {cat.cta && (
                  <Link
                    to={cat.cta.href}
                    className="inline-block mt-6 px-6 py-3 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
                  >
                    {cat.cta.text}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Strategic Planning CTA */}
      <section className="bg-gray-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Strategic Planning
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-8">
            Calculate your project overhead and see how much you can save with
            OneUs remote execution model.
          </p>
          <Link
            to="/pricing"
            className="inline-block px-10 py-4 bg-[#4ade80] text-white rounded-xl font-bold hover:bg-[#22c55e] transition-all"
          >
            Access Pricing Portal
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Services;
