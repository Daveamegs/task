import React from "react";
import { Link } from "react-router-dom";

const steps = [
  {
    number: "01",
    title: "Request Task",
    desc: "Client submits a detailed task via the OneUs platform, specifying location, urgency, and specific requirements.",
    color: "bg-[#2E3192]",
  },
  {
    number: "02",
    title: "Assign Agent",
    desc: "A verified local agent is matched based on task type, expertise, and proximity to the execution location.",
    color: "bg-[#2E3192]",
  },
  {
    number: "03",
    title: "Task Execution",
    desc: "Agent executes strictly according to instructions, maintaining professional standards and discretion.",
    color: "bg-[#2E3192]",
  },
  {
    number: "04",
    title: "Reporting",
    desc: "Comprehensive digital report delivered with empirical evidence, including photos and documentation.",
    color: "bg-[#22c55e]",
  },
];

const assurances = [
  "Fully trackable end-to-end process",
  "Real-time status updates via dashboard",
  "Standardized digital evidence collection",
  "Nationwide verified agent coverage",
  "Encrypted communication and data handling",
];

const HowItWorks: React.FC = () => {
  return (
    <div>
      {/* Dark Header */}
      <section className="bg-gray-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Designed for absolute control.
          </h1>
          <p className="text-gray-400 max-w-3xl mx-auto">
            Our process is built for transparency, accountability, and
            documented evidence at every step.
          </p>
        </div>
      </section>

      {/* 4-Step Process */}
      <section className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200 hidden md:block" />

            <div className="space-y-12">
              {steps.map((step, i) => (
                <div key={i} className="flex items-start space-x-8">
                  {/* Step circle */}
                  <div
                    className={`relative z-10 w-12 h-12 ${step.color} rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0`}
                  >
                    {step.number}
                  </div>
                  {/* Step content */}
                  <div className="pb-4">
                    <h3 className="text-2xl font-bold brand-blue mb-2">
                      {step.title}
                    </h3>
                    <p className="text-gray-600 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Operational Assurance */}
      <section className="py-20 bg-[#2E3192] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-10">Operational Assurance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assurances.map((item, i) => (
              <div key={i} className="flex items-center space-x-4 bg-white/10 p-5 rounded-xl">
                <div className="w-3 h-3 bg-green-400 rounded-full shrink-0" />
                <span className="text-white/90">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold brand-blue mb-4">
            Need immediate execution?
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto mb-8">
            Most errands begin within 2 hours of verification. Agents across all
            36 states.
          </p>
          <Link
            to="/login"
            className="inline-block px-10 py-4 gradient-brand text-white rounded-full font-bold hover:shadow-2xl hover:scale-105 transition-all"
          >
            Initiate Request Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HowItWorks;
