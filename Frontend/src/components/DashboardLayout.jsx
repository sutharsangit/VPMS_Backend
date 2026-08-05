import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Activity, 
  FileText, 
  PlusCircle, 
  LogOut, 
  Clock, 
  LayoutDashboard,
  ShieldAlert,
  Menu,
  X,
  UserCheck,
  CheckSquare
} from 'lucide-react';

const DashboardLayout = ({ user, activeTab, setActiveTab, onLogout, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="badge badge-rejected" style={{ background: 'rgba(244, 63, 94, 0.2)', color: '#f43f5e' }}>Admin</span>;
      case 'receptionist':
        return <span className="badge badge-approved" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10b981' }}>Receptionist</span>;
      case 'employee':
        return <span className="badge badge-pending" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b' }}>Employee</span>;
      default:
        return null;
    }
  };

  const menuItems = {
    admin: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'employees', label: 'Manage Employees', icon: Users },
      { id: 'reports', label: 'Visitor Reports', icon: FileText },
      { id: 'history', label: 'Activity Logs', icon: Activity }
    ],
    receptionist: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'register', label: 'Register Visitor', icon: PlusCircle },
      { id: 'visitors', label: 'Active Visitors', icon: UserCheck }
    ],
    employee: [
      { id: 'dashboard', label: 'Approvals', icon: CheckSquare }
    ]
  };

  const currentMenu = menuItems[user.role] || [];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Mobile Toggle */}
      <button 
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: 'fixed',
          top: '15px',
          left: '15px',
          zIndex: 110,
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          color: 'var(--text-primary)',
          padding: '8px',
          borderRadius: '8px',
          cursor: 'pointer',
          display: 'none' // will show via responsive media query in CSS (we can define inline too)
        }}
        className="mobile-menu-btn"
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside 
        style={{
          width: '260px',
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border-light)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 100,
          transition: 'var(--transition)'
        }}
        className={`sidebar ${sidebarOpen ? 'open' : ''}`}
      >
        {/* Sidebar Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <ShieldAlert size={28} color="var(--color-primary)" />
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, background: 'linear-gradient(to right, #818cf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              SECUREPASS
            </h2>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              VMS Portal
            </span>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav style={{ flex: 1, padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {currentMenu.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: isActive ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.05))' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  textAlign: 'left',
                  borderLeft: isActive ? '3px solid var(--color-primary)' : '3px solid transparent',
                  transition: 'var(--transition)'
                }}
              >
                <Icon size={18} color={isActive ? 'var(--color-primary)' : 'var(--text-muted)'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Card at bottom */}
        <div style={{
          padding: '20px',
          borderTop: '1px solid var(--border-light)',
          background: 'rgba(0,0,0,0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '1rem',
              color: 'white'
            }}>
              {user.name.charAt(0)}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user.name}
              </h4>
              <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {getRoleBadge(user.role)}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', padding: '8px 16px', fontSize: '0.85rem' }}
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        {/* Top Header */}
        <header style={{
          height: '70px',
          borderBottom: '1px solid var(--border-light)',
          background: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 30px'
        }} className="app-header">
          {/* Welcome Text */}
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Dashboard
            </h1>
          </div>

          {/* Time & Quick Stats */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 12px',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '8px',
              border: '1px solid var(--border-light)',
              color: 'var(--text-secondary)',
              fontSize: '0.85rem'
            }}>
              <Clock size={14} color="var(--color-primary)" />
              <span>{time.toLocaleTimeString()}</span>
              <span style={{ color: 'var(--text-muted)' }}>|</span>
              <span>{time.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            </div>
          </div>
        </header>

        {/* Content Container */}
        <main style={{ flex: 1, padding: '30px' }} className="main-content">
          {children}
        </main>
      </div>

      {/* CSS adjustments for sidebar responsive toggle */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-menu-btn {
            display: block !important;
          }
          .sidebar {
            position: fixed !important;
            top: 0;
            left: 0;
            bottom: 0;
            transform: translateX(-100%);
            z-index: 1000 !important;
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .app-header {
            padding-left: 70px !important;
          }
          .main-content {
            padding: 20px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardLayout;
