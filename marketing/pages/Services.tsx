
import React from 'react';

const Services: React.FC = () => {
  const categories = [
    {
      title: "Remote Errand Execution",
      items: ["Bank Filings & Document Retrieval", "LGA/State Govt. Permits", "Physical Parcel Delivery/Pickup", "Market Research & Sample Collection"],
      icon: "🏃"
    },
    {
      title: "Event Representation",
      items: ["Corporate Meeting Attendance", "Family Ceremony Representation", "Traditional Wedding Logistics", "Funeral Support & Coordination"],
      icon: "👔"
    },
    {
      title: "Property & Asset Verifications",
      items: ["Real Estate Inspections", "Vehicle History Verification", "Business Premises Audit", "Construction Progress Reporting"],
      icon: "🏠"
    },
    {
      title: "Logistics & Business Support",
      items: ["Nationwide Bulk Distribution", "Regional Partnership Vetting", "Warehousing Oversight", "Local Regulatory Liaison"],
      icon: "📈"
    }
  ];

  return (
    <div className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-black brand-blue mb-4">Enterprise-Scale Remote Operations</h1>
          <p className="text-gray-500 max-w-2xl mx-auto">We provide the physical presence your business needs, anywhere in the country.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {categories.map((cat, idx) => (
            <div key={idx} className="p-10 rounded-3xl bg-gray-50 border border-gray-100 hover:shadow-xl transition-all">
              <div className="text-4xl mb-6">{cat.icon}</div>
              <h3 className="text-2xl font-bold brand-blue mb-6">{cat.title}</h3>
              <ul className="space-y-4">
                {cat.items.map((item, i) => (
                  <li key={i} className="flex items-center space-x-3 text-gray-600">
                    <div className="w-1.5 h-1.5 bg-[#4ade80] rounded-full"></div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-20 p-12 gradient-brand rounded-3xl text-white text-center">
          <h2 className="text-3xl font-bold mb-6">Need a custom enterprise solution?</h2>
          <p className="mb-8 opacity-90 max-w-xl mx-auto">We work with corporate partners for large-scale recurring nationwide tasks. Let's discuss your specific operational requirements.</p>
          <button className="px-10 py-4 bg-white text-[#2E3192] rounded-full font-bold hover:shadow-2xl transition-all">
            Schedule a Strategy Call
          </button>
        </div>
      </div>
    </div>
  );
};

export default Services;
