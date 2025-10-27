import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchUsers, fetchTipsStats, fetchReports } from '../../utils/apiUtils';

const StatsGrid = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    users: 0,
    farms: 0,
    tips: 0,
    reports: 0,
    resolved: 0,
    ongoing: 0,
    pending: 0,
    cancelled: 0,
  });

  useEffect(() => {
  const loadStats = async () => {
    try {
      // Fetch users count using utility function
      const users = await fetchUsers();
      // Get the total number of users (excluding admin, role != 1)
      const totalUsers = users.filter(user => user.role != 1).length;
      
      setStats(prev => ({
        ...prev,
        users: totalUsers
      }));

      // Fetch farm count
      const farmsResponse = await fetch('https://harvesttogo.is-great.org/back/get/fetch_farm.php');
      const farmsData = await farmsResponse.json();
      setStats(prev => ({ ...prev, farms: farmsData.farm_count || 0 }));

      // Fetch tips stats using utility function
      const tipsData = await fetchTipsStats();
      setStats(prev => ({ ...prev, tips: tipsData.published }));

      // Fetch reports stats using utility function
      const reports = await fetchReports();
      if (Array.isArray(reports)) {
        
        // Process reports with normalized status values
        const normalizedReports = reports.map(report => ({
          ...report,
          status: (report.status || '').toLowerCase()
        }));

        // Calculate report statistics
        const reportStats = {
          total: normalizedReports.length,
          resolved: normalizedReports.filter(r => r.status === 'resolved').length,
          ongoing: normalizedReports.filter(r => r.status === 'ongoing').length,
          pending: normalizedReports.filter(r => r.status === 'pending').length,
          cancelled: normalizedReports.filter(r => r.status === 'cancelled').length
        };

        // Update state with normalized values
        setStats(prev => ({
          ...prev,
          reports: reportStats.total,
          resolved: reportStats.resolved,
          ongoing: reportStats.ongoing,
          pending: reportStats.pending,
          cancelled: reportStats.cancelled,
        }));
      }
    } catch (error) {
      console.error('Error loading stats:', error);
      // Keep default values on error
    }
  };

  loadStats();

  // Poll for updates every 15 seconds
  const intervalId = setInterval(loadStats, 15000);
  return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="stats-grid">
      <div className="stat-card" onClick={() => navigate('/users')} style={{ cursor: 'pointer' }}>
        <div className="stat-icon">
          <i className="fas fa-users"></i>
        </div>
        <div className="stat-value">{stats.users}</div>
        <div className="stat-label">Total Users</div>
      </div>

      <div className="stat-card" onClick={() => navigate('/statistics')} style={{ cursor: 'pointer' }}>
        <div className="stat-icon">
          <i className="fas fa-tractor"></i>
        </div>
        <div className="stat-value">{stats.farms}</div>
        <div className="stat-label">Total Farms</div>
      </div>

      <div className="stat-card" onClick={() => navigate('/tips')} style={{ cursor: 'pointer' }}>
        <div className="stat-icon">
          <i className="fas fa-lightbulb"></i>
        </div>
        <div className="stat-value">{stats.tips}</div>
        <div className="stat-label">Tips Published</div>
      </div>

      <div className="stat-card" onClick={() => navigate('/reports')} style={{ cursor: 'pointer' }}>
        <div className="stat-icon">
          <i className="fas fa-flag"></i>
        </div>
        <div className="stat-value">{stats.reports}</div>
        <div className="stat-label">Total Reports</div>
        <div className="stat-details">
          <div className="stat-line">Resolved: {stats.resolved} | Ongoing: {stats.ongoing}</div>
          <div className="stat-line">Pending: {stats.pending} | Cancelled: {stats.cancelled}</div>
        </div>
      </div>
    </div>
  );
};

export default StatsGrid;
