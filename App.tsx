
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import MarketingLayout from './marketing/MarketingLayout';
import Home from './marketing/pages/Home';
import Services from './marketing/pages/Services';
import HowItWorks from './marketing/pages/HowItWorks';
import About from './marketing/pages/About';
import Contact from './marketing/pages/Contact';

import PlatformLayout from './platform/PlatformLayout';
import Login from './platform/auth/Login';
import Register from './platform/auth/Register';
import ClientDashboard from './platform/dashboards/ClientDashboard';
import AdminDashboard from './platform/dashboards/AdminDashboard';
import ManagerDashboard from './platform/dashboards/ManagerDashboard';
import AgentDashboard from './platform/dashboards/AgentDashboard';
import { UserRole } from './types';

// Simple Auth Context simulation for the purpose of the demo
const App: React.FC = () => {
  const [user, setUser] = useState<{ id: string; role: UserRole } | null>(null);

  // Initial check
  useEffect(() => {
    const savedUser = localStorage.getItem('oneus_auth');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (role: UserRole) => {
    const newUser = { id: 'dummy-id', role };
    setUser(newUser);
    localStorage.setItem('oneus_auth', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('oneus_auth');
  };

  return (
    <HashRouter>
      <Routes>
        {/* Marketing Routes */}
        <Route path="/" element={<MarketingLayout />}>
          <Route index element={<Home />} />
          <Route path="services" element={<Services />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
        </Route>

        {/* Auth Routes */}
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="/register" element={<Register />} />

        {/* Platform Routes */}
        <Route 
          path="/app" 
          element={user ? <PlatformLayout user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
        >
          <Route index element={
            user?.role === UserRole.CLIENT ? <ClientDashboard /> :
            user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN ? <AdminDashboard /> :
            user?.role === UserRole.MANAGER ? <ManagerDashboard /> :
            <AgentDashboard />
          } />
          {/* Module specific routes would go here */}
        </Route>
      </Routes>
    </HashRouter>
  );
};

export default App;
