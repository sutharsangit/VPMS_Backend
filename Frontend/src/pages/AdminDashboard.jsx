import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  Users, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  UserPlus, 
  Trash2, 
  Edit3, 
  Activity, 
  FileText, 
  Filter, 
  TrendingUp, 
  Briefcase 
} from 'lucide-react';

const AdminDashboard = ({ activeTab, showToast }) => {
  // States
  const [users, setUsers] = useState([]);
  const [metrics, setMetrics] = useState({ pendingRequests: 0, todayVisitors: 0, currentlyInside: 0, scheduledVisitors: 0, totalEmployees: 0 });
  const [activities, setActivities] = useState([]);
  const [reportsData, setReportsData] = useState({ summary: {}, deptStats: {}, visitors: [] });
  const [loading, setLoading] = useState(false);

  // User form states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userFormData, setUserFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    contact: '',
    department: ''
  });

  // Report filters
  const [reportFilter, setReportFilter] = useState('Today'); // Today, ThisWeek, Custom
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  // Load all admin data
  const loadData = async () => {
    try {
      setLoading(true);
      
      if (activeTab === 'dashboard') {
        const stats = await api.getDashboardMetrics();
        setMetrics(stats);
      } else if (activeTab === 'employees') {
        const userList = await api.getUsers();
        setUsers(userList);
      } else if (activeTab === 'reports') {
        await loadReports();
      } else if (activeTab === 'history') {
        const actLogs = await api.getActivityHistory();
        setActivities(actLogs);
      }
    } catch (err) {
      showToast(err.message || 'Error loading administrator data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async () => {
    try {
      const data = await api.getStatistics(
        reportFilter, 
        reportFilter === 'Custom' ? dateRange.startDate : '', 
        reportFilter === 'Custom' ? dateRange.endDate : ''
      );
      setReportsData(data);
    } catch (err) {
      showToast(err.message || 'Error loading report metrics', 'danger');
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  // Handle report filter reload
  useEffect(() => {
    if (activeTab === 'reports') {
      if (reportFilter !== 'Custom' || (dateRange.startDate && dateRange.endDate)) {
        loadReports();
      }
    }
  }, [reportFilter, dateRange]);

  // CRUD User submit
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUserId) {
        // Update user
        const updateData = { ...userFormData };
        if (!updateData.password) delete updateData.password; // don't update password if empty
        const res = await api.updateUser(editingUserId, updateData);
        showToast(res.message || 'User updated successfully!', 'success');
      } else {
        // Create user
        if (!userFormData.password) {
          showToast('Password is required for new accounts', 'warning');
          return;
        }
        const res = await api.createUser(userFormData);
        showToast(res.message || 'User account created!', 'success');
      }
      setUserModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Delete User account
  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user account?')) return;
    try {
      const res = await api.deleteUser(id);
      showToast(res.message || 'Account deleted successfully', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Open create modal
  const openCreateModal = () => {
    setEditingUserId(null);
    setUserFormData({ name: '', email: '', password: '', role: 'employee', contact: '', department: '' });
    setUserModalOpen(true);
  };

  // Open edit modal
  const openEditModal = (user) => {
    setEditingUserId(user._id);
    setUserFormData({
      name: user.name,
      email: user.email,
      password: '', // blank by default when editing
      role: user.role,
      contact: user.contact || '',
      department: user.department || ''
    });
    setUserModalOpen(true);
  };

  return (
    <div>
      {/* 1. OVERVIEW DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div>
          <div className="dashboard-grid">
            <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-primary)' }}>
              <h3>Total Staff Employees</h3>
              <div className="value">{metrics.totalEmployees}</div>
              <Users className="icon-wrapper" />
            </div>
            <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-info)' }}>
              <h3>Today's Visitors</h3>
              <div className="value">{metrics.todayVisitors}</div>
              <Calendar className="icon-wrapper" />
            </div>
            <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-success)' }}>
              <h3>Currently Inside</h3>
              <div className="value">{metrics.currentlyInside}</div>
              <ShieldCheck className="icon-wrapper" />
            </div>
            <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-warning)' }}>
              <h3>Scheduled Visitors</h3>
              <div className="value">{metrics.scheduledVisitors}</div>
              <Clock className="icon-wrapper" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', marginTop: '24px' }} className="responsive-split">
            {/* Quick guide / welcome panel */}
            <div className="glass-panel" style={{ padding: '30px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>VMS Administration Panel</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '14px' }}>
                Welcome to the Visitor Pass Management System administrative center. As an administrator, you have full control over system users, receptionist logins, hosts/employees directories, and reports audits.
              </p>
              <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                <div style={{ background: 'rgba(99, 102, 241, 0.05)', border: '1px solid var(--border-light)', padding: '15px', borderRadius: '8px', flex: 1, minWidth: '200px' }}>
                  <h4 style={{ color: 'var(--color-primary)', fontWeight: 600, marginBottom: '6px' }}>Accounts Audit</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Add, delete or customize security roles and details for staff and reception desks.</p>
                </div>
                <div style={{ background: 'rgba(168, 85, 247, 0.05)', border: '1px solid var(--border-light)', padding: '15px', borderRadius: '8px', flex: 1, minWidth: '200px' }}>
                  <h4 style={{ color: 'var(--color-secondary)', fontWeight: 600, marginBottom: '6px' }}>Reports Filter</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Review metrics based on visitor frequencies, host loads, and busy days.</p>
                </div>
              </div>
            </div>

            {/* Quick Metrics display */}
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>System Health</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Service Port</span>
                <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>5000 (Active)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Database Connect</span>
                <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>MongoDB Mapped</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Pending Requests</span>
                <span style={{ fontWeight: 600, color: metrics.pendingRequests > 0 ? 'var(--color-warning)' : 'var(--text-secondary)' }}>{metrics.pendingRequests} Awaiting</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. USER/EMPLOYEE ACCOUNTS CRUD */}
      {activeTab === 'employees' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>System User Accounts</h2>
            <button className="btn btn-primary" onClick={openCreateModal}>
              <UserPlus size={16} /> Create User Account
            </button>
          </div>

          <div className="glass-panel table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>User Profile</th>
                  <th>Role</th>
                  <th>Department / Desk</th>
                  <th>Contact Info</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(userItem => (
                  <tr key={userItem._id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{userItem.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{userItem.email}</div>
                    </td>
                    <td>
                      <span className={`badge badge-${userItem.role === 'admin' ? 'rejected' : userItem.role === 'receptionist' ? 'approved' : 'pending'}`}>
                        {userItem.role}
                      </span>
                    </td>
                    <td>{userItem.department || '-'}</td>
                    <td>{userItem.contact || '-'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => openEditModal(userItem)}
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => handleDeleteUser(userItem._id)}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. VISITOR REPORTS PAGE */}
      {activeTab === 'reports' && (
        <div>
          {/* Filters controls */}
          <div className="glass-panel search-bar-container" style={{ alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={18} color="var(--color-primary)" />
              <strong style={{ fontSize: '0.95rem' }}>Report Filter:</strong>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {['Today', 'ThisWeek', 'Custom'].map(option => (
                <button
                  key={option}
                  className={`btn ${reportFilter === option ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                  onClick={() => setReportFilter(option)}
                >
                  {option === 'ThisWeek' ? 'This Week' : option}
                </button>
              ))}
            </div>

            {reportFilter === 'Custom' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: '150px', padding: '8px 12px' }}
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                />
                <span style={{ color: 'var(--text-secondary)' }}>to</span>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: '150px', padding: '8px 12px' }}
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                />
              </div>
            )}
          </div>

          {/* Stats and horizontal visual charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '24px', marginBottom: '24px' }} className="responsive-split">
            {/* Status counts card */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={18} color="var(--color-primary)" />
                Status Breakdown ({reportsData.summary?.total || 0})
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {Object.keys(reportsData.summary || {}).map(statusKey => {
                  if (statusKey === 'total') return null;
                  const count = reportsData.summary[statusKey] || 0;
                  const totalCount = reportsData.summary.total || 1;
                  const percentage = Math.round((count / totalCount) * 100);
                  
                  // map status colors
                  const colorsMap = {
                    pending: 'var(--color-warning)',
                    approved: 'var(--color-success)',
                    rejected: 'var(--color-danger)',
                    checkedIn: 'var(--color-info)',
                    checkedOut: 'var(--text-secondary)',
                    cancelled: 'var(--text-muted)'
                  };

                  return (
                    <div key={statusKey}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                        <span style={{ textTransform: 'capitalize', color: 'var(--text-primary)', fontWeight: 500 }}>{statusKey}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{count} ({percentage}%)</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{ 
                          width: `${percentage}%`, 
                          height: '100%', 
                          background: colorsMap[statusKey] || 'var(--color-primary)', 
                          borderRadius: '10px',
                          transition: 'width 1s ease-in-out'
                        }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Department stats card */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={18} color="var(--color-secondary)" />
                Visits by Host Department
              </h3>

              {Object.keys(reportsData.deptStats || {}).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No department records in this range.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {Object.keys(reportsData.deptStats).map(deptName => {
                    const count = reportsData.deptStats[deptName] || 0;
                    const maxVal = Math.max(...Object.values(reportsData.deptStats));
                    const percentage = Math.round((count / maxVal) * 100);

                    return (
                      <div key={deptName}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{deptName}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{count} visits</span>
                        </div>
                        <div style={{ width: '100%', height: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ 
                            width: `${percentage}%`, 
                            height: '100%', 
                            background: 'linear-gradient(to right, var(--color-primary), var(--color-secondary))', 
                            borderRadius: '4px',
                            transition: 'width 1s ease-in-out'
                          }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Visitor list table */}
          <div className="glass-panel table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Host Employee</th>
                  <th>Date Scheduled</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {reportsData.visitors?.map(visitor => (
                  <tr key={visitor._id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{visitor.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{visitor.phone} | {visitor.email}</div>
                    </td>
                    <td>
                      {visitor.employeeToVisit ? (
                        <div>
                          <div>{visitor.employeeToVisit.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{visitor.employeeToVisit.department}</div>
                        </div>
                      ) : '-'}
                    </td>
                    <td>{new Date(visitor.date).toLocaleDateString()} at {visitor.expectedArrivalTime}</td>
                    <td>
                      <span className={`badge badge-${visitor.status.toLowerCase()}`}>
                        {visitor.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. SYSTEM AUDIT ACTIVITY LOGS */}
      {activeTab === 'history' && (
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px' }}>System Audit Trail</h2>
          <div className="glass-panel" style={{ padding: '20px', maxHeight: '70vh', overflowY: 'auto' }}>
            {activities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No system audit logs found.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {activities.map((act) => {
                  const colorsMap = {
                    Created: 'var(--color-primary)',
                    Approved: 'var(--color-success)',
                    Rejected: 'var(--color-danger)',
                    CheckedIn: 'var(--color-info)',
                    CheckedOut: 'var(--text-secondary)',
                    Cancelled: 'var(--text-muted)'
                  };

                  return (
                    <div 
                      key={act._id} 
                      style={{
                        padding: '16px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-light)',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          background: colorsMap[act.action] || 'var(--color-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          textTransform: 'uppercase'
                        }}>
                          {act.action.substring(0, 2)}
                        </div>
                        <div>
                          <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                            Visitor <span style={{ color: 'var(--color-primary)' }}>{act.visitorId?.name || '(Deleted Visitor)'}</span> updated to state <span style={{ color: colorsMap[act.action] }}>{act.action}</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Performed by: {act.performedBy?.name || 'System'} ({act.performedBy?.role || 'Service'})
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={12} />
                        <span>{new Date(act.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CRUD User account modal */}
      {userModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ width: '90%', maxWidth: '480px' }}>
            <h3 style={{ marginBottom: '20px', color: 'var(--text-primary)' }}>
              {editingUserId ? 'Edit User Account' : 'Create User Account'}
            </h3>
            
            <form onSubmit={handleUserSubmit}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. Alice Cooper"
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  required
                  placeholder="name@company.com"
                  value={userFormData.email}
                  onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Password {editingUserId && '(Leave blank to keep unchanged)'}</label>
                <input
                  type="password"
                  className="form-control"
                  required={!editingUserId}
                  placeholder="••••••••"
                  value={userFormData.password}
                  onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>User Role</label>
                <select
                  className="form-control"
                  value={userFormData.role}
                  onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                >
                  <option value="admin">Administrator</option>
                  <option value="receptionist">Receptionist Desk</option>
                  <option value="employee">Employee Host</option>
                </select>
              </div>

              <div className="form-group">
                <label>Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="+91 XXXXX XXXXX"
                  value={userFormData.contact}
                  onChange={(e) => setUserFormData({ ...userFormData, contact: e.target.value })}
                />
              </div>

              {userFormData.role === 'employee' && (
                <div className="form-group">
                  <label>Department</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Engineering, Sales, HR"
                    value={userFormData.department}
                    onChange={(e) => setUserFormData({ ...userFormData, department: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '25px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setUserModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <style>{`
        @media (max-width: 768px) {
          .responsive-split {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;
