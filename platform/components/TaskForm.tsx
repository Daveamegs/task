
import React, { useState } from 'react';

const TaskForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-2xl font-bold brand-blue">Request New Task</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors">✕</button>
        </div>
        
        <div className="p-8 overflow-y-auto space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Service Type</label>
              <select className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue">
                <option>Property Visit</option>
                <option>Document Filing</option>
                <option>Event Representation</option>
                <option>Errand Fulfilment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Target State</label>
              <select className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue">
                <option>Lagos</option>
                <option>Abuja (FCT)</option>
                <option>Rivers (PH)</option>
                <option>Kano</option>
                <option>Oyo (Ibadan)</option>
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Detailed Instructions</label>
            <textarea rows={5} className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue" placeholder="Describe exactly what needs to be done..."></textarea>
          </div>

          <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
             <h4 className="text-sm font-bold brand-blue mb-2">🔒 Secure Submission</h4>
             <p className="text-xs text-blue-600/70 leading-relaxed">
               By submitting, you agree to our representation terms. An Admin will review your request and generate an invoice within 1-2 business hours.
             </p>
          </div>
        </div>

        <div className="p-8 bg-gray-50 border-t border-gray-100 flex justify-end space-x-4">
          <button onClick={onClose} className="px-6 py-3 font-bold text-gray-500">Cancel</button>
          <button className="px-10 py-3 bg-brand-blue text-white rounded-xl font-bold hover:shadow-lg transition-all">Submit Request</button>
        </div>
      </div>
    </div>
  );
};

export default TaskForm;
