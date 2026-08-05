import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Activity, 
  FileText, 
  PlusCircle, 
  LogOut, 
  Clock, 
  LayoutDashboard,
  ShieldCheck,
  Menu,
  X,
  UserCheck,
  CheckSquare
} from 'lucide-react';

const DashboardLayout = ({ user, activeTab, setActiveTab, onLogout, children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="badge badge-rejected" style={{ fontSize: '0.65rem', padding: '1px 6px' }}>Admin</span>;
      case 'receptionist':
        return <span className="badge badge-approved" style={{ fontSize: '0.65rem', padding: '1px 6px' }}>Recep</span>;
      case 'employee':
        return <span className="badge badge-pending" style={{ fontSize: '0.65rem', padding: '1px 6px' }}>Host</span>;
      default:
        return null;
    }
  };

  const menuItems = {
    admin: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'employees', label: 'Employees', icon: Users },
      { id: 'reports', label: 'Reports', icon: FileText },
      { id: 'history', label: 'Audit Trail', icon: Activity }
    ],
    receptionist: [
      { id: 'dashboard', label: 'Stats', icon: LayoutDashboard },
      { id: 'register', label: 'Register Visitor', icon: PlusCircle },
      { id: 'visitors', label: 'Active Grids', icon: UserCheck }
    ],
    employee: [
      { id: 'dashboard', label: 'Approvals Queue', icon: CheckSquare }
    ]
  };

  const currentMenu = menuItems[user.role] || [];

  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', paddingBottom: '40px' }}>
      {/* Sticky Floating Navbar */}
      <nav className="navbar-floating">
        {/* Left: Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShieldCheck size={26} color="var(--color-primary)" />
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, background: 'linear-gradient(to right, #fef08a, var(--color-primary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '0.05em' }}>
              SECUREPASS
            </h2>
          </div>
        </div>

        {/* Middle: Centered Navigation (Desktop) */}
        <div className="nav-menu-desktop" style={{ display: 'flex', gap: '8px' }}>
          {currentMenu.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  background: isActive ? 'rgba(217, 160, 91, 0.08)' : 'transparent',
                  color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  borderBottom: isActive ? '2px solid var(--color-primary)' : '2px solid transparent',
                  borderBottomLeftRadius: isActive ? '0' : '10px',
                  borderBottomRightRadius: isActive ? '0' : '10px',
                  transition: 'var(--transition)'
                }}
              >
                <Icon size={16} color={isActive ? 'var(--color-primary)' : 'var(--text-muted)'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Time, User Profile & Log Out */}
        <div className="nav-profile-desktop" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          {/* Time widget */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            borderRight: '1px solid var(--border-light)',
            paddingRight: '15px'
          }}>
            <Clock size={12} color="var(--color-primary)" />
            <span>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          {/* User Info card */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.85rem',
              color: '#fff'
            }}>
              {user.name.charAt(0)}
            </div>
            <div style={{ lineHeight: '1.2' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name.split(' ')[0]}</div>
              {getRoleBadge(user.role)}
            </div>
          </div>

          {/* Log Out */}
          <button 
            onClick={onLogout}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              padding: '6px',
              borderRadius: '6px',
              transition: 'var(--transition)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
            title="Sign Out"
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Mobile Toggle Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="nav-toggle-mobile"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            display: 'none'
          }}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div style={{
          position: 'fixed',
          top: '75px',
          left: '15px',
          right: '15px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-glow)',
          borderRadius: '16px',
          padding: '16px',
          zIndex: 999,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          boxShadow: 'var(--shadow-lg)',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          {currentMenu.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: isActive ? 'rgba(217, 160, 91, 0.08)' : 'transparent',
                  color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
          
          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '12px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Signed in as <strong>{user.name}</strong></span>
            <button onClick={onLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
              <LogOut size={12} /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content Render Pane */}
      <main className="main-content-centered">
        {children}
      </main>

      {/* Responsive layout adjusters */}
      <style>{`
        @media (max-width: 768px) {
          .nav-menu-desktop,
          .nav-profile-desktop {
            display: none !important;
          }
          .nav-toggle-mobile {
            display: block !important;
          }
          .navbar-floating {
            top: 10px !important;
            margin: 0 10px !important;
            padding: 10px 16px !important;
          }
          .main-content-centered {
            margin-top: 80px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardLayout;
