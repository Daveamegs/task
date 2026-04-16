import React from "react";
import { Link } from "react-router-dom";

const Home: React.FC = () => {
  return (
    <div className="overflow-hidden">
      {/* Hero Section — full-width centered */}
      <section className="relative pt-16 pb-20 md:pt-28 md:pb-36 bg-white overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-gradient-to-b from-[#2E3192]/5 to-[#4ade80]/5 rounded-full blur-3xl -mt-96 pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight brand-blue mb-6 leading-tight animate-fade-in">
            Handle Out-of-state errands{" "}
            <span className="text-transparent bg-clip-text gradient-brand">
              without travelling.
            </span>
          </h1>
          <p
            className="text-lg md:text-xl text-gray-600 mb-10 max-w-2xl mx-auto animate-fade-in"
            style={{ animationDelay: "0.1s" }}
          >
            OneUs Global Services is your trusted remote execution platform
            for critical tasks, inspections, filings, and business
            operations across locations.
            <strong> Save time. Reduce cost. Maintain control.</strong>
          </p>
          <div
            className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6 justify-center animate-fade-in"
            style={{ animationDelay: "0.2s" }}
          >
            {/* Primary CTA — dominant gradient pill */}
            <Link
              to="/register"
              className="px-10 py-4 gradient-brand text-white rounded-full text-lg font-bold shadow-lg shadow-blue-900/20 hover:shadow-xl hover:scale-[1.02] transition-all text-center"
            >
              Get Started Free
            </Link>
            {/* Secondary CTA — text-only with arrow, clearly subordinate */}
            <Link
              to="/how-it-works"
              className="inline-flex items-center gap-2 text-base font-medium text-gray-500 hover:text-[#2E3192] transition-colors"
            >
              See How It Works
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-400 animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Vetted Agents</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>36 States Covered</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Photo-Verified Reports</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>No Travel Required</span>
            </div>
          </div>
        </div>
      </section>

      {/* Dual-Sided Platform Explainer — Client vs Agent (OUG-071) */}
      <section className="py-20 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold brand-blue mb-3">Two Sides, One Platform</h2>
            <p className="text-gray-500 max-w-2xl mx-auto">OneUs connects people who need tasks done remotely with vetted agents who execute on the ground.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Client side */}
            <div className="relative bg-gradient-to-br from-[#2E3192]/5 to-blue-50 rounded-3xl p-8 border border-blue-100">
              <div className="w-14 h-14 bg-[#2E3192] rounded-2xl flex items-center justify-center mb-5">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold brand-blue mb-2">For Clients</h3>
              <p className="text-gray-600 text-sm leading-relaxed mb-5">
                You have a task that needs to be handled in another city or state. Submit your request, pay securely, and receive a verified report — all without travelling.
              </p>
              <ul className="space-y-2 mb-6">
                {["Submit tasks from anywhere", "Track progress in real-time", "Receive photo-verified reports"].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
              >
                Register as Client
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>

            {/* Agent side */}
            <div className="relative bg-gradient-to-br from-green-50 to-emerald-50 rounded-3xl p-8 border border-green-100">
              <div className="w-14 h-14 bg-green-600 rounded-2xl flex items-center justify-center mb-5">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-green-800 mb-2">For Agents</h3>
              <p className="text-gray-600 text-sm leading-relaxed mb-5">
                You are a trusted professional on the ground. Join our vetted network to receive task assignments, execute them, and earn on your schedule.
              </p>
              <ul className="space-y-2 mb-6">
                {["Get assigned tasks in your area", "Flexible schedule, earn per task", "Build your verified agent profile"].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/register?role=agent"
                className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
              >
                Apply as Agent
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust/USP Cards — with proper SVG icons matching each value */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* 1. Vetted Agent Network */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all text-center">
              <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <svg className="w-7 h-7 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold brand-blue mb-2">Vetted Agent Network</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Rigorous nationwide screening process for all execution partners.
              </p>
            </div>

            {/* 2. Empirical Evidence */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all text-center">
              <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <svg className="w-7 h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold brand-blue mb-2">Empirical Evidence</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Transparent reporting with photos, documents, and confirmations.
              </p>
            </div>

            {/* 3. Secure & Trackable */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all text-center">
              <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <h3 className="text-lg font-bold brand-blue mb-2">Secure & Trackable</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Real-time updates throughout the task lifecycle.
              </p>
            </div>

            {/* 4. Strategic Precision */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all text-center">
              <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <svg className="w-7 h-7 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold brand-blue mb-2">Strategic Precision</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Every task is designed with precision and operational intent.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Service Portfolio */}
      <section className="py-12 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold brand-blue mb-4">
              Operational excellence remotely delivered at scale
            </h2>
            <div className="h-1.5 w-24 gradient-brand mx-auto rounded-full"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: (
                  <svg className="w-6 h-6 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                ),
                title: "Remote Errand Execution",
                desc: "Time sensitive and location specific tasks executed nationwide.",
              },
              {
                icon: (
                  <svg className="w-6 h-6 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                ),
                title: "Event Representation",
                desc: "Physical presence at meetings, conferences and family events.",
              },
              {
                icon: (
                  <svg className="w-6 h-6 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                ),
                title: "Background Checks",
                desc: "Property visits, identity checks and on-ground reports.",
              },
              {
                icon: (
                  <svg className="w-6 h-6 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                ),
                title: "Business Advisory",
                desc: "Market intelligence, partner vetting and field-based assessments.",
              },
            ].map((service, i) => (
              <div
                key={i}
                className="bg-gray-50 p-8 rounded-2xl border border-gray-100 hover:shadow-lg transition-all group"
              >
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center mb-6 group-hover:bg-blue-50 transition-colors">
                  {service.icon}
                </div>
                <h3 className="text-xl font-bold brand-blue mb-3">
                  {service.title}
                </h3>
                <p className="text-gray-500 text-sm leading-relaxed">
                  {service.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Overhead Section */}
      <section className="py-12 md:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold brand-blue mb-6">
              Reduce overhead by 60-80%. No travel required.
            </h2>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              Our operational model eliminates flights, accommodation, and lost
              productivity, replacing them with high-fidelity remote execution by
              vetted experts.
            </p>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-8 py-3 border-2 border-[#2E3192] text-[#2E3192] rounded-lg font-bold hover:bg-[#2E3192] hover:text-white transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              Calculate your Savings
            </Link>
          </div>
          <div className="relative">
            <img
              src="/overhead-section.jpg"
              alt="Remote execution across locations"
              className="rounded-3xl h-48 sm:h-64 md:h-80 w-full object-cover shadow-lg"
            />
            <div className="absolute -bottom-6 -left-6 bg-brand-blue p-8 rounded-2xl text-white shadow-xl hidden md:block">
              <p className="text-3xl font-bold">100%</p>
              <p className="text-xs uppercase tracking-widest opacity-80">
                Traceability
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How to Get Started — clear onboarding steps (OUG-069) */}
      <section className="py-12 md:py-24 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold brand-blue mb-3">Get Started in 3 Simple Steps</h2>
            <p className="text-gray-500">From sign-up to task completion in minutes, not weeks.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 md:gap-0 relative">
            {/* Connecting line (desktop only) */}
            <div className="hidden md:block absolute top-12 left-[16.67%] right-[16.67%] h-0.5 bg-gradient-to-r from-[#2E3192] via-[#2E3192]/50 to-[#4ade80]" />

            {[
              {
                step: "1",
                title: "Create Your Account",
                desc: "Register for free as a client. Fill in your name, email, and set a password. It takes under a minute.",
                color: "bg-[#2E3192]",
                icon: (
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                ),
              },
              {
                step: "2",
                title: "Submit Your Task",
                desc: "Describe what you need done, where, and any special instructions. Upload documents if needed.",
                color: "bg-[#2E3192]",
                icon: (
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                ),
              },
              {
                step: "3",
                title: "Get Your Report",
                desc: "A vetted agent executes on-ground. You receive photo-verified reports and documents directly in your dashboard.",
                color: "bg-[#4ade80]",
                icon: (
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
              },
            ].map((item, i) => (
              <div key={i} className="text-center px-6 py-8 relative z-10">
                <div className={`w-12 h-12 ${item.color} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-4 bg-brand-blue text-white rounded-full text-lg font-semibold hover:shadow-xl transition-all"
            >
              Create Free Account
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <p className="text-xs text-gray-400 mt-3">No credit card required. Free to sign up.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 md:py-24 bg-[#2E3192] text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-white mb-4">
            Stop moving people. Start moving execution.
          </h2>
          <p className="text-white/70 mb-10">Join hundreds of businesses and individuals using OneUs to get things done remotely.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {/* Primary */}
            <Link
              to="/register"
              className="px-10 py-4 bg-white text-[#2E3192] rounded-full text-lg font-bold shadow-lg hover:shadow-2xl hover:scale-[1.02] transition-all"
            >
              Get Started Free
            </Link>
            {/* Secondary — clearly lighter, agent path */}
            <Link
              to="/register?role=agent"
              className="px-10 py-4 border-2 border-white/40 text-white rounded-full text-lg font-semibold hover:border-white hover:bg-white/10 transition-all"
            >
              Apply as Agent
            </Link>
          </div>
          <p className="text-white/40 text-xs mt-6">No credit card required &middot; Free to sign up</p>
        </div>
      </section>
    </div>
  );
};

export default Home;
