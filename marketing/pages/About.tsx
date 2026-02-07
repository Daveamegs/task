import React from "react";
import { Link } from "react-router-dom";

const values = [
  {
    title: "Accountability",
    desc: "We own outcomes, not just tasks. OneUs is not a marketplace of runners. It is an execution partner. Every output is our reputation — and the backbone of our trust promise.",
    borderColor: "border-blue-500",
  },
  {
    title: "Transparency",
    desc: "You always see what's happening. Nothing happens in the dark. Transparency is not a feature — it is our operating philosophy.",
    borderColor: "border-green-500",
  },
  {
    title: "Reliability",
    desc: "If we say it will be done, it will be done. We deliver consistently with no excuses.",
    borderColor: "border-purple-500",
  },
  {
    title: "Professionalism",
    desc: "Corporate standards in every field interaction. We handle business with the duty it requires.",
    borderColor: "border-orange-500",
  },
  {
    title: "Trust",
    desc: "Trust earned through systems, not promises. We know that trust is earned through verifiable systems, not verbal assurances. Grounding trust in digital execution.",
    borderColor: "border-red-500",
    span2: true,
  },
];

const About: React.FC = () => {
  return (
    <div>
      {/* Blue Header */}
      <section className="bg-[#2E3192] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-green-300 mb-2 block">
            Operational Identity
          </span>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Grounding trust in digital execution.
          </h1>
          <p className="text-white/70 max-w-3xl mx-auto">
            OneUs Global Services is a digital platform revolutionising
            inter-location business support by enabling individuals, SMEs, and
            corporate organisations to manage out-of-state errands seamlessly
            across all 36 states and the FCT.
          </p>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-24">
            <div className="bg-[#2E3192] text-white p-10 rounded-3xl">
              <div className="text-4xl mb-4">{"\u{1F441}\uFE0F"}</div>
              <h3 className="text-2xl font-bold mb-4">Our Vision</h3>
              <p className="text-white/80 leading-relaxed">
                To be the leading digital enabler of seamless inter-location
                collaborations.
              </p>
            </div>
            <div className="bg-[#22c55e] text-white p-10 rounded-3xl">
              <div className="text-4xl mb-4">{"\u{1F680}"}</div>
              <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
              <p className="text-white/80 leading-relaxed">
                To assist businesses and individuals in handling inter-location
                tasks while saving them associated costs.
              </p>
            </div>
          </div>

          {/* Core Values */}
          <h2 className="text-3xl font-bold brand-blue text-center mb-16">
            Our Core Values
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {values.map((v, i) => (
              <div
                key={i}
                className={`p-10 rounded-3xl bg-gray-50 border border-gray-100 border-t-4 ${v.borderColor} hover:shadow-lg transition-all ${
                  v.span2 ? "md:col-span-2 lg:col-span-2" : ""
                }`}
              >
                <h3 className="text-xl font-bold brand-blue mb-4">
                  {v.title}
                </h3>
                <p className="text-gray-500 text-sm leading-relaxed">
                  {v.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gray-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Stop moving people. Start moving execution.
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-8">
            Join the growing number of businesses and individuals who trust
            OneUs for remote task execution.
          </p>
          <Link
            to="/login"
            className="inline-block px-10 py-4 gradient-brand text-white rounded-full font-bold hover:shadow-2xl hover:scale-105 transition-all"
          >
            Get Started Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default About;
