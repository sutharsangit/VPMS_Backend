import React, { useState, useEffect } from 'react';
import { api } from './api';
import DashboardLayout from './components/DashboardLayout';
import AdminDashboard from './pages/AdminDashboard';
import ReceptionistDashboard from './pages/ReceptionistDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import { ShieldCheck, Mail, Lock, LogIn, AlertCircle } from 'lucide-react';

const App = () => {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  
  // Login form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Toast utility
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const profile = await api.getMe();
          setUser(profile);
          // Set default tabs based on role
          if (profile.role === 'employee') {
            setActiveTab('dashboard'); // approvals
          } else {
            setActiveTab('dashboard');
          }
        } catch (err) {
          localStorage.removeItem('token');
          showToast('Session expired. Please log in again.', 'warning');
        }
      }
      setLoading(false);
    };

    checkSession();
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please enter both email and password', 'warning');
      return;
    }

    try {
      setLoginLoading(true);
      const res = await api.login(email, password);
      localStorage.setItem('token', res.token);
      setUser(res.user);
      
      showToast(`Welcome back, ${res.user.name}!`, 'success');
      setActiveTab('dashboard');
    } catch (err) {
      showToast(err.message || 'Login failed. Please check your credentials.', 'danger');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setEmail('');
    setPassword('');
    showToast('Logged out successfully', 'success');
  };

  // Helper to click-fill login credentials (usability boost)
  const autofillCredentials = (emailVal, passVal) => {
    setEmail(emailVal);
    setPassword(passVal);
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        gap: '16px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid var(--border-light)',
          borderTopColor: 'var(--color-primary)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <p style={{ fontSize: '1rem', fontWeight: 500 }}>Establishing secure session...</p>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Not logged in: Show Login Screen
  if (!user) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'radial-gradient(circle at top right, #1e1b4b, var(--bg-primary) 70%)',
        padding: '20px'
      }}>
        <div style={{ width: '100%', maxWidth: '420px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Logo Brand Header */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              display: 'inline-flex',
              padding: '12px',
              background: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: '16px',
              marginBottom: '12px'
            }}>
              <ShieldCheck size={36} color="var(--color-primary)" />
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, background: 'linear-gradient(to right, #ffffff, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              SECUREPASS VMS
            </h1>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Visitor Pass Management Portal
            </p>
          </div>

          {/* Login Form Panel */}
          <div className="glass-panel" style={{ padding: '30px' }}>
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label>Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '15px' }} />
                  <input
                    type="email"
                    className="form-control"
                    style={{ paddingLeft: '40px' }}
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label>Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '15px' }} />
                  <input
                    type="password"
                    className="form-control"
                    style={{ paddingLeft: '40px' }}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                disabled={loginLoading}
              >
                <LogIn size={18} />
                <span>{loginLoading ? 'Authenticating...' : 'Sign In'}</span>
              </button>
            </form>
          </div>

          {/* Seed accounts helper list */}
          <div className="glass-panel" style={{ padding: '20px', fontSize: '0.825rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--color-warning)' }}>
              <AlertCircle size={16} />
              <strong>Quick Seeded Logins (Click to autofill)</strong>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div 
                onClick={() => autofillCredentials('admin@visitorpass.com', 'admin123')}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  transition: 'var(--transition)'
                }}
                className="autofill-row"
              >
                <span><strong>Admin:</strong> admin@visitorpass.com</span>
                <span style={{ color: 'var(--text-muted)' }}>pw: admin123</span>
              </div>

              <div 
                onClick={() => autofillCredentials('receptionist@visitorpass.com', 'recep123')}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  transition: 'var(--transition)'
                }}
                className="autofill-row"
              >
                <span><strong>Receptionist:</strong> receptionist@visitorpass.com</span>
                <span style={{ color: 'var(--text-muted)' }}>pw: recep123</span>
              </div>

              <div 
                onClick={() => autofillCredentials('employee@visitorpass.com', 'emp123')}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  transition: 'var(--transition)'
                }}
                className="autofill-row"
              >
                <span><strong>Employee Host:</strong> employee@visitorpass.com</span>
                <span style={{ color: 'var(--text-muted)' }}>pw: emp123</span>
              </div>
            </div>
          </div>
        </div>

        {/* CSS rule for autofill row hover */}
        <style>{`
          .autofill-row:hover {
            background: rgba(99, 102, 241, 0.08) !important;
            border-color: rgba(99, 102, 241, 0.3) !important;
          }
        `}</style>

        {/* Global Toast component */}
        {toast && (
          <div className="toast" style={{
            background: toast.type === 'success' ? 'var(--color-success)' : toast.type === 'danger' ? 'var(--color-danger)' : 'var(--color-warning)'
          }}>
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    );
  }

  // Logged in: Render Portal
  return (
    <DashboardLayout 
      user={user} 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      onLogout={handleLogout}
    >
      {user.role === 'admin' && (
        <AdminDashboard activeTab={activeTab} showToast={showToast} />
      )}
      
      {user.role === 'receptionist' && (
        <ReceptionistDashboard activeTab={activeTab} showToast={showToast} />
      )}

      {user.role === 'employee' && (
        <EmployeeDashboard showToast={showToast} />
      )}

      {/* Global Toast component */}
      {toast && (
        <div className="toast" style={{
          background: toast.type === 'success' ? 'var(--color-success)' : toast.type === 'danger' ? 'var(--color-danger)' : 'var(--color-warning)'
        }}>
          <span>{toast.message}</span>
        </div>
      )}
    </DashboardLayout>
  );
};

export default App;
