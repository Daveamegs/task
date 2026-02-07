import React, { useState } from "react";
import { Link } from "react-router-dom";

const Pricing: React.FC = () => {
  const [serviceType, setServiceType] = useState("");
  const [complexity, setComplexity] = useState("");
  const [locationState, setLocationState] = useState("");
  const [duration, setDuration] = useState("");

  return (
    <div>
      {/* Dark Header */}
      <section className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Strategic Planning
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Calculate your project overhead and discover how much you can save
            with the OneUs remote execution model.
          </p>
        </div>
      </section>

      {/* Cost Estimator */}
      <section className="py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-gray-100 shadow-xl overflow-hidden">
            {/* Form Header */}
            <div className="bg-[#2E3192] text-white p-8">
              <h2 className="text-2xl font-bold mb-1">
                Cost Service Estimator
              </h2>
              <p className="text-white/70 text-sm">
                Get an instant cost overview for your task
              </p>
            </div>

            {/* Form Body */}
            <div className="p-8 space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Service Type
                </label>
                <select
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="">Select a service</option>
                  <option value="errand">Errand Fulfilment</option>
                  <option value="event">Event Representation</option>
                  <option value="background">Background Check</option>
                  <option value="legal">Legal Filing</option>
                  <option value="consultancy">Business Consultancy</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Task Complexity
                </label>
                <select
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
                  value={complexity}
                  onChange={(e) => setComplexity(e.target.value)}
                >
                  <option value="">Select complexity</option>
                  <option value="standard">Standard</option>
                  <option value="high">High Priority</option>
                  <option value="complex">Complex / Technical</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Location State
                </label>
                <select
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
                  value={locationState}
                  onChange={(e) => setLocationState(e.target.value)}
                >
                  <option value="">Select state</option>
                  <option value="abuja">Abuja</option>
                  <option value="lagos">Lagos</option>
                  <option value="ph">Port Harcourt</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Duration (Hours)
                </label>
                <input
                  type="number"
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
                  placeholder="2"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  min="1"
                />
              </div>

              <p className="text-xs text-gray-400 text-center">
                Sign in to Pricing Portal for detailed breakdown.
              </p>

              <Link
                to="/login"
                className="block w-full text-center py-4 bg-[#4ade80] text-white rounded-xl font-bold hover:bg-[#22c55e] transition-all"
              >
                Access Pricing Portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Why OneUs Pricing */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold brand-blue text-center mb-16">
            Why Use OneUs Pricing
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: "\u{1F4B0}",
                title: "Transparent Costs",
                desc: "No hidden fees. What you see is what you pay.",
              },
              {
                icon: "\u{1F4C9}",
                title: "Reduced Overhead",
                desc: "Save 60-80% compared to traditional travel-based execution.",
              },
              {
                icon: "\u26A1",
                title: "Instant Quotes",
                desc: "Real-time estimates for tasks nationwide.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100 text-center hover:shadow-lg transition-all"
              >
                <div className="text-4xl mb-4">{item.icon}</div>
                <h3 className="text-xl font-bold brand-blue mb-3">
                  {item.title}
                </h3>
                <p className="text-gray-500 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Pricing;
