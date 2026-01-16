
import React from 'react';

const AdminDashboard: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'System Health', value: '99.9%', trend: 'Operational', color: 'green' },
          { label: 'Pending Verifications', value: '12', trend: 'In Queue', color: 'orange' },
          { label: 'Weekly Revenue', value: '₦4.2M', trend: '↑ 12% vs LW', color: 'blue' },
          { label: 'Avg. Turnaround', value: '4.2h', trend: 'Within SLA', color: 'purple' }
        ].map((card, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <div className="w-16 h-16 bg-brand-blue rounded-full"></div>
             </div>
             <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">{card.label}</h4>
             <p className="text-3xl font-black brand-blue mb-1">{card.value}</p>
             <p className={`text-[10px] font-bold uppercase ${card.color === 'green' ? 'text-green-500' : 'text-blue-500'}`}>{card.trend}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-8">
           <section className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
             <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between bg-white">
                <h3 className="font-bold brand-blue flex items-center">
                  <span className="mr-2">📝</span> 
                  Task Review Queue
                </h3>
                <span className="bg-red-50 text-red-600 text-[10px] font-black px-2 py-1 rounded uppercase tracking-tighter animate-pulse">Action Required</span>
             </div>
             <div className="p-8 space-y-4">
                {[
                  { user: 'Bolanle Motors', task: 'Market intelligence survey', state: 'Kano', time: '12m ago' },
                  { user: 'Tech Solutions Ltd', task: 'Legal document filing', state: 'Lagos', time: '45m ago' }
                ].map((item, i) => (
                  <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-gray-50/50 rounded-2xl border border-gray-100 hover:border-brand-blue/20 transition-all gap-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <p className="text-sm font-bold text-gray-900">{item.user}</p>
                        <span className="text-[10px] text-gray-400">• {item.time}</span>
                      </div>
                      <p className="text-xs text-gray-500">{item.task} in <span className="font-bold text-gray-700">{item.state}</span></p>
                    </div>
                    <div className="flex space-x-2">
                      <button className="px-4 py-2 border border-gray-200 text-gray-600 text-[11px] font-bold rounded-xl hover:bg-white">Decline</button>
                      <button className="px-4 py-2 bg-brand-blue text-white text-[11px] font-bold rounded-xl shadow-lg shadow-blue-900/10 hover:shadow-blue-900/20">Create Invoice</button>
                    </div>
                  </div>
                ))}
             </div>
           </section>

           <section className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
             <div className="px-8 py-6 border-b border-gray-50 bg-white">
                <h3 className="font-bold brand-blue flex items-center">
                  <span className="mr-2">💰</span>
                  Payment Confirmations
                </h3>
             </div>
             <div className="p-8 space-y-4">
                {[
                  { user: 'Amina Wealth', amount: '₦150,000', file: 'POP_AMINA_102.pdf', date: 'Oct 26' }
                ].map((item, i) => (
                  <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 border border-gray-100 rounded-2xl gap-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-xl">📸</div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{item.user}</p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase">{item.amount} • Uploaded {item.date}</p>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                       <button className="px-4 py-2 text-[11px] font-bold border border-gray-200 rounded-xl hover:bg-gray-50">View Receipt</button>
                       <button className="px-4 py-2 text-[11px] font-bold bg-[#4ade80] text-white rounded-xl shadow-lg shadow-green-900/10">Approve Funds</button>
                    </div>
                  </div>
                ))}
             </div>
           </section>
        </div>

        <div className="space-y-8">
          <div className="bg-[#2E3192] rounded-[2.5rem] p-8 text-white shadow-2xl shadow-blue-900/40">
             <div className="flex items-center justify-between mb-8">
               <h3 className="font-black text-sm tracking-widest uppercase opacity-80 flex items-center">
                 <span className="mr-2">🛡️</span> Security Matrix
               </h3>
               <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
             </div>
             <div className="space-y-6">
               {[
                 { user: 'Admin_Sarah', action: 'Created Invoice #882', time: '2m ago' },
                 { user: 'System_RLS', action: 'Denied Access to T-992 (Agent ID Mismatch)', time: '15m ago' },
                 { user: 'Super_Root', action: 'Modified Permission Set: Agent', time: '1h ago' },
                 { user: 'Storage_Auto', action: 'Generated Signed URL (T-881)', time: '2h ago' }
               ].map((log, i) => (
                 <div key={i} className="group cursor-default">
                   <p className="text-[11px] font-black uppercase tracking-wider group-hover:text-green-400 transition-colors">{log.user}</p>
                   <p className="text-[11px] text-white/50 mb-1 leading-tight">{log.action}</p>
                   <p className="text-[9px] font-black uppercase text-white/30">{log.time}</p>
                   {i !== 3 && <div className="mt-4 border-b border-white/5"></div>}
                 </div>
               ))}
             </div>
             <button className="mt-10 w-full py-4 bg-white/10 hover:bg-white/20 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/5">
               View Full Audit Vault
             </button>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
             <h4 className="font-bold brand-blue mb-4">Operations Map</h4>
             <div className="aspect-video bg-gray-100 rounded-2xl flex items-center justify-center text-xs text-gray-400 text-center p-4">
                Region Map Visualization (Enterprise API required for Live Tracking)
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
