
import React from 'react';
import { TaskStatus } from '../../types';

const AgentDashboard: React.FC = () => {
  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-2xl shadow-sm border-l-4 border-orange-500">
           <h4 className="text-gray-400 text-xs font-bold uppercase mb-2">Active Jobs</h4>
           <p className="text-4xl font-black brand-blue">02</p>
        </div>
        <div className="bg-white p-8 rounded-2xl shadow-sm border-l-4 border-green-500">
           <h4 className="text-gray-400 text-xs font-bold uppercase mb-2">Completed this Month</h4>
           <p className="text-4xl font-black brand-blue">14</p>
        </div>
        <div className="bg-white p-8 rounded-2xl shadow-sm border-l-4 border-blue-500">
           <h4 className="text-gray-400 text-xs font-bold uppercase mb-2">Earnings (Pending)</h4>
           <p className="text-4xl font-black brand-blue">₦45k</p>
        </div>
      </div>

      {/* Active Tasks */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
           <h3 className="font-bold brand-blue">Assigned Operations</h3>
           <span className="text-xs text-gray-400">Response standard: 2 hours</span>
        </div>
        <div className="p-6 space-y-6">
           {[
             { id: 'T-9921', client: 'Enterprise Corp', type: 'Site Inspection', loc: 'Wuse II, Abuja', deadline: 'Today, 4PM' },
             { id: 'T-9945', client: 'Private Client', type: 'Pickup & Dispatch', loc: 'Lekki Phase 1', deadline: 'Tomorrow, 10AM' }
           ].map((task) => (
             <div key={task.id} className="p-6 border border-gray-100 rounded-2xl hover:border-brand-blue/30 transition-all flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
               <div className="flex items-start space-x-4">
                 <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-xl">📍</div>
                 <div>
                   <div className="flex items-center space-x-2">
                     <span className="text-sm font-black brand-blue">{task.id}</span>
                     <span className="px-2 py-0.5 bg-orange-100 text-orange-600 text-[9px] font-bold rounded uppercase">In Progress</span>
                   </div>
                   <h4 className="font-bold text-gray-800">{task.type}</h4>
                   <p className="text-xs text-gray-500">{task.loc} • {task.client}</p>
                 </div>
               </div>
               <div className="flex flex-col md:items-end">
                 <p className="text-[10px] text-gray-400 font-bold uppercase mb-2">Deadline: {task.deadline}</p>
                 <div className="flex space-x-2">
                    <button className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold hover:bg-gray-50">View Details</button>
                    <button className="px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-bold hover:opacity-90">Upload Evidence</button>
                 </div>
               </div>
             </div>
           ))}
        </div>
      </div>

      {/* Guidance */}
      <div className="bg-gray-50 p-6 rounded-2xl border border-dashed border-gray-300">
         <h4 className="text-sm font-bold brand-blue mb-2">💡 Reporting Guidelines</h4>
         <p className="text-xs text-gray-500 leading-relaxed">
           Remember to upload high-resolution photos and obtain digital signatures where required. 
           All reports must be submitted within 3 hours of task completion to ensure same-day client delivery.
         </p>
      </div>
    </div>
  );
};

export default AgentDashboard;
