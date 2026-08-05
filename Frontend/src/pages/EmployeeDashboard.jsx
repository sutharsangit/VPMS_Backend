import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Check, X, Calendar, Clock, User, Phone, FileText, AlertCircle, MessageSquare } from 'lucide-react';

const EmployeeDashboard = ({ showToast }) => {
  const [visitors, setVisitors] = useState([]);
  const [metrics, setMetrics] = useState({ pendingRequests: 0, todayVisitors: 0, scheduledVisitors: 0 });
  const [loading, setLoading] = useState(true);
  const [remarksModalOpen, setRemarksModalOpen] = useState(false);
  const [selectedVisitorId, setSelectedVisitorId] = useState(null);
  const [remarksText, setRemarksText] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await api.getVisitors();
      setVisitors(list);
      
      const stats = await api.getDashboardMetrics();
      setMetrics(stats);
    } catch (err) {
      showToast(err.message || 'Failed to load requests data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async (id) => {
    try {
      const response = await api.updateVisitorStatus(id, 'Approved');
      showToast(response.message || 'Request Approved successfully!', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const openRejectModal = (id) => {
    setSelectedVisitorId(id);
    setRemarksText('');
    setRemarksModalOpen(true);
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!remarksText.trim()) {
      showToast('Remarks are required for rejection', 'warning');
      return;
    }

    try {
      const response = await api.updateVisitorStatus(selectedVisitorId, 'Rejected', remarksText);
      showToast(response.message || 'Request Rejected with remarks.', 'success');
      setRemarksModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const pendingList = visitors.filter(v => v.status === 'Pending');
  const historyList = visitors.filter(v => v.status !== 'Pending');

  if (loading && visitors.length === 0) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>Loading requests...</div>;
  }

  return (
    <div>
      {/* Stats Summary Widget */}
      <div className="dashboard-grid">
        <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-warning)' }}>
          <h3>Awaiting Action</h3>
          <div className="value">{metrics.pendingRequests}</div>
          <AlertCircle className="icon-wrapper" />
        </div>
        <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-info)' }}>
          <h3>Today's Visits</h3>
          <div className="value">{metrics.todayVisitors}</div>
          <Calendar className="icon-wrapper" />
        </div>
        <div className="glass-panel stat-card" style={{ '--accent-color': 'var(--color-success)' }}>
          <h3>Approved Scheduled</h3>
          <div className="value">{metrics.scheduledVisitors}</div>
          <Clock className="icon-wrapper" />
        </div>
      </div>

      {/* Pending Approval List Section */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span>Pending Approvals</span>
        <span className="badge badge-pending" style={{ padding: '2px 8px', borderRadius: '4px' }}>{pendingList.length}</span>
      </h2>

      {pendingList.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', marginBottom: '30px' }}>
          <Check size={48} color="var(--color-success)" style={{ marginBottom: '12px' }} />
          <h3>All Clear! No pending visitor requests.</h3>
          <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>New registrations will appear here for review.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '35px' }}>
          {pendingList.map(visitor => (
            <div key={visitor._id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{visitor.name}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{visitor.email}</span>
                </div>
                <span className="badge badge-pending">Pending Approval</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.85rem', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} color="var(--color-primary)" />
                  <span>{new Date(visitor.date).toLocaleDateString()}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} color="var(--color-primary)" />
                  <span>{visitor.expectedArrivalTime}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', gridColumn: 'span 2' }}>
                  <Phone size={14} color="var(--color-primary)" />
                  <span>{visitor.phone}</span>
                </div>
              </div>

              <div style={{ fontSize: '0.875rem' }}>
                <strong style={{ color: 'var(--text-secondary)' }}>Purpose: </strong>
                <span style={{ color: 'var(--text-primary)' }}>{visitor.purpose}</span>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--border-light)' }}>
                <button 
                  onClick={() => handleApprove(visitor._id)}
                  className="btn btn-success" 
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <Check size={16} /> Approve
                </button>
                <button 
                  onClick={() => openRejectModal(visitor._id)}
                  className="btn btn-danger" 
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <X size={16} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* History Log Section */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '16px' }}>My Visitor Log</h2>
      <div className="glass-panel table-container">
        {historyList.length === 0 ? (
          <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>No historical logs found.</div>
        ) : (
          <table className="custom-table">
            <thead>
              <tr>
                <th>Visitor Name</th>
                <th>Date</th>
                <th>Expected Time</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {historyList.map(visitor => (
                <tr key={visitor._id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{visitor.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{visitor.phone}</div>
                  </td>
                  <td>{new Date(visitor.date).toLocaleDateString()}</td>
                  <td>{visitor.expectedArrivalTime}</td>
                  <td>{visitor.purpose}</td>
                  <td>
                    <span className={`badge badge-${visitor.status.toLowerCase()}`}>
                      {visitor.status}
                    </span>
                  </td>
                  <td>
                    {visitor.remarks ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontStyle: 'italic', fontSize: '0.85rem' }}>
                        <MessageSquare size={12} color="var(--text-muted)" />
                        {visitor.remarks}
                      </span>
                    ) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Rejection Remarks Modal */}
      {remarksModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '15px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText color="var(--color-danger)" />
              Reject Visitor Request
            </h3>
            <form onSubmit={handleRejectSubmit}>
              <div className="form-group">
                <label>Please enter comments/reasons for rejection:</label>
                <textarea
                  className="form-control"
                  rows="4"
                  required
                  placeholder="e.g., Rescheduling required, out of office, busy with another meeting..."
                  value={remarksText}
                  onChange={(e) => setRemarksText(e.target.value)}
                  style={{ resize: 'none' }}
                ></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setRemarksModalOpen(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-danger"
                >
                  Submit Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;
