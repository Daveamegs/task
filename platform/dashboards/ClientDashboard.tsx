
import React, { useState } from 'react';
import { TaskStatus } from '../../types';
import TaskForm from '../components/TaskForm';

const ClientDashboard: React.FC = () => {
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [tasks] = useState([
    { id: 'T-1001', type: 'Property Visit', location: 'Abuja, NG', status: TaskStatus.PENDING_INVOICE, date: '2023-10-25' },
    { id: 'T-1002', type: 'Document Filing', location: 'Lagos, NG', status: TaskStatus.IN_PROGRESS, date: '2023-10-24' },
    { id: 'T-1003', type: 'Errand Fulfilment', location: 'Kano, NG', status: TaskStatus.COMPLETED, date: '2023-10-20' },
  ]);

  return (
    <div className="space-y-8">
      {isTaskModalOpen && <TaskForm onClose={() => setIsTaskModalOpen(false)} />}
      
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold brand-blue">Enterprise Portal</h1>
          <p className="text-gray-500 text-sm">Welcome back. Manage your nationwide remote operations.</p>
        </div>
        <button 
          onClick={() => setIsTaskModalOpen(true)}
          className="px-6 py-3 gradient-brand text-white rounded-xl font-bold hover:shadow-lg transition-all transform hover:-translate-y-0.5"
        >
          + Request New Execution
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Active Tasks', value: '03', color: 'orange' },
          { label: 'Pending Payment', value: '01', color: 'red' },
          { label: 'Completed', value: '45', color: 'green' },
          { label: 'Credit Balance', value: '₦0.00', color: 'blue' }
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:border-brand-blue/30 transition-all cursor-default">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-2xl font-black brand-blue">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
           <h3 className="font-bold brand-blue">Recent Operations</h3>
           <div className="flex space-x-2">
              <input type="text" placeholder="Search ID..." className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-brand-blue" />
           </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <th className="px-8 py-5">Reference</th>
                <th className="px-8 py-5">Execution Type</th>
                <th className="px-8 py-5">Region</th>
                <th className="px-8 py-5">Current Status</th>
                <th className="px-8 py-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="px-8 py-5 text-sm font-bold text-gray-900">{task.id}</td>
                  <td className="px-8 py-5 text-sm text-gray-600 font-medium">{task.type}</td>
                  <td className="px-8 py-5 text-sm text-gray-500">{task.location}</td>
                  <td className="px-8 py-5">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-tight ${
                      task.status === TaskStatus.COMPLETED ? 'bg-green-100 text-green-700' :
                      task.status === TaskStatus.IN_PROGRESS ? 'bg-blue-100 text-blue-700' :
                      task.status === TaskStatus.PENDING_INVOICE ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      <span className="w-1 h-1 rounded-full bg-current mr-1.5 animate-pulse"></span>
                      {task.status}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button className="text-[11px] font-bold text-brand-blue bg-blue-50 px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">Track Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
