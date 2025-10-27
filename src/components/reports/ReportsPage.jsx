import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import DashboardLayout from '../layout/DashboardLayout';
import { fetchReports } from '../../utils/apiUtils';
import './Reports.css';
import './TimeFilter.css';
import ReportModal from './modal/ReportModal.jsx';
import Toast from '../Toast.jsx';
import ReportsFilterModal from './modal/ReportsFilterModal.jsx';
import StatusFilterBar from './StatusFilterBar';


const BACKEND_URL = "https://harvesttogo.is-great.org/back"; // Use your backend base URL

const quarantineTypes = ['Tree/Farm Quarantine'];
const systemTypes = [
  'System Bug',
  'Camera Issue',
  'system bug',
  'camera issue',
  'System bug',
  'Camera issue'
];

const matchesCategory = (type, tab) => {
  const t = (type || '').toLowerCase().trim();
  if (tab === 'quarantine') {
    // Accept any quarantine-related type
    return quarantineTypes.some(qt => qt.toLowerCase().trim() === t) ||
      t.includes('tree') || t.includes('farm') || t.includes('quarantine');
  }
  if (tab === 'system') {
    // Accept any system-related type
    return systemTypes.some(st => st.toLowerCase().trim() === t) ||
      t.includes('camera') || t.includes('system') || t.includes('bug') || t.includes('issue');
  }
  return false;
};

const ReportsPage = () => {
  const [toastConfig, setToastConfig] = useState({ 
    visible: false,
    message: '',
    type: 'success'
  });

  const showToast = (message, type = 'success') => {
    setToastConfig({ 
      visible: true,
      message,
      type
    });
  };
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('quarantine');
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    ongoing: 0,
    resolved: 0,
    cancelled: 0
  });
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('month'); // 'week', 'month', 'year'
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    barangay: '',
    issueType: '',
    user: '',
    userDisplayName: '',
    year: '',
    month: '',
    dateFrom: '',
    dateTo: '',
    status: '',
    timePeriod: 'month' // Time period filter is separate from other filters
  });
  const [showFilterModal, setShowFilterModal] = useState(false);

  // New: For modal
  const [selectedReport, setSelectedReport] = useState(null);
  const location = useLocation();

  // Effect to handle report from navigation state
  useEffect(() => {
    console.log('Location state:', location.state);
    if (location.state?.showReportModal && location.state?.report) {
      console.log('Setting selected report from navigation:', location.state.report);
      setSelectedReport(location.state.report);
      // Clear the navigation state after setting the report
      navigate('.', { 
        replace: true,
        state: {} 
      });
    }
  }, [location, navigate]);

  // Effect for initial load and monthly refresh
  useEffect(() => {
    // Check if user is logged in
    const userData = localStorage.getItem('user_data');
    if (!userData) {
      navigate('/login');
      return;
    }

    // Load reports initially
    loadReports();

    // Set up monthly refresh check
    let lastCheck = new Date();
    
    const checkForMonthChange = () => {
      const now = new Date();
      if (now.getMonth() !== lastCheck.getMonth()) {
        // Month has changed, refresh reports
        loadReports();
        lastCheck = now;
      }
    };

    // Check every hour for month change
    const intervalId = setInterval(checkForMonthChange, 3600000); // 1 hour in milliseconds

    return () => clearInterval(intervalId);
  }, [navigate]);

  // Fetch reports from backend
  const loadReports = async () => {
    try {
      console.log('Fetching reports from:', `${BACKEND_URL}/report/fetch_reports.php`);
      const response = await fetch(`${BACKEND_URL}/report/fetch_reports.php`);
      if (!response.ok) {
        throw new Error('Failed to fetch reports');
      }
      const data = await response.json();
      console.log('Received reports data:', data);
      
      if (data.success && Array.isArray(data.reports)) {
        const transformedReports = data.reports.map(report => {
          // Log each report's media data
          console.log(`Processing media for report ${report.report_id}:`, report.media);
          
          const transformedReport = {
            id: report.report_id,
            userId: report.user_id,
            reportedBy: report.reported_by,
            type: report.type,
            description: report.description,
            barangay: report.barangay,
            status: report.status.toLowerCase(),
            createdAt: report.created_at,
            linkUrl: report.link_url || '',
            cancellationReason: report.cancellation_reason || '',
            media: Array.isArray(report.media) ? report.media.map(item => ({
              media_type: item.media_type,
              media_url: item.media_url
            })) : [],
            timestamp: report.timestamp
          };
          
          // Log the transformed report
          console.log('Transformed report:', transformedReport);
          return transformedReport;
        });
        
        console.log('Setting reports state with:', transformedReports);
        setReports(transformedReports);
        
        const stats = {
          total: transformedReports.length,
          pending: transformedReports.filter(r => r.status === 'pending').length,
          ongoing: transformedReports.filter(r => r.status === 'ongoing').length,
          resolved: transformedReports.filter(r => r.status === 'resolved').length,
          cancelled: transformedReports.filter(r => r.status === 'cancelled').length
        };
        console.log('Setting stats:', stats);
        setStats(stats);
      }
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  // Filter reports client-side (for search, status tab, type, and time period)
  useEffect(() => {
    console.log('=== Starting report filtering ===');
    console.log(`Total reports before filtering: ${reports.length}`);
    console.log('Applied filters:', {
      search,
      selectedStatus,
      activeTab,
      selectedPeriod,
      ...filters
    });

    let filtered = [...reports];

    // Apply time period filter
    if (selectedPeriod) {
      const now = new Date();
      let fromDate = new Date();

      switch (selectedPeriod) {
        case 'week':
          fromDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          fromDate.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          fromDate.setFullYear(now.getFullYear() - 1);
          break;
      }

      filtered = filtered.filter(r => {
        const reportDate = new Date(r.date || r.createdAt);
        return reportDate >= fromDate;
      });
      console.log(`After time period filter (${selectedPeriod}): ${filtered.length} reports`);
    }

    // Then apply the basic tab filter (quarantine vs system)
    filtered = filtered.filter(r => matchesCategory(r.type, activeTab));
    console.log(`After tab filter (${activeTab}): ${filtered.length} reports`);

    // Apply filters in order of specificity
    
    // 1. User filter (most specific)
    if (filters.user && filters.user.trim()) {
      // When filtering locally, use the displayName if available, otherwise use the user value
      const userFilter = (filters.userDisplayName || filters.user).trim().toLowerCase();
      filtered = filtered.filter(r => {
        if (!r.reportedBy) return false;
        const reportedBy = r.reportedBy.toLowerCase();
        const isMatch = reportedBy === userFilter || reportedBy.includes(userFilter);
        if (!isMatch && r.id % 10 === 0) { // Only log some of the non-matches to avoid console spam
          console.log(`Report ${r.id} user ${r.reportedBy} doesn't match filter ${userFilter}`);
        }
        return isMatch;
      });
      console.log(`After user filter (${userFilter}): ${filtered.length} reports`);
    }

    // 2. Barangay filter
    if (filters.barangay && filters.barangay.trim()) {
      filtered = filtered.filter(r => {
        if (!r.barangay) return false;
        const isMatch = r.barangay === filters.barangay;
        if (!isMatch) {
          console.log(`Report ${r.id} barangay ${r.barangay} doesn't match filter ${filters.barangay}`);
        }
        return isMatch;
      });
      console.log(`After barangay filter (${filters.barangay}): ${filtered.length} reports`);
    }

    // 3. Issue type filter
    if (filters.issueType && filters.issueType.trim()) {
      filtered = filtered.filter(r => {
        if (!r.type) return false;
        
        // Normalize both strings: trim, lowercase, and handle plural forms
        const reportType = r.type.toLowerCase().trim();
        const filterType = filters.issueType.toLowerCase().trim();
        
        // Check for exact match first
        let isMatch = reportType === filterType;
        
        // If no match, try more flexible matching (handle plural forms)
        if (!isMatch) {
          // Handle "System Bug" vs "System Bugs"
          if (reportType === 'system bugs' && filterType === 'system bug') {
            isMatch = true;
          } else if (reportType === 'system bug' && filterType === 'system bugs') {
            isMatch = true;
          }
          // Handle "Camera Issue" vs "Camera Issues"
          else if (reportType === 'camera issues' && filterType === 'camera issue') {
            isMatch = true;
          } else if (reportType === 'camera issue' && filterType === 'camera issues') {
            isMatch = true;
          }
        }
        
        if (!isMatch) {
          console.log(`Report ${r.id} type ${r.type} doesn't match filter ${filters.issueType}`);
        }
        return isMatch;
      });
      console.log(`After issue type filter (${filters.issueType}): ${filtered.length} reports`);
    }

    // 4. Status filter (from status buttons)
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(r => {
        const reportStatus = (r.status || 'pending').toLowerCase();
        const isMatch = reportStatus === selectedStatus.toLowerCase();
        if (!isMatch) {
          console.log(`Report ${r.id} status ${reportStatus} doesn't match filter ${selectedStatus}`);
        }
        return isMatch;
      });
      console.log(`After status filter (${selectedStatus}): ${filtered.length} reports`);
    }

    // 5. Year and Month filter
    if (filters.year || filters.month !== '') {
      filtered = filtered.filter(r => {
        if (!r.date && !r.createdAt) return false;
        const reportDate = new Date(r.date || r.createdAt);
        
        // Filter by year
        if (filters.year) {
          const reportYear = reportDate.getFullYear();
          if (reportYear !== parseInt(filters.year)) {
            return false;
          }
        }
        
        // Filter by month (0-indexed)
        if (filters.month !== '') {
          const reportMonth = reportDate.getMonth();
          if (reportMonth !== parseInt(filters.month)) {
            return false;
          }
        }
        
        return true;
      });
      console.log(`After year/month filter: ${filtered.length} reports`);
    }

    // 6. Date range filter
    if (filters.dateFrom || filters.dateTo) {
      const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : null;
      const toDate = filters.dateTo ? new Date(filters.dateTo) : null;
      if (toDate) toDate.setHours(23, 59, 59, 999);

      filtered = filtered.filter(r => {
        if (!r.date && !r.createdAt) return false;
        const reportDate = new Date(r.date || r.createdAt);
        
        if (fromDate && reportDate < fromDate) {
          console.log(`Report ${r.id} date ${reportDate.toISOString()} is before ${fromDate.toISOString()}`);
          return false;
        }
        if (toDate && reportDate > toDate) {
          console.log(`Report ${r.id} date ${reportDate.toISOString()} is after ${toDate.toISOString()}`);
          return false;
        }
        return true;
      });
      console.log(`After date filter: ${filtered.length} reports`);
    }

    // 7. Search filter (least specific, applied last)
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      
      filtered = filtered.filter(r => {
        // Check for image-related search terms first
        if (q === 'with image' || q === 'has image' || q === 'image') {
          return r.media && r.media.length > 0;
        }
        if (q === 'no image' || q === 'without image' || q === 'no images') {
          return !r.media || r.media.length === 0;
        }

        // If not searching for images, use regular search
        return (r.reportedBy && r.reportedBy.toLowerCase().includes(q)) ||
          (r.type && r.type.toLowerCase().includes(q)) ||
          (r.barangay && r.barangay.toLowerCase().includes(q)) ||
          (r.description && r.description.toLowerCase().includes(q));
      });
      
      console.log(`After search filter (${q}): ${filtered.length} reports`);
    }
    
    // Apply client-side filtering for other filters as well
    // This ensures filtering works even if server-side filtering fails
    console.log('Starting detailed filter application with', filtered.length, 'reports');
    
    // Filter by barangay
    if (filters.barangay && filters.barangay.trim() !== '') {
      console.log(`Filtering by barangay: "${filters.barangay}"`);
      const beforeCount = filtered.length;
      filtered = filtered.filter(r => {
        if (!r.barangay) {
          console.log(`Report ${r.id} has no barangay field`);
          return false;
        }
        const isMatch = r.barangay.toLowerCase() === filters.barangay.trim().toLowerCase();
        return isMatch;
      });
      console.log(`Barangay filter: ${beforeCount} → ${filtered.length} reports`);
      
      // Debug: Print remaining reports after barangay filter
      if (filtered.length < 5) {
        console.log("Reports after barangay filter:", filtered.map(r => ({ 
          id: r.id, 
          barangay: r.barangay, 
          type: r.type 
        })));
      }
    }
    
    // Filter by issue type
    if (filters.issueType && filters.issueType.trim() !== '') {
      console.log(`Filtering by issue type: "${filters.issueType}"`);
      const beforeCount = filtered.length;
      filtered = filtered.filter(r => {
        if (!r.type) {
          console.log(`Report ${r.id} has no type field`);
          return false;
        }
        
        // Normalize both strings: trim, lowercase, and handle plural forms
        const reportType = r.type.toLowerCase().trim();
        const filterType = filters.issueType.toLowerCase().trim();
        
        // Check for exact match first
        let isMatch = reportType === filterType;
        
        // If no match, try more flexible matching (handle plural forms)
        if (!isMatch) {
          // Handle "System Bug" vs "System Bugs"
          if (reportType === 'system bugs' && filterType === 'system bug') {
            isMatch = true;
          } else if (reportType === 'system bug' && filterType === 'system bugs') {
            isMatch = true;
          }
          // Handle "Camera Issue" vs "Camera Issues"
          else if (reportType === 'camera issues' && filterType === 'camera issue') {
            isMatch = true;
          } else if (reportType === 'camera issue' && filterType === 'camera issues') {
            isMatch = true;
          }
        }
        
        return isMatch;
      });
      console.log(`Issue type filter: ${beforeCount} → ${filtered.length} reports`);
      
      // Debug: Print remaining reports after issue type filter
      if (filtered.length < 5) {
        console.log("Reports after issue type filter:", filtered.map(r => ({ 
          id: r.id, 
          type: r.type 
        })));
      }
    }
    
    // Filter by user (display name)
    if (filters.user && filters.user.trim() !== '') {
      const userDisplayFilter = (filters.userDisplayName || filters.user).trim();
      console.log(`Filtering reports by user name: "${userDisplayFilter}"`);
      const beforeCount = filtered.length;
      filtered = filtered.filter(r => {
        // Check if the report has a reportedBy field
        if (!r.reportedBy) {
          console.log(`Report ${r.id} has no reportedBy field`);
          return false;
        }
        
        // Do an case-insensitive match (exact or partial)
        const reportedByLower = r.reportedBy.toLowerCase();
        const filterUserLower = userDisplayFilter.toLowerCase();
        const isMatch = reportedByLower === filterUserLower || 
                        reportedByLower.includes(filterUserLower);
        
        // For debugging, log when we find a match
        if (isMatch) {
          console.log(`Match found for user "${userDisplayFilter}" in report ${r.id}`);
        }
        
        return isMatch;
      });
      
      console.log(`User filter: ${beforeCount} → ${filtered.length} reports`);
      
      // Debug: Print remaining reports after user filter
      if (filtered.length < 5) {
        console.log("Reports after user filter:", filtered.map(r => ({ 
          id: r.id, 
          reportedBy: r.reportedBy 
        })));
      } else if (filtered.length === 0) {
        // If no matches, let's see what reportedBy values exist in the data
        const uniqueReportedBy = [...new Set(reports.map(r => r.reportedBy))];
        console.log(`No matches found. Available reportedBy values in data:`, uniqueReportedBy);
      }
    }
    
    // Filter by date range
    if (filters.dateFrom) {
      console.log(`Filtering by date from: ${filters.dateFrom}`);
      try {
        const fromDate = new Date(filters.dateFrom);
        const beforeCount = filtered.length;
        filtered = filtered.filter(r => {
          if (!r.date && !r.createdAt) {
            console.log(`Warning: Report missing date fields:`, r);
            return false;
          }
          
          const reportDate = new Date(r.date || r.createdAt);
          const isAfterOrEqual = reportDate >= fromDate;
          
          if (!isAfterOrEqual) {
            console.log(`Report date ${reportDate.toISOString()} is before ${fromDate.toISOString()}`);
          }
          return isAfterOrEqual;
        });
        console.log(`Date from filter: ${beforeCount} → ${filtered.length} reports`);
      } catch (error) {
        console.error('Error applying date from filter:', error);
      }
    }
    
    if (filters.dateTo) {
      console.log(`Filtering by date to: ${filters.dateTo}`);
      try {
        const toDate = new Date(filters.dateTo);
        // Set to end of day
        toDate.setHours(23, 59, 59, 999);
        const beforeCount = filtered.length;
        filtered = filtered.filter(r => {
          if (!r.date && !r.createdAt) {
            console.log(`Warning: Report missing date fields:`, r);
            return false;
          }
          
          const reportDate = new Date(r.date || r.createdAt);
          const isBeforeOrEqual = reportDate <= toDate;
          
          if (!isBeforeOrEqual) {
            console.log(`Report date ${reportDate.toISOString()} is after ${toDate.toISOString()}`);
          }
          return isBeforeOrEqual;
        });
        console.log(`Date to filter: ${beforeCount} → ${filtered.length} reports`);
      } catch (error) {
        console.error('Error applying date to filter:', error);
      }
    }
    
    // Log final filtered results
    if (filtered.length === 0) {
      console.log('No reports match the current filters');
    } else {
      console.log('Final filtered reports:', filtered.map(r => ({
        id: r.id,
        reportedBy: r.reportedBy,
        type: r.type,
        barangay: r.barangay,
        status: r.status
      })));
    }

    // Update filtered reports
    setFilteredReports(filtered);
    
    // Update statistics based on filtered reports
    const stats = {
      total: filtered.length,
      pending: filtered.filter(r => (r.status || '').toLowerCase() === 'pending').length,
      ongoing: filtered.filter(r => (r.status || '').toLowerCase() === 'ongoing').length,
      resolved: filtered.filter(r => (r.status || '').toLowerCase() === 'resolved').length,
      cancelled: filtered.filter(r => (r.status || '').toLowerCase() === 'cancelled').length
    };
    
    console.log('Updated stats:', stats);
    setStats(stats);
  }, [reports, search, selectedStatus, activeTab, filters]); // Added filters as dependency

  // Handle filter modal apply
  const handleApplyFilters = (newFilters) => {
    console.log('Received filters from modal:', newFilters);
    
    // Make sure we use consistent property names for filters
    const updatedFilters = {
      barangay: newFilters.barangay || '',
      // Use issueType internally but send 'type' to the backend
      issueType: newFilters.issueType || newFilters.type || '',
      user: newFilters.user || '',
      year: newFilters.year || '',
      month: newFilters.month || '',
      dateFrom: newFilters.dateFrom || '',
      dateTo: newFilters.dateTo || '',
      status: newFilters.status || '',
      // Always capture userDisplayName for proper filtering
      userDisplayName: newFilters.userDisplayName || ''
    };
    
    console.log('Updated filters state with userDisplayName:', updatedFilters);
    
    // Close the filter modal first
    setShowFilterModal(false);
    
    // Update the filters state for client-side filtering
    setFilters(updatedFilters);
    
    // Reset the selected status tab if the user sets a status in the filter modal
    if (updatedFilters.status && updatedFilters.status !== '') {
      setSelectedStatus(updatedFilters.status === 'all' ? 'all' : updatedFilters.status);
    }
    
    // Always load reports from server with the new filters
    // This ensures we get fresh data with server-side filtering applied
    loadReports();
  };

  // Clear filters but preserve time period
  const clearFilters = () => {
    console.log('Clearing all filters except time period');
    const currentTimePeriod = filters.timePeriod;
    setFilters({
      barangay: '',
      issueType: '',
      user: '',
      userDisplayName: '',
      year: '',
      month: '',
      dateFrom: '',
      dateTo: '',
      status: '',
      timePeriod: currentTimePeriod // Preserve the time period
    });
    setShowFilterModal(false);
    setSelectedStatus('all'); // Reset status selection
    console.log('Filters cleared, reloading reports');
    loadReports(); // Make sure to reload reports after clearing filters
  };

  // Update report status
  const updateReportStatus = async (reportId, newStatus, reason = '') => {
    try {
      const response = await fetch(`${BACKEND_URL}/report/report_statuses.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          report_id: reportId,
          new_status: newStatus,
          cancellation_reason: reason
        })
      });

      const data = await response.json();
      if (data.success) {
        await loadReports(); // Reload reports to get updated data
        const statusLabel = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);
        showToast(`Report status has been updated to ${statusLabel}`, 'success');
        return true;
      }
      throw new Error(data.message || 'Failed to update status');
    } catch (error) {
      console.error('Error updating report status:', error);
      showToast('Failed to update report status', 'error');
      return false;
    }
  };

  useEffect(() => {
    setFilters({
      barangay: '',
      issueType: '',
      user: '',
      userDisplayName: '',
      year: '',
      month: '',
      dateFrom: '',
      dateTo: '',
      status: ''
    });
    setSearch('');
    setSelectedStatus('all');
    loadReports();
  }, [navigate]);

  return (
    <DashboardLayout>
      {toastConfig.visible && (
        <Toast
          message={toastConfig.message}
          type={toastConfig.type}
          onClose={() => setToastConfig({ ...toastConfig, visible: false })}
        />
      )}
      <div className="reports-container">

        <div className="search-section">
          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder="Search by name, type, barangay, description, with image, or no image..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button 
                className="clear-search" 
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '16px'
                }}
              >
                ×
              </button>
            )}
          </div>
          <button
            className="filter-button"
            onClick={(e) => {
              e.preventDefault();
              setShowFilterModal(true);
            }}
            type="button"
          >
            <i className="fas fa-filter"></i> Filter
            {/* Only show filter indicator if there are actual filters (excluding time period) */}
            {(filters.barangay || filters.issueType || filters.user || filters.year || filters.month !== '' || filters.dateFrom || filters.dateTo || filters.status) && (
              <span style={{
                display: 'inline-block',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#fff',
                marginLeft: '5px',
                position: 'relative',
                top: '-5px'
              }}></span>
            )}
          </button>
          {/* Only show clear filters button if there are actual filters (excluding time period) */}
          {(filters.barangay || filters.issueType || filters.user || filters.year || filters.month !== '' || filters.dateFrom || filters.dateTo || filters.status) && (
            <button
              className="filter-button"
              style={{ backgroundColor: '#e53e3e' }}
              onClick={(e) => {
                e.preventDefault();
                clearFilters();
              }}
              type="button"
            >
              <i className="fas fa-times"></i> Clear Filters
            </button>
          )}
        </div>

        {/* Stats row at top where tab bar was */}
        <div className="stats-row top-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1.5rem', marginBottom: '20px' }}>
          {['total', 'pending', 'ongoing', 'resolved', 'cancelled'].map((key) => (
            <div key={key} style={{
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
              borderTop: `5px solid ${
                key === 'total' ? '#007bff' :
                key === 'pending' ? '#ffc107' :
                key === 'ongoing' ? '#6f42c1' :
                key === 'resolved' ? '#28a745' :
                '#dc3545'
              }`
            }}>
              <div style={{
                fontSize: '2rem',
                fontWeight: 'bold',
                color: key === 'total' ? '#007bff' :
                       key === 'pending' ? '#ffc107' :
                       key === 'ongoing' ? '#6f42c1' :
                       key === 'resolved' ? '#28a745' :
                       '#dc3545'
              }}>
                {stats[key]}
              </div>
              <div style={{ fontSize: '1rem', color: '#6c757d', marginTop: '5px' }}>
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </div>
            </div>
          ))}
        </div>
        
        {/* Active Filters Display - only show for actual filters */}
        {(filters.barangay || filters.issueType || filters.user || filters.year || filters.month !== '' || filters.dateFrom || filters.dateTo || (filters.status && filters.status !== 'all')) && (
          <div className="active-filters-container">
            <div className="active-filters-heading">
              <span>Active Filters:</span>
              <button 
                className="clear-filters-btn" 
                onClick={clearFilters}
              >
                Clear All Filters
              </button>
            </div>
            <div className="active-filters-tags">
              {filters.barangay && (
                <div className="filter-tag">Barangay: {filters.barangay}</div>
              )}
              {filters.issueType && (
                <div className="filter-tag">Issue Type: {filters.issueType}</div>
              )}
              {filters.user && (
                <div className="filter-tag">User: {filters.userDisplayName || filters.user}</div>
              )}
              {filters.year && (
                <div className="filter-tag">Year: {filters.year}</div>
              )}
              {filters.month !== '' && (
                <div className="filter-tag">Month: {new Date(0, parseInt(filters.month)).toLocaleString('en-US', { month: 'long' })}</div>
              )}
              {filters.dateFrom && (
                <div className="filter-tag">From: {filters.dateFrom}</div>
              )}
              {filters.dateTo && (
                <div className="filter-tag">To: {filters.dateTo}</div>
              )}
              {filters.status && filters.status !== 'all' && (
                <div className="filter-tag">Status: {filters.status}</div>
              )}
            </div>
          </div>
        )}

        <div className="tab-and-filter-container">
          <div className="tab-bar">
            <button
              className={`tab ${activeTab === 'quarantine' ? 'active' : ''}`}
              onClick={() => setActiveTab('quarantine')}
            >
              Quarantine Reports
            </button>
            <button
              className={`tab ${activeTab === 'system' ? 'active' : ''}`}
              onClick={() => setActiveTab('system')}
            >
              System Reports
            </button>
          </div>
          <StatusFilterBar
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            selectedPeriod={selectedPeriod}
            setSelectedPeriod={setSelectedPeriod}
            onPeriodChange={(period) => {
              setFilters(prev => ({
                ...prev,
                timePeriod: period
              }));
            }}
          />
        </div>

        <table className="reports-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Reported By</th>
              <th>Type</th>
              <th>Barangay</th>
              <th>Date</th>
              <th>Status</th>
              <th>Media</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.map((report) => (
              <tr key={report.id} onClick={() => setSelectedReport(report)} style={{ cursor: 'pointer' }}>
                <td>#{report.id}</td>
                <td>{report.reportedBy}</td>
                <td>{report.type}</td>
                <td>{report.barangay}</td>
                <td>
                  {report.date || report.created_at || report.timestamp ? 
                    (() => {
                      const d = new Date(report.date || report.created_at || (report.timestamp * 1000));
                      const datePart = d.toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      });
                      const timePart = d.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      });
                      return `${datePart} at ${timePart}`;
                    })()
                  : ''}
                </td>
                <td>
                  <span className={`status-badge ${report.status}`}>
                    {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                  </span>
                </td>
                <td>{report.media && report.media.length ? '📷 Image' : 'No image'}</td>
                <td>{report.description || report.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Filter Modal */}
        {showFilterModal && (
          <ReportsFilterModal
            show={showFilterModal}
            currentFilters={filters}
            onApply={handleApplyFilters}
            onClear={clearFilters}
            onClose={() => setShowFilterModal(false)}
          />
        )}

        {/* Report Details Modal */}
        {selectedReport && (
          <ReportModal
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
            onStatusUpdate={updateReportStatus}
            showToast={showToast}
            closeModal={() => setSelectedReport(null)}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;

