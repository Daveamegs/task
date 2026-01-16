
import React from 'react';

const About: React.FC = () => {
  const values = [
    { title: "Accountability", desc: "We own outcomes, not just tasks. OneUs is not a marketplace of runners. It is an execution partner." },
    { title: "Transparency", desc: "You always see what's happening. Nothing happens in the dark. Transparency is our operating philosophy." },
    { title: "Reliability", desc: "If we say it will be done, it will be done. We deliver consistently with no excuses." },
    { title: "Professionalism", desc: "We handle business with the duty it requires and with corporate standards in every single interaction." },
    { title: "Trust", desc: "We know that trust is earned through systems, not promises. Grounding trust in digital execution." }
  ];

  return (
    <div className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 mb-24 items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-green-500 mb-2 block">Our Identity</span>
            <h1 className="text-4xl md:text-5xl font-bold brand-blue mb-6">Grounding trust in digital execution.</h1>
            <p className="text-lg text-gray-600 mb-6 leading-relaxed">
              OneUs Global Services is a digital platform revolutionising inter-location business support by enabling individuals, SMEs, and corporate organisations to manage out-of-state errands seamlessly.
            </p>
            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-gray-100">
              <div>
                <h4 className="font-bold brand-blue mb-2">Our Vision</h4>
                <p className="text-sm text-gray-500">To be the leading digital enabler of seamless inter-location collaborations.</p>
              </div>
              <div>
                <h4 className="font-bold brand-blue mb-2">Our Mission</h4>
                <p className="text-sm text-gray-500">To assist businesses and individuals in handling inter-location tasks while saving them associated costs.</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
             <img src="https://picsum.photos/seed/abt1/400/500" className="rounded-2xl" alt="About 1" />
             <img src="https://picsum.photos/seed/abt2/400/500" className="rounded-2xl mt-8" alt="About 2" />
          </div>
        </div>

        <h2 className="text-3xl font-bold brand-blue text-center mb-16">Our Core Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {values.map((v, i) => (
            <div key={i} className="p-10 rounded-3xl bg-gray-50 border border-gray-100 hover:border-brand-blue/20 transition-all">
              <h3 className="text-xl font-bold brand-blue mb-4">{v.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default About;
