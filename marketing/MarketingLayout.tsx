
import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';

const MarketingLayout: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Services', path: '/services' },
    { name: 'How It Works', path: '/how-it-works' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 gradient-brand rounded-lg flex items-center justify-center text-white font-bold text-xl">U</div>
            <span className="text-xl font-bold tracking-tight brand-blue">OneUs Global</span>
          </Link>
          
          <nav className="hidden md:flex space-x-8">
            {navItems.map((item) => (
              <Link 
                key={item.path}
                to={item.path}
                className={`text-sm font-medium transition-colors hover:text-[#2E3192] ${
                  location.pathname === item.path ? 'text-[#2E3192]' : 'text-gray-500'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center space-x-4">
            <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-[#2E3192]">Login</Link>
            <Link to="/login" className="px-5 py-2.5 bg-brand-blue text-white rounded-full text-sm font-semibold hover:opacity-90 transition-all">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-1">
             <div className="w-10 h-10 gradient-brand rounded-lg flex items-center justify-center text-white font-bold text-xl mb-4">U</div>
             <p className="text-sm text-gray-500">
               Your trusted execution and representation partner for critical tasks across locations.
             </p>
          </div>
          <div>
            <h4 className="font-bold brand-blue mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/services">Services</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold brand-blue mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>Privacy Policy</li>
              <li>Terms of Service</li>
              <li>Compliance</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold brand-blue mb-4">Support</h4>
            <p className="text-sm text-gray-600 mb-2">info@oneusglobal.com</p>
            <p className="text-sm text-gray-600">08023145932</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-gray-200 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} OneUs Global Services. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default MarketingLayout;
