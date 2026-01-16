
import React from 'react';
import { Link } from 'react-router-dom';

const Register: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-3xl shadow-xl">
        <div className="text-center">
          <div className="flex justify-center mb-4">
             <div className="w-12 h-12 gradient-brand rounded-xl flex items-center justify-center text-white font-bold text-2xl">U</div>
          </div>
          <h2 className="text-3xl font-extrabold brand-blue">Create Account</h2>
          <p className="mt-2 text-sm text-gray-500">Join the OneUs Global platform today.</p>
        </div>

        <form className="mt-8 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Full Name</label>
            <input type="text" required className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl" placeholder="John Doe" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Email Address</label>
            <input type="email" required className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl" placeholder="john@example.com" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Password</label>
            <input type="password" required className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl" />
          </div>
          <div className="flex items-center">
            <input type="checkbox" className="h-4 w-4 text-brand-blue border-gray-300 rounded" required />
            <label className="ml-2 block text-xs text-gray-500">I agree to the Terms of Service and Privacy Policy</label>
          </div>
          <button className="w-full py-4 bg-brand-blue text-white rounded-xl font-bold hover:opacity-90 transition-all">
            Register
          </button>
        </form>

        <div className="text-center text-sm">
          <span className="text-gray-500">Already have an account? </span>
          <Link to="/login" className="font-bold text-brand-blue hover:underline">Login here</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
