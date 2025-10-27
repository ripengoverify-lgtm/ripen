import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './UserDetailsModal.css';
import './ReportsDistributions.css';

const BACKEND_URL = 'https://harvesttogo.is-great.org/back';

const UserDetailsModal = ({ user, onClose, onEdit, onDelete }) => {
  const [activeTab, setActiveTab] = useState('details');
  const [currentLoggedUser, setCurrentLoggedUser] = useState(null);
  const [loading, setLoading] = useState({ reports: true, distributions: true });
  const [reports, setReports] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const navigate = useNavigate();
  
  useEffect(() => {
    // Get current logged-in user from localStorage
    const userData = localStorage.getItem('user_data');
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setCurrentLoggedUser(parsedUser);
        setActiveTab('details');
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }
  }, []);

  // Check if the selected user is an admin (role = 1)
  const isSelectedUserAdmin = user.role === 1 || user.role === '1';
  
  // Check if current logged user is admin
  const isCurrentUserAdmin = currentLoggedUser?.role === 1 || currentLoggedUser?.role === '1';
  
  // Show edit/delete buttons only if:
  // 1. Current user is admin AND
  // 2. Selected user is NOT an admin (regular user)
  const showActionButtons = isCurrentUserAdmin && !isSelectedUserAdmin;

  // Handle report click
  const handleReportClick = async (reportId) => {
    console.log('Report clicked:', reportId);
    try {
      // Use the already fetched report data instead of making another API call
      const report = reports.find(r => r.report_id === reportId);
      if (report) {
        onClose(); // Close the user details modal first
        console.log('Navigating with report:', report);
        
        // Transform the report data to match the expected format
        const transformedReport = {
          id: report.report_id,
          userId: report.user_id,
          reportedBy: report.reported_by || report.user_name,
          type: report.type_name || report.type,
          description: report.description,
          barangay: report.barangay,
          status: (report.status || 'pending').toLowerCase(),
          createdAt: report.created_at,
          date: report.date,
          date_12hr: report.date_12hr,
          linkUrl: report.link_url || '',
          cancellationReason: report.cancellation_reason || '',
          media: Array.isArray(report.media) ? report.media : [],
          timestamp: report.timestamp
        };

        // Force a reload of the reports page to ensure fresh data
        navigate('/reports', { 
          state: { 
            showReportModal: true, 
            report: transformedReport
          },
          replace: true 
        });
      } else {
        console.error('Report not found:', reportId);
      }
    } catch (error) {
      console.error('Error processing report:', error);
    }
  };

  // Fetch user's reports
  useEffect(() => {
    const fetchReports = async () => {
      if (user && activeTab === 'reports') {
        setLoading(prev => ({ ...prev, reports: true }));
        try {
          const userId = user.user_id || user.id;
          const response = await fetch(`https://harvesttogo.is-great.org/back/report/fetch_reports.php?user_id=${userId}`);
          const data = await response.json();
          if (data.success && Array.isArray(data.reports)) {
            const formattedReports = data.reports.map(report => ({
              ...report,
              report_id: report.report_id,
              type: report.type_name || report.type || 'Not specified',
              status: report.status || 'pending'
            }));
            setReports(formattedReports);
          } else {
            setReports([]);
          }
        } catch (error) {
          console.error('Error fetching reports:', error);
        } finally {
          setLoading(prev => ({ ...prev, reports: false }));
        }
      }
    };

    fetchReports();
  }, [user, activeTab]);

  // Fetch user's distributions
  useEffect(() => {
    const fetchDistributions = async () => {
      if (user && activeTab === 'distributions') {
        setLoading(prev => ({ ...prev, distributions: true }));
        try {
          // Get the user_id, preferring user_id over id if available
          const userId = user.user_id || user.id;
          
          // Make sure we have a valid user ID
          if (!userId) {
            console.error('No valid user ID found');
            setDistributions([]);
            return;
          }

          const response = await fetch(`${BACKEND_URL}/get/get_distributions.php?user_id=${userId}`);
          if (!response.ok) throw new Error('Network response was not ok');
          
          const data = await response.json();
          
          if (Array.isArray(data)) {
            // Direct array response
            setDistributions(data);
          } else if (data.success && Array.isArray(data.distributions)) {
            // Success wrapped array
            setDistributions(data.distributions);
          } else if (data.success === false) {
            console.log('API returned error:', data.message || 'Unknown error');
            setDistributions([]);
          } else {
            console.log('Unexpected API response format');
            setDistributions([]);
          }
        } catch (error) {
          console.error('Error fetching distributions:', error);
          setDistributions([]);
        } finally {
          setLoading(prev => ({ ...prev, distributions: false }));
        }
      }
    };

    fetchDistributions();
  }, [user, activeTab]);

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';

    try {
      // Handle MySQL datetime format (YYYY-MM-DD HH:mm:ss)
      const date = new Date(dateString.replace(' ', 'T')); // Add T to make it ISO format
      
      if (isNaN(date.getTime())) {
        throw new Error('Invalid date');
      }

      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(date).replace(' at', ',');
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  return (
    <div className="modal-overlay">
      <div className="user-details-modal-content">
        <div className="modal-header">
          <div className="modal-header-content">
            <div className="user-header">
              <i className="fas fa-user-circle"></i>
              <h2>{user.firstname} {user.lastname} - Details</h2>
            </div>
            <div className="header-buttons">
              <button className="header-btn" onClick={() => setActiveTab('details')}>
                <i className="fas fa-info-circle"></i> Details
              </button>
              <button className="header-btn" onClick={() => setActiveTab('reports')}>
                <i className="fas fa-clipboard-list"></i> Reports
              </button>
              <button className="header-btn" onClick={() => setActiveTab('distributions')}>
                <i className="fas fa-box"></i> Distributions
              </button>
            </div>
          </div>
        </div>

        <div className="user-details-body">
          {activeTab === 'details' && (
            <>
              <div className="detail-row">
                <div className="detail-item">
                  <div className="detail-icon">
                    <i className="fas fa-envelope"></i>
                  </div>
                  <div className="detail-content">
                    <label>Email Address</label>
                    <p>{user.email}</p>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-icon">
                    <i className="fas fa-phone"></i>
                  </div>
                  <div className="detail-content">
                    <label>Mobile Number</label>
                    <p>{user.mobile_number || 'Not provided'}</p>
                  </div>
                </div>
              </div>

              <div className="detail-row">
                <div className="detail-item">
                  <div className="detail-icon">
                    <i className="fas fa-user-tag"></i>
                  </div>
                  <div className="detail-content">
                    <label>User Role</label>
                    <span className={`role-badge ${isSelectedUserAdmin ? 'admin-badge' : 'user-badge'}`}>
                      {isSelectedUserAdmin ? 'Administrator' : 'User'}
                    </span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-icon">
                    <i className="fas fa-toggle-on"></i>
                  </div>
                  <div className="detail-content">
                    <label>Account Status</label>
                    <span
                      className={`status-badge ${
                        user.status === 'verified'
                          ? 'verified-badge'
                          : 'pending-badge'
                      }`}
                    >
                      {user.status === 'verified' ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="detail-row single-item">
                <div className="detail-item full-width">
                  <div className="detail-icon">
                    <i className="fas fa-map-marker-alt"></i>
                  </div>
                  <div className="detail-content">
                    <label>Barangay</label>
                    <p>
                      {user.barangay}, {user.city}, {user.province}
                    </p>
                  </div>
                </div>
              </div>

              {isSelectedUserAdmin && (
                <div className="admin-notice">
                  <i className="fas fa-info-circle"></i>
                  <span>This user is an administrator. Edit and delete functions are restricted.</span>
                </div>
              )}
            </>
          )}

          {activeTab === 'reports' && (
            <div className="reports-tab">
              <div className="reports-header">
                <h3>User Reports</h3>
                <span className="reports-count">{reports.length} Total</span>
              </div>
              {loading.reports ? (
                <div className="loading-state">
                  <i className="fas fa-spinner fa-spin"></i>
                  <p>Loading reports...</p>
                </div>
              ) : reports.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-clipboard-list"></i>
                  <p>No reports found for this user</p>
                </div>
              ) : (
                <div className="reports-list">
                  {reports.map((report) => (
                    <div 
                      key={report.report_id} 
                      className="report-card"
                      onClick={() => {
                        onClose();
                        navigate('/monitor', { replace: true });
                      }}
                    >
                      <div className="report-header">
                        <span className="report-id">#{String(report.report_id).padStart(4, '0')}</span>
                        <span className={`status-badge badge-${(report.status || 'pending').toLowerCase()}`}>
                          {report.status || 'Pending'}
                        </span>
                      </div>
                      <div className="report-type">{report.type_name || report.type || 'Not specified'}</div>
                      <div className="report-date">
                        <i className="fas fa-calendar"></i>
                        {report.created_at ? formatDate(report.created_at) : 'Not specified'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'distributions' && (
            <div className="distributions-tab">
              <div className="distributions-header">
                <h3>Distribution History</h3>
                <span className="distributions-count">{distributions.length} Total</span>
              </div>
              {loading.distributions ? (
                <div className="loading-state">
                  <i className="fas fa-spinner fa-spin"></i>
                  <p>Loading distributions...</p>
                </div>
              ) : distributions.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-box"></i>
                  <p>No distributions found for this user</p>
                </div>
              ) : (
                <div className="distributions-list">
                  {distributions.map((dist, index) => (
                    <div 
                      key={dist.distribution_id || index} 
                      className="distribution-card"
                      onClick={() => {
                        onClose();
                        navigate('/monitor', { replace: true });
                      }}
                    >
                      <div className="distribution-header">
                        <div className="support-type">
                          <i className="fas fa-box"></i>
                          {dist.support_type}
                        </div>
                        <div className="quantity-badge">{dist.quantity}x</div>
                      </div>
                      <div className="distribution-details">
                        <div className="detail">
                          <i className="fas fa-calendar"></i>
                          <span>{formatDate(dist.date_given)}</span>
                        </div>
                        <div className="detail">
                          <i className="fas fa-user"></i>
                          <span>{dist.given_by}</span>
                        </div>
                      </div>
                      {dist.remarks && (
                        <div className="distribution-remarks">
                          <i className="fas fa-comment"></i>
                          {dist.remarks}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>
            <i className="fas fa-times"></i> Close
          </button>
          {showActionButtons && (
            <>
              <button className="btn-danger" onClick={onDelete}>
                <i className="fas fa-trash"></i> Delete User
              </button>
              <button className="btn-primary" onClick={onEdit}>
                <i className="fas fa-edit"></i> Edit User
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDetailsModal;
