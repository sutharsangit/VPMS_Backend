import React, { useState, useEffect } from 'react';
import { api } from './api';
import DashboardLayout from './components/DashboardLayout';
import AdminDashboard from './pages/AdminDashboard';
import ReceptionistDashboard from './pages/ReceptionistDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import { ShieldCheck, Mail, Lock, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';

const App = () => {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  
  // Auth view mode: 'login' | 'register' | 'kiosk'
  const [authMode, setAuthMode] = useState('login'); 

  // Login form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // User Signup form states
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    contact: '',
    department: ''
  });
  const [signupLoading, setSignupLoading] = useState(false);

  // Visitor self-registration kiosk form states
  const [kioskForm, setKioskForm] = useState({
    name: '',
    email: '',
    phone: '',
    employeeToVisit: '',
    date: new Date().toISOString().split('T')[0],
    expectedArrivalTime: '',
    purpose: ''
  });
  const [publicHosts, setPublicHosts] = useState([]);
  const [kioskLoading, setKioskLoading] = useState(false);
  const [kioskSuccess, setKioskSuccess] = useState(false);
  const [kioskVisitorInfo, setKioskVisitorInfo] = useState(null);

  // Toast utility
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Load public host employees for kiosk
  const loadKioskHosts = async () => {
    try {
      const hosts = await api.getPublicHosts();
      setPublicHosts(hosts);
    } catch (err) {
      showToast('Error loading hosts list for kiosk', 'danger');
    }
  };

  useEffect(() => {
    if (authMode === 'kiosk') {
      loadKioskHosts();
    }
  }, [authMode]);

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const profile = await api.getMe();
          setUser(profile);
          setActiveTab('dashboard');
        } catch (err) {
          localStorage.removeItem('token');
          showToast('Session expired. Please log in again.', 'warning');
        }
      }
      setLoading(false);
    };

    checkSession();
  }, []);

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    if (!signupForm.name || !signupForm.email || !signupForm.password || !signupForm.role) {
      showToast('Please enter all required fields', 'warning');
      return;
    }
    try {
      setSignupLoading(true);
      const res = await api.register(signupForm);
      localStorage.setItem('token', res.token);
      setUser(res.user);
      showToast('Account registered successfully! Welcome.', 'success');
      setActiveTab('dashboard');
    } catch (err) {
      showToast(err.message || 'Registration failed.', 'danger');
    } finally {
      setSignupLoading(false);
    }
  };

  const handleKioskSubmit = async (e) => {
    e.preventDefault();
    
    // Client-side validations
    const checkDate = new Date(kioskForm.date);
    checkDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkDate < today) {
      showToast('Validation Error: Visit date cannot be earlier than today.', 'danger');
      return;
    }

    if (checkDate.getTime() === today.getTime() && kioskForm.expectedArrivalTime) {
      const [expectedHour, expectedMinute] = kioskForm.expectedArrivalTime.split(':').map(Number);
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      if (expectedHour < currentHour || (expectedHour === currentHour && expectedMinute < currentMinute)) {
        showToast('Validation Error: Expected arrival time cannot be in the past for today.', 'danger');
        return;
      }
    }

    try {
      setKioskLoading(true);
      const res = await api.kioskRegisterVisitor(kioskForm);
      setKioskVisitorInfo(res.visitor);
      setKioskSuccess(true);
      showToast('Self-registration submitted successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Self-registration failed.', 'danger');
    } finally {
      setKioskLoading(false);
    }
  };

  const resetKiosk = () => {
    setKioskForm({
      name: '',
      email: '',
      phone: '',
      employeeToVisit: '',
      date: new Date().toISOString().split('T')[0],
      expectedArrivalTime: '',
      purpose: ''
    });
    setKioskSuccess(false);
    setKioskVisitorInfo(null);
    setAuthMode('login');
  };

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

  // Not logged in: Show Login, Sign Up, or Visitor Kiosk Screen
  if (!user) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'radial-gradient(circle at top right, #24190c, var(--bg-primary) 80%)',
        padding: '20px'
      }}>
        {/* LOGIN OR REGISTER SLIDING MODE */}
        {authMode !== 'kiosk' ? (
          <div className="split-auth-container">
            {/* LEFT PANE: BRANDING & NOTES & EVALUATION LOGINS */}
            <div className="split-auth-left glass-panel">
              <div style={{
                display: 'inline-flex',
                padding: '12px',
                background: 'rgba(217, 160, 91, 0.08)',
                border: '1px solid rgba(217, 160, 91, 0.2)',
                borderRadius: '16px',
                marginBottom: '16px',
                alignSelf: 'flex-start'
              }}>
                <ShieldCheck size={36} color="var(--color-primary)" />
              </div>
              
              <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.02em', marginBottom: '8px' }}>
                SECUREPASS <span style={{ color: 'var(--color-primary)' }}>VMS</span>
              </h1>
              
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
                SecurePass is a premium, enterprise Visitor Pass Management System designed to ensure workplace safety. 
                Register visitors, track real-time host approvals, monitor check-in state histories, and view dashboard analytics.
              </p>

              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '20px' }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertCircle size={14} /> Evaluation Assistant
                </h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: '1.4' }}>
                  Select a profile card below to automatically fill credentials and log into its customized dashboard:
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div 
                    onClick={() => autofillCredentials('admin@visitorpass.com', 'admin123')}
                    style={{
                      padding: '10px 14px',
                      background: 'rgba(255,255,255,0.01)',
                      border: '1px solid var(--border-light)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.8rem',
                      transition: 'var(--transition)'
                    }}
                    className="autofill-row"
                  >
                    <span><strong>Admin Desk:</strong> admin@visitorpass.com</span>
                    <span style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>pw: admin123</span>
                  </div>

                  <div 
                    onClick={() => autofillCredentials('receptionist@visitorpass.com', 'recep123')}
                    style={{
                      padding: '10px 14px',
                      background: 'rgba(255,255,255,0.01)',
                      border: '1px solid var(--border-light)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.8rem',
                      transition: 'var(--transition)'
                    }}
                    className="autofill-row"
                  >
                    <span><strong>Receptionist:</strong> receptionist@visitorpass.com</span>
                    <span style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>pw: recep123</span>
                  </div>

                  <div 
                    onClick={() => autofillCredentials('employee@visitorpass.com', 'emp123')}
                    style={{
                      padding: '10px 14px',
                      background: 'rgba(255,255,255,0.01)',
                      border: '1px solid var(--border-light)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.8rem',
                      transition: 'var(--transition)'
                    }}
                    className="autofill-row"
                  >
                    <span><strong>Host Employee:</strong> employee@visitorpass.com</span>
                    <span style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>pw: emp123</span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT PANE: SLIDING FORM CARD */}
            <div className="split-auth-right">
              <div className="glass-panel auth-card-overflow">
                {/* Pill Slider Toggle at top */}
                <div style={{ padding: '24px 30px 0 30px' }}>
                  <div className="auth-toggle-container">
                    <div className={`auth-toggle-slider ${authMode === 'register' ? 'register-active' : ''}`}></div>
                    <button 
                      type="button" 
                      className={`auth-toggle-btn ${authMode === 'login' ? 'active' : ''}`}
                      onClick={() => setAuthMode('login')}
                    >
                      Sign In
                    </button>
                    <button 
                      type="button" 
                      className={`auth-toggle-btn ${authMode === 'register' ? 'active' : ''}`}
                      onClick={() => setAuthMode('register')}
                    >
                      New Register
                    </button>
                  </div>
                </div>

                {/* Slider Wrapper */}
                <div className="auth-forms-slider-wrapper" style={{ transform: authMode === 'register' ? 'translateX(-50%)' : 'translateX(0%)' }}>
                  {/* PANE 1: SIGN IN */}
                  <div className="auth-form-pane">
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
                            type={showPassword ? 'text' : 'password'}
                            className="form-control"
                            style={{ paddingLeft: '40px', paddingRight: '45px' }}
                            required
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            style={{
                              position: 'absolute',
                              right: '12px',
                              top: '12px',
                              background: 'none',
                              border: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              padding: '4px'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-primary)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', justifyContent: 'center', marginBottom: '15px' }}
                        disabled={loginLoading}
                      >
                        <LogIn size={18} />
                        <span>{loginLoading ? 'Authenticating...' : 'Sign In'}</span>
                      </button>
                    </form>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'center', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>— or —</span>
                      <button 
                        onClick={() => {
                          setKioskSuccess(false);
                          setAuthMode('kiosk');
                        }}
                        className="btn btn-secondary"
                        style={{ justifyContent: 'center', padding: '8px 16px', fontSize: '0.85rem' }}
                      >
                        Visitor Self-Registration Kiosk
                      </button>
                    </div>
                  </div>

                  {/* PANE 2: SIGN UP */}
                  <div className="auth-form-pane">
                    <form onSubmit={handleSignupSubmit}>
                      <div className="form-group">
                        <label>Full Name</label>
                        <input
                          type="text"
                          className="form-control"
                          required
                          placeholder="e.g. Michael Scott"
                          value={signupForm.name}
                          onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label>Email Address</label>
                        <input
                          type="email"
                          className="form-control"
                          required
                          placeholder="name@company.com"
                          value={signupForm.email}
                          onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label>Password</label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type={showSignupPassword ? 'text' : 'password'}
                            className="form-control"
                            style={{ paddingRight: '45px' }}
                            required
                            placeholder="Min 6 characters"
                            value={signupForm.password}
                            onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignupPassword(!showSignupPassword)}
                            style={{
                              position: 'absolute',
                              right: '12px',
                              top: '12px',
                              background: 'none',
                              border: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              padding: '4px'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-primary)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                          >
                            {showSignupPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      <div className="form-group">
                        <label>User Role</label>
                        <select
                          className="form-control"
                          value={signupForm.role}
                          onChange={(e) => setSignupForm({ ...signupForm, role: e.target.value })}
                        >
                          <option value="employee">Employee Host</option>
                          <option value="receptionist">Receptionist Desk</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Contact Phone</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="+91 XXXXX XXXXX"
                          value={signupForm.contact}
                          onChange={(e) => setSignupForm({ ...signupForm, contact: e.target.value })}
                        />
                      </div>

                      {signupForm.role === 'employee' && (
                        <div className="form-group">
                          <label>Department</label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. Sales, Accounting, Engineering"
                            value={signupForm.department}
                            onChange={(e) => setSignupForm({ ...signupForm, department: e.target.value })}
                          />
                        </div>
                      )}

                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}
                        disabled={signupLoading}
                      >
                        {signupLoading ? 'Creating Account...' : 'Register & Log In'}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ width: '100%', maxWidth: '580px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                Self-Service Check-In Kiosk
              </h1>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Quick self-registration for site visitors.
              </p>
            </div>

            {kioskSuccess && kioskVisitorInfo ? (
              <div className="glass-panel" style={{ padding: '30px', textAlign: 'center' }}>
                <div style={{
                  display: 'inline-flex',
                  padding: '16px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  borderRadius: '50%',
                  color: 'var(--color-success)',
                  marginBottom: '16px'
                }}>
                  <ShieldCheck size={48} />
                </div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                  Registration Submitted!
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.4' }}>
                  Thank you, **{kioskVisitorInfo.name}**. Your visit request is pending approval by your host. 
                  Please take a screenshot of your pass badge details below:
                </p>

                {/* Simulated Pass Preview */}
                <div className="pass-card" style={{ marginBottom: '24px', textAlign: 'left' }}>
                  <div className="pass-header">
                    <span className="pass-title">VISITOR PASS</span>
                    <span style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}>PENDING</span>
                  </div>
                  <div className="pass-body">
                    <div className="pass-row">
                      <div>
                        <span className="pass-label">Visitor</span>
                        <div className="pass-value" style={{ fontSize: '1rem', fontWeight: 700 }}>{kioskVisitorInfo.name}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="pass-label">Pass ID</span>
                        <div className="pass-value" style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{kioskVisitorInfo._id?.substring(16).toUpperCase()}</div>
                      </div>
                    </div>
                    <div className="pass-row" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px' }}>
                      <div>
                        <span className="pass-label">Host Date</span>
                        <div className="pass-value">{new Date(kioskVisitorInfo.date).toLocaleDateString()}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="pass-label">Time</span>
                        <div className="pass-value">{kioskVisitorInfo.expectedArrivalTime}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <button onClick={resetKiosk} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  Finish & Return to Portal
                </button>
              </div>
            ) : (
              <div className="glass-panel" style={{ padding: '30px' }}>
                <form onSubmit={handleKioskSubmit}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label>Your Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        placeholder="Enter your name"
                        value={kioskForm.name}
                        onChange={(e) => setKioskForm({ ...kioskForm, name: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Email Address</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        placeholder="yourname@email.com"
                        value={kioskForm.email}
                        onChange={(e) => setKioskForm({ ...kioskForm, email: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        className="form-control"
                        required
                        placeholder="Contact number"
                        value={kioskForm.phone}
                        onChange={(e) => setKioskForm({ ...kioskForm, phone: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label>Host Employee to Visit</label>
                      <select
                        className="form-control"
                        required
                        value={kioskForm.employeeToVisit}
                        onChange={(e) => setKioskForm({ ...kioskForm, employeeToVisit: e.target.value })}
                      >
                        <option value="">-- Choose Host --</option>
                        {publicHosts.map(host => (
                          <option key={host._id} value={host._id}>
                            {host.name} ({host.department || 'Staff'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Date of Visit</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={kioskForm.date}
                        onChange={(e) => setKioskForm({ ...kioskForm, date: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Expected Arrival Time</label>
                      <input
                        type="time"
                        className="form-control"
                        required
                        value={kioskForm.expectedArrivalTime}
                        onChange={(e) => setKioskForm({ ...kioskForm, expectedArrivalTime: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label>Purpose of Visit</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        placeholder="e.g., Client meeting, delivery, interview"
                        value={kioskForm.purpose}
                        onChange={(e) => setKioskForm({ ...kioskForm, purpose: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      style={{ flex: 1, justifyContent: 'center' }} 
                      onClick={() => setAuthMode('login')}
                    >
                      Back to Login
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary" 
                      style={{ flex: 1, justifyContent: 'center' }}
                      disabled={kioskLoading}
                    >
                      {kioskLoading ? 'Submitting...' : 'Register Visit'}
                    </button>
                  </div>
                </form>
              </div>
            )}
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
