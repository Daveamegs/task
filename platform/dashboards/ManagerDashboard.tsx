
import React from 'react';

const ManagerDashboard: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold brand-blue">Management Hub</h1>
          <p className="text-gray-500 text-sm">Overseeing 24 active agents and 12 states.</p>
        </div>
        <div className="flex space-x-3">
           <button className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold">Broadcast Update</button>
           <button className="px-5 py-2.5 bg-brand-blue text-white rounded-lg text-sm font-bold">+ Onboard Agent</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h3 className="font-bold brand-blue mb-6">Pending Assignments</h3>
          <div className="space-y-4">
             {[
               { id: 'T-1045', task: 'Govt. Filing', loc: 'Ibadan', urgency: 'High' },
               { id: 'T-1048', task: 'Asset Inspection', loc: 'Port Harcourt', urgency: 'Medium' }
             ].map((task, i) => (
               <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                 <div>
                   <p className="text-sm font-bold brand-blue">{task.task} ({task.id})</p>
                   <p className="text-xs text-gray-500">{task.loc} • Urgency: {task.urgency}</p>
                 </div>
                 <button className="text-xs font-bold text-white bg-[#4ade80] px-3 py-1.5 rounded-lg">Assign Now</button>
               </div>
             ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h3 className="font-bold brand-blue mb-6">Active Agent Performance</h3>
          <div className="space-y-6">
            {[
              { name: 'Emeka A.', tasks: 12, rating: 4.9, status: 'On-Field' },
              { name: 'Sarah J.', tasks: 8, rating: 4.8, status: 'Idle' }
            ].map((agent, i) => (
               <div key={i} className="flex items-center justify-between">
                 <div className="flex items-center space-x-3">
                   <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-brand-blue text-xs">{agent.name[0]}</div>
                   <div>
                     <p className="text-sm font-bold">{agent.name}</p>
                     <p className="text-[10px] text-gray-400 uppercase font-bold">{agent.tasks} Tasks Completed</p>
                   </div>
                 </div>
                 <div className="text-right">
                   <p className="text-xs font-bold text-gray-700">⭐ {agent.rating}</p>
                   <p className={`text-[9px] font-bold uppercase ${agent.status === 'On-Field' ? 'text-green-500' : 'text-gray-400'}`}>{agent.status}</p>
                 </div>
               </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
