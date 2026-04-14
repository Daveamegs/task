import React, { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import PageMeta from "../platform/components/PageMeta";

const pageMeta: Record<string, { title: string; description: string }> = {
  "/": {
    title: "OneUs Global Services - Remote Execution Platform",
    description: "OneUs Global Services is a remote execution platform for critical tasks, inspections, filings, and business operations across locations. Save time. Reduce cost. Maintain control.",
  },
  "/services": {
    title: "Our Services",
    description: "Remote errand execution, event representation, background checks, property visits, document procurement, and business advisory services across Nigeria.",
  },
  "/how-it-works": {
    title: "How It Works",
    description: "Submit a task, get invoiced, and receive a verified report from a vetted agent. OneUs handles remote execution in 3 simple steps.",
  },
  "/pricing": {
    title: "Pricing",
    description: "Transparent, task-based pricing for remote execution services. No subscriptions. Pay only for the tasks you need done.",
  },
  "/about": {
    title: "About Us",
    description: "OneUs Global Services connects people who need tasks done remotely with vetted agents who execute on the ground across Nigeria.",
  },
  "/contact": {
    title: "Contact Us",
    description: "Get in touch with OneUs Global Services. Reach our team for inquiries, partnerships, or support.",
  },
  "/terms": {
    title: "Terms of Service",
    description: "Terms and conditions for using the OneUs Global Services platform.",
  },
  "/privacy": {
    title: "Privacy Policy",
    description: "How OneUs Global Services collects, uses, and protects your personal information.",
  },
};

const MarketingLayout: React.FC = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
    { name: "How It Works", path: "/how-it-works" },
    { name: "Pricing", path: "/pricing" },
    { name: "About Us", path: "/about" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3">
            <img
              src="/oneus-logo.png"
              alt="OneUs Global"
              className="h-10 w-auto"
            />
            <span className="text-xl font-bold tracking-tight brand-blue">
              OneUs Global
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex space-x-8" data-nav="desktop">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`text-sm font-medium transition-colors hover:text-[#2E3192] ${
                  location.pathname === item.path
                    ? "text-[#2E3192]"
                    : "text-gray-500"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center space-x-4" data-nav="desktop-cta">
            <Link
              to="/login"
              className="text-sm font-medium text-gray-700 hover:text-[#2E3192]"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 bg-brand-blue text-white rounded-full text-sm font-semibold hover:opacity-90 transition-all"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile: CTA + hamburger */}
          <div className="md:hidden flex items-center gap-2" data-nav="hamburger">
            <Link
              to="/login"
              className="text-xs font-medium text-gray-600 hover:text-[#2E3192] px-3 py-2.5"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="px-4 py-2.5 bg-brand-blue text-white rounded-full text-xs font-semibold hover:opacity-90 transition-all"
            >
              Get Started
            </Link>
            <button
              className="p-2 text-gray-600 hover:text-[#2E3192]"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-3" data-nav="mobile-menu">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block text-sm font-medium py-3 ${
                  location.pathname === item.path
                    ? "text-[#2E3192]"
                    : "text-gray-600"
                }`}
              >
                {item.name}
              </Link>
            ))}
            {/* Login/Get Started already visible in mobile header bar */}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        <PageMeta
          title={pageMeta[location.pathname]?.title || "OneUs Global Services"}
          description={pageMeta[location.pathname]?.description}
          canonical={location.pathname}
        />
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-1">
            <img
              src="/oneus-logo.png"
              alt="OneUs Global"
              className="h-10 w-auto mb-4"
            />
            <p className="text-sm text-gray-500">
              Your trusted execution and representation partner for critical
              tasks across locations.
            </p>
          </div>

          <div>
            <h4 className="font-bold brand-blue mb-4">Navigation</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <Link to="/about" className="hover:text-[#2E3192]">About Us</Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-[#2E3192]">Services</Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-[#2E3192]">How It Works</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-[#2E3192]">Pricing</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold brand-blue mb-4">Contact</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>19 Chelsea Chibuzor street, Katampe Main, Abuja</li>
              <li>
                <a href="mailto:info@oneusglobal.com" className="hover:text-[#2E3192]">
                  info@oneusglobal.com
                </a>
              </li>
              <li>08023145932</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold brand-blue mb-4">Legal & Social</h4>
            <ul className="space-y-2 text-sm text-gray-600 mb-4">
              <li>
                <Link to="/privacy" className="hover:text-[#2E3192]">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#2E3192]">Terms of Service</Link>
              </li>
            </ul>
            <div className="flex space-x-4">
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-[#2E3192] transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-[#2E3192] transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-gray-200 text-center text-xs text-gray-400">
          &copy; {new Date().getFullYear()} OneUs Global Services. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default MarketingLayout;
