import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";

const basePrices: Record<string, number> = {
  errand: 5000,
  event: 15000,
  background: 10000,
  legal: 8000,
  consultancy: 25000,
  visa: 12000,
};

const complexityMultiplier: Record<string, number> = {
  standard: 1,
  high: 1.5,
  complex: 2.2,
};

const serviceLabels: Record<string, string> = {
  errand: "Errand Fulfilment",
  event: "Event Representation",
  background: "Background / Property Check",
  legal: "Document Filing",
  consultancy: "Business Advisory",
  visa: "Visa & Travel Documentation",
};

const Pricing: React.FC = () => {
  const [serviceType, setServiceType] = useState("");
  const [complexity, setComplexity] = useState("standard");
  const [duration, setDuration] = useState("2");

  const estimate = useMemo(() => {
    if (!serviceType) return null;
    const base = basePrices[serviceType] || 0;
    const mult = complexityMultiplier[complexity] || 1;
    const hrs = Math.max(1, parseInt(duration) || 1);
    const hourlyAdd = hrs > 2 ? (hrs - 2) * 1500 : 0;
    const total = Math.round((base * mult) + hourlyAdd);
    const travelCost = total * 4; // typical travel alternative is ~4x
    const savings = travelCost - total;
    return { total, travelCost, savings, savingsPercent: Math.round((savings / travelCost) * 100) };
  }, [serviceType, complexity, duration]);

  const formatNaira = (n: number) => "\u20A6" + n.toLocaleString("en-NG");

  return (
    <div>
      {/* Header */}
      <section className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Transparent Pricing</h1>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Task-based pricing with no subscriptions, no hidden fees. See what you'll pay before you commit.
          </p>
        </div>
      </section>

      {/* Cost Estimator */}
      <section className="py-12 md:py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-gray-100 shadow-xl overflow-hidden bg-white">
            <div className="bg-[#2E3192] text-white p-8">
              <h2 className="text-2xl font-bold mb-1">Cost Estimator</h2>
              <p className="text-white/70 text-sm">Get an instant cost comparison vs. handling it yourself</p>
            </div>

            <div className="p-8 space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Service Type</label>
                <select
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="">Select a service</option>
                  {Object.entries(serviceLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Task Complexity</label>
                <select
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
                  value={complexity}
                  onChange={(e) => setComplexity(e.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="high">High Priority (+50%)</option>
                  <option value="complex">Complex / Technical (+120%)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Estimated Duration (Hours)</label>
                <input
                  type="number"
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  min="1"
                  max="24"
                />
              </div>

              {/* Estimate Result */}
              {estimate && (
                <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">OneUs estimated cost</span>
                    <span className="text-2xl font-black text-[#2E3192]">{formatNaira(estimate.total)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">Typical travel alternative</span>
                    <span className="text-lg font-bold text-gray-400 line-through">{formatNaira(estimate.travelCost)}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
                    <span className="text-sm font-bold text-green-700">You save</span>
                    <div className="text-right">
                      <span className="text-xl font-black text-green-600">{formatNaira(estimate.savings)}</span>
                      <span className="text-xs font-bold text-green-500 ml-2">({estimate.savingsPercent}% less)</span>
                    </div>
                  </div>
                </div>
              )}

              {!estimate && (
                <p className="text-xs text-gray-400 text-center py-4">Select a service to see your estimate.</p>
              )}

              <Link
                to="/register"
                className="block w-full text-center py-4 gradient-brand text-white rounded-xl font-bold hover:opacity-90 transition-all"
              >
                Get Started — Create Free Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Why OneUs Pricing */}
      <section className="py-12 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold brand-blue text-center mb-12">Why our pricing works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: (
                  <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                title: "No Hidden Fees",
                desc: "The price you see in your invoice is the price you pay. No surge pricing, no subscription traps.",
              },
              {
                icon: (
                  <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                ),
                title: "60-80% Savings vs. Travel",
                desc: "Eliminate flights, hotels, and lost productivity. A OneUs task costs a fraction of doing it yourself.",
              },
              {
                icon: (
                  <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                title: "Pay Per Task",
                desc: "No monthly fees. No commitments. Submit a task only when you need one.",
              },
            ].map((item, i) => (
              <div key={i} className="bg-gray-50 p-8 rounded-2xl border border-gray-100 text-center">
                <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold brand-blue mb-2">{item.title}</h3>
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
