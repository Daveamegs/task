
import React from 'react';
import { Link } from 'react-router-dom';

const Home: React.FC = () => {
  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-20 pb-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight brand-blue mb-6 leading-tight max-w-4xl">
            Handle Out-of-state errands <span className="text-transparent bg-clip-text gradient-brand">without travelling.</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-10 max-w-3xl">
            OneUs Global Services is your trusted execution and representation partner for critical tasks, inspections, filings, and business operations across locations. 
            <strong> Save time. Reduce cost. Maintain control.</strong>
          </p>
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <Link to="/login" className="px-8 py-4 bg-brand-blue text-white rounded-full text-lg font-semibold hover:shadow-xl transition-all">
              Book a Service
            </Link>
            <Link to="/how-it-works" className="px-8 py-4 bg-gray-100 text-[#2E3192] rounded-full text-lg font-semibold hover:bg-gray-200 transition-all">
              See How It Works
            </Link>
          </div>
        </div>
      </section>

      {/* Service Portfolio */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold brand-blue mb-4">Operational excellence remotely delivered at scale</h2>
            <div className="h-1.5 w-24 gradient-brand mx-auto rounded-full"></div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { title: "Remote Errand Execution", desc: "Time sensitive and location specific tasks executed nationwide." },
              { title: "Event Representation", desc: "Physical presence at meetings, conferences and family events." },
              { title: "Background Checks", desc: "Property visits, identity checks and on-ground reports." },
              { title: "Business Advisory", desc: "Market Intelligence, partner Vetting and field-based assessments." }
            ].map((service, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all group">
                <div className="w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center mb-6 group-hover:bg-brand-blue/10">
                  <span className="brand-blue font-bold">{i+1}</span>
                </div>
                <h3 className="text-xl font-bold brand-blue mb-3">{service.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{service.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Overhead Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-4xl font-bold brand-blue mb-6">Reduce overhead by 60–80%. No travel required.</h2>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              Our operational model eliminates flights, accommodation, and lost productivity, replacing them with high-fidelity remote execution by vetted experts.
            </p>
            <button className="px-8 py-3 bg-[#4ade80] text-white rounded-lg font-bold hover:bg-[#22c55e] transition-all">
              Calculate your Savings
            </button>
          </div>
          <div className="relative">
            <img src="https://picsum.photos/seed/oneus1/800/600" alt="Operational Excellence" className="rounded-3xl shadow-2xl" />
            <div className="absolute -bottom-6 -left-6 bg-brand-blue p-8 rounded-2xl text-white shadow-xl hidden md:block">
              <p className="text-3xl font-bold">100%</p>
              <p className="text-xs uppercase tracking-widest opacity-80">Traceability</p>
            </div>
          </div>
        </div>
      </section>

      {/* USPs */}
      <section className="py-24 bg-[#2E3192] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { title: "Vetted Agent Network", desc: "Rigorous nationwide screening process for all execution partners." },
              { title: "Empirical Evidence", desc: "Transparent reporting with photos, documents, and confirmations." },
              { title: "Secure & Trackable", desc: "Real-time updates throughout the task lifecycle." }
            ].map((usp, i) => (
              <div key={i} className="text-center">
                <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <div className="w-4 h-4 bg-[#4ade80] rounded-full"></div>
                </div>
                <h3 className="text-2xl font-bold mb-4">{usp.title}</h3>
                <p className="text-white/70 leading-relaxed">{usp.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold brand-blue mb-6">Stop moving people. Start moving execution.</h2>
          <Link to="/login" className="inline-block px-10 py-5 gradient-brand text-white rounded-full text-xl font-bold hover:shadow-2xl hover:scale-105 transition-all">
            Initiate Request Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
