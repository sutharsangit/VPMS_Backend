import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { 
  UserPlus, 
  Search, 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  Mail, 
  FileText, 
  CheckCircle, 
  LogOut, 
  Printer, 
  XCircle,
  QrCode,
  ShieldCheck,
  Eye
} from 'lucide-react';

const ReceptionistDashboard = ({ activeTab, showToast }) => {
  // Common states
  const [employees, setEmployees] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(false);

  // Registration Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    employeeToVisit: '',
    date: new Date().toISOString().split('T')[0],
    expectedArrivalTime: '',
    purpose: ''
  });

  // Search & Filter state
  const [searchFilters, setSearchFilters] = useState({
    visitorName: '',
    employeeName: '',
    date: '',
    status: ''
  });

  // Pass Card state
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState(null);

  // Fetch initial data
  const loadInitialData = async () => {
    try {
      setLoading(true);
      const empList = await api.getEmployees();
      setEmployees(empList);
      
      // Load visitor list
      await refreshVisitorList();
    } catch (err) {
      showToast(err.message || 'Error loading dashboard data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const refreshVisitorList = async (filters = {}) => {
    try {
      const list = await api.getVisitors(filters);
      setVisitors(list);
    } catch (err) {
      showToast(err.message || 'Error fetching visitor records', 'danger');
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Update lists when filters change
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    const newFilters = { ...searchFilters, [name]: value };
    setSearchFilters(newFilters);
    refreshVisitorList(newFilters);
  };

  const resetFilters = () => {
    const cleared = { visitorName: '', employeeName: '', date: '', status: '' };
    setSearchFilters(cleared);
    refreshVisitorList(cleared);
  };

  // Form handle changes
  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Submit registration form (with client-side rules validation matching backend)
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();

    // Client-side Rule 3: Date check
    const checkDate = new Date(formData.date);
    checkDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkDate < today) {
      showToast('Validation Error: Visit date cannot be earlier than today.', 'danger');
      return;
    }

    // Client-side Rule 4: Time check for today
    if (checkDate.getTime() === today.getTime() && formData.expectedArrivalTime) {
      const [expectedHour, expectedMinute] = formData.expectedArrivalTime.split(':').map(Number);
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      if (expectedHour < currentHour || (expectedHour === currentHour && expectedMinute < currentMinute)) {
        showToast('Validation Error: Expected arrival time cannot be in the past for today.', 'danger');
        return;
      }
    }

    try {
      setLoading(true);
      const response = await api.registerVisitor(formData);
      showToast(response.message || 'Visitor registration requested successfully.', 'success');
      
      // Reset form
      setFormData({
        name: '',
        email: '',
        phone: '',
        employeeToVisit: '',
        date: new Date().toISOString().split('T')[0],
        expectedArrivalTime: '',
        purpose: ''
      });

      refreshVisitorList();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Check In visitor
  const handleCheckIn = async (id) => {
    try {
      const response = await api.checkInVisitor(id);
      showToast(response.message || 'Visitor Checked In successfully!', 'success');
      refreshVisitorList(searchFilters);
      
      // Auto open pass card after check-in
      openPassCard(response.visitor);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Check Out visitor
  const handleCheckOut = async (id) => {
    try {
      const response = await api.checkOutVisitor(id);
      showToast(response.message || 'Visitor Checked Out successfully!', 'success');
      refreshVisitorList(searchFilters);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Cancel registration request
  const handleCancelVisit = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this visit?')) return;
    try {
      const response = await api.cancelVisitor(id);
      showToast(response.message || 'Visit request cancelled.', 'success');
      refreshVisitorList(searchFilters);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const openPassCard = (visitor) => {
    // We need to make sure employeeToVisit is populated for display
    const populated = visitors.find(v => v._id === visitor._id) || visitor;
    setSelectedVisitor(populated);
    setPassModalOpen(true);
  };

  const handlePrintPass = () => {
    window.print();
  };

  return (
    <div>
      {activeTab === 'register' && (
        <div className="glass-panel" style={{ maxWidth: '600px', margin: '0 auto', padding: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <UserPlus size={24} color="var(--color-primary)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Register New Visitor</h2>
          </div>

          <form onSubmit={handleRegisterSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Visitor Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '15px' }} />
                  <input
                    type="text"
                    name="name"
                    className="form-control"
                    style={{ paddingLeft: '40px' }}
                    required
                    placeholder="Enter full name"
                    value={formData.name}
                    onChange={handleFormChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '15px' }} />
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    style={{ paddingLeft: '40px' }}
                    required
                    placeholder="name@email.com"
                    value={formData.email}
                    onChange={handleFormChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '15px' }} />
                  <input
                    type="tel"
                    name="phone"
                    className="form-control"
                    style={{ paddingLeft: '40px' }}
                    required
                    placeholder="+91 XXXXX XXXXX"
                    value={formData.phone}
                    onChange={handleFormChange}
                  />
                </div>
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Host Employee to Visit</label>
                <select
                  name="employeeToVisit"
                  className="form-control"
                  required
                  value={formData.employeeToVisit}
                  onChange={handleFormChange}
                >
                  <option value="">-- Select Host --</option>
                  {employees.map(emp => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name} ({emp.department || 'No Dept'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Visit Date</label>
                <input
                  type="date"
                  name="date"
                  className="form-control"
                  required
                  value={formData.date}
                  onChange={handleFormChange}
                />
              </div>

              <div className="form-group">
                <label>Expected Arrival Time</label>
                <input
                  type="time"
                  name="expectedArrivalTime"
                  className="form-control"
                  required
                  value={formData.expectedArrivalTime}
                  onChange={handleFormChange}
                />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Purpose of Visit</label>
                <div style={{ position: 'relative' }}>
                  <FileText size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '15px' }} />
                  <input
                    type="text"
                    name="purpose"
                    className="form-control"
                    style={{ paddingLeft: '40px' }}
                    required
                    placeholder="e.g. Client meeting, interview, equipment repair"
                    value={formData.purpose}
                    onChange={handleFormChange}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}
              disabled={loading}
            >
              <UserPlus size={18} />
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}

      {(activeTab === 'dashboard' || activeTab === 'visitors') && (
        <div>
          {/* Quick Info Box for receptionist dashboard */}
          {activeTab === 'dashboard' && (
            <div className="dashboard-grid">
              <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-info)' }}>
                <h3>Active Inside</h3>
                <div className="value">{visitors.filter(v => v.status === 'CheckedIn').length}</div>
                <ShieldCheck className="icon-wrapper" />
              </div>
              <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-success)' }}>
                <h3>Approved (Awaiting Check-in)</h3>
                <div className="value">{visitors.filter(v => v.status === 'Approved').length}</div>
                <CheckCircle className="icon-wrapper" />
              </div>
              <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-warning)' }}>
                <h3>Pending Approvals</h3>
                <div className="value">{visitors.filter(v => v.status === 'Pending').length}</div>
                <Clock className="icon-wrapper" />
              </div>
            </div>
          )}

          {/* Search & Filter panel */}
          <div className="glass-panel search-bar-container">
            <div style={{ flex: 1, minWidth: '180px' }}>
              <input
                type="text"
                name="visitorName"
                placeholder="Search Visitor..."
                className="form-control"
                value={searchFilters.visitorName}
                onChange={handleFilterChange}
              />
            </div>
            <div style={{ flex: 1, minWidth: '180px' }}>
              <input
                type="text"
                name="employeeName"
                placeholder="Search Host Employee..."
                className="form-control"
                value={searchFilters.employeeName}
                onChange={handleFilterChange}
              />
            </div>
            <div style={{ width: '150px' }}>
              <input
                type="date"
                name="date"
                className="form-control"
                value={searchFilters.date}
                onChange={handleFilterChange}
              />
            </div>
            <div style={{ width: '150px' }}>
              <select
                name="status"
                className="form-control"
                value={searchFilters.status}
                onChange={handleFilterChange}
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="CheckedIn">Checked In</option>
                <option value="CheckedOut">Checked Out</option>
              </select>
            </div>
            <button className="btn btn-secondary" onClick={resetFilters}>Reset</button>
          </div>

          {/* Visitors Table */}
          <div className="glass-panel table-container">
            {visitors.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No visitor registrations matching current search filter.
              </div>
            ) : (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Host Employee</th>
                    <th>Schedule</th>
                    <th>Purpose</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors.map(visitor => (
                    <tr key={visitor._id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{visitor.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{visitor.phone} | {visitor.email}</div>
                      </td>
                      <td>
                        {visitor.employeeToVisit ? (
                          <div>
                            <div style={{ color: 'var(--text-primary)' }}>{visitor.employeeToVisit.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{visitor.employeeToVisit.department}</div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--color-danger)' }}>Deleted Employee</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem' }}>
                          <Calendar size={12} />
                          <span>{new Date(visitor.date).toLocaleDateString()}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          <Clock size={12} />
                          <span>{visitor.expectedArrivalTime}</span>
                        </div>
                      </td>
                      <td>{visitor.purpose}</td>
                      <td>
                        <span className={`badge badge-${visitor.status.toLowerCase()}`}>
                          {visitor.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {/* If Approved, Check In action */}
                          {visitor.status === 'Approved' && (
                            <button
                              onClick={() => handleCheckIn(visitor._id)}
                              className="btn btn-success"
                              style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                            >
                              Check-In
                            </button>
                          )}

                          {/* If CheckedIn, Check Out action */}
                          {visitor.status === 'CheckedIn' && (
                            <button
                              onClick={() => handleCheckOut(visitor._id)}
                              className="btn btn-danger"
                              style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                            >
                              Check-Out
                            </button>
                          )}

                          {/* For Approved and CheckedIn, show pass button */}
                          {['Approved', 'CheckedIn', 'CheckedOut'].includes(visitor.status) && (
                            <button
                              onClick={() => openPassCard(visitor)}
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                              title="View Pass"
                            >
                              <Eye size={12} />
                            </button>
                          )}

                          {/* Allow cancellation if Pending or Approved */}
                          {['Pending', 'Approved'].includes(visitor.status) && (
                            <button
                              onClick={() => handleCancelVisit(visitor._id)}
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.75rem', borderColor: 'rgba(244,63,94,0.3)', color: 'var(--color-danger)' }}
                              title="Cancel Visit"
                            >
                              <XCircle size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Printable Pass Modal */}
      {passModalOpen && selectedVisitor && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '420px', padding: '24px' }}>
            <button 
              onClick={() => setPassModalOpen(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <XCircle size={20} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)' }}>Visitor Pass Card</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Security Verified Access</p>
            </div>

            {/* Pass Frame */}
            <div className="pass-card">
              <div className="pass-header">
                <span className="pass-title">SECURE PASS</span>
                <span style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}>
                  {selectedVisitor.status === 'CheckedIn' ? 'ACTIVE' : 'APPROVED'}
                </span>
              </div>
              
              <div className="pass-body">
                <div className="pass-row">
                  <div>
                    <span className="pass-label">Visitor</span>
                    <div className="pass-value" style={{ fontSize: '1.05rem', fontWeight: 700 }}>{selectedVisitor.name}</div>
                  </div>
                </div>

                <div className="pass-row">
                  <div>
                    <span className="pass-label">Contact</span>
                    <div className="pass-value">{selectedVisitor.phone}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="pass-label">Pass ID</span>
                    <div className="pass-value" style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{selectedVisitor._id.substring(16).toUpperCase()}</div>
                  </div>
                </div>

                <div className="pass-row" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px' }}>
                  <div>
                    <span className="pass-label">Host Employee</span>
                    <div className="pass-value">{selectedVisitor.employeeToVisit?.name || 'Staff'}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="pass-label">Dept</span>
                    <div className="pass-value">{selectedVisitor.employeeToVisit?.department || 'N/A'}</div>
                  </div>
                </div>

                <div className="pass-row">
                  <div>
                    <span className="pass-label">Date</span>
                    <div className="pass-value">{new Date(selectedVisitor.date).toLocaleDateString()}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="pass-label">Time</span>
                    <div className="pass-value">{selectedVisitor.expectedArrivalTime}</div>
                  </div>
                </div>

                {selectedVisitor.checkInTime && (
                  <div className="pass-row" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px' }}>
                    <div>
                      <span className="pass-label">Check-In Time</span>
                      <div className="pass-value" style={{ fontSize: '0.75rem' }}>{new Date(selectedVisitor.checkInTime).toLocaleTimeString()}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pass-qr">
                <div style={{ padding: '8px', background: 'white', borderRadius: '8px', display: 'inline-flex' }}>
                  <QrCode size={64} color="#000" />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button 
                className="btn btn-secondary" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setPassModalOpen(false)}
              >
                Close
              </button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={handlePrintPass}
              >
                <Printer size={16} /> Print Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceptionistDashboard;
