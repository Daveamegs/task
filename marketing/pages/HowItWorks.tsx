
import React from 'react';

const HowItWorks: React.FC = () => {
  const steps = [
    {
      number: "01",
      title: "Request Task",
      desc: "Client submits a detailed task via the OneUs platform, specifying location, urgency, and specific requirements."
    },
    {
      number: "02",
      title: "Assign Agent",
      desc: "A verified local agent is matched based on task type, expertise, and proximity to the execution location."
    },
    {
      number: "03",
      title: "Task Execution",
      desc: "Agent executes strictly according to instructions, maintaining professional standards and discretion."
    },
    {
      number: "04",
      title: "Reporting",
      desc: "Comprehensive digital report delivered with empirical evidence, including photos and documentation."
    }
  ];

  return (
    <div className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20">
          <h1 className="text-4xl md:text-5xl font-bold brand-blue mb-4">Process Transparency</h1>
          <p className="text-xl text-gray-500 max-w-3xl mx-auto">Designed for absolute control.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-24">
          {steps.map((step, i) => (
            <div key={i} className="relative p-8 rounded-2xl border border-gray-100 bg-gray-50">
              <span className="text-6xl font-black text-gray-200 absolute -top-4 -right-2 select-none">{step.number}</span>
              <h3 className="text-2xl font-bold brand-blue mb-4 relative z-10">{step.title}</h3>
              <p className="text-gray-600 relative z-10">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-brand-blue rounded-3xl p-12 text-white">
          <h2 className="text-3xl font-bold mb-8">Operational Assurance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ul className="space-y-4">
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Fully trackable end-to-end process</span>
              </li>
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Real-time status updates via dashboard</span>
              </li>
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Standardized digital evidence collection</span>
              </li>
            </ul>
            <ul className="space-y-4">
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Nationwide verified agent coverage</span>
              </li>
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Encrypted communication and data handling</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HowItWorks;
