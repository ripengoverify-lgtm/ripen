import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchStatistics, fetchUsers, fetchTipsData } from '../../utils/apiUtils';

const DashboardGrid = () => {
  const navigate = useNavigate();
  const [barangayRankings, setBarangayRankings] = useState([]);
  const [farmerRankings, setFarmerRankings] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [latestTip, setLatestTip] = useState(null);
  const [outdatedTip, setOutdatedTip] = useState(null);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalReports, setTotalReports] = useState(0);

  useEffect(() => {
    fetchBarangayRankings();
    fetchFarmerRankings();
    fetchRecentUsers();
    fetchLatestTip();
    fetchOutdatedTip();
    fetchTotalUsers();
    fetchTotalReports();
  }, []);

  // 1. Top Barangay Harvest Rankings
  const fetchBarangayRankings = async () => {
    try {
      const currentYear = new Date().getFullYear();
      const response = await fetch(`https://harvesttogo.is-great.org/back/get/get_userharvest_enhanced.php?year=${currentYear}`);
      const data = await response.json();
      
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        // Process and aggregate data by barangay
        const barangayStats = {};
        data.data.forEach((harvest) => {
          const { barangay, total_weight } = harvest;
          if (!barangay) return;
          if (!barangayStats[barangay]) {
            barangayStats[barangay] = {
              barangay,
              totalHarvest: 0
            };
          }
          if (total_weight && parseFloat(total_weight) > 0) {
            barangayStats[barangay].totalHarvest += parseFloat(total_weight);
          }
        });
        
        // Convert to array, sort by total harvest, and take top 3
        const topBarangays = Object.values(barangayStats)
          .filter(stat => stat.totalHarvest > 0)
          .sort((a, b) => b.totalHarvest - a.totalHarvest)
          .slice(0, 3)
          .map((item, index) => ({
            rank: index + 1,
            barangay: item.barangay,
            total_harvest: Math.round(item.totalHarvest * 100) / 100 // Round to 2 decimal places
          }));
        setBarangayRankings(topBarangays);
      } else {
        setBarangayRankings([]);
      }
    } catch (error) {
      setBarangayRankings([]);
      console.error('Error fetching barangay stats:', error);
    }
  };

  // 2. Top Farmer Performance
  const fetchFarmerRankings = async () => {
    try {
      const currentYear = new Date().getFullYear();
      const response = await fetch(`https://harvesttogo.is-great.org/back/get/get_userharvest_enhanced.php?year=${currentYear}`);
      const data = await response.json();
      
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        // Fetch users to get farmer names
        const users = await fetchUsers();
        
        // Process and aggregate data by farmer (user_id)
        const farmerStats = {};
        data.data.forEach((harvest) => {
          const { user_id, total_weight } = harvest;
          if (!user_id) return;
          if (!farmerStats[user_id]) {
            farmerStats[user_id] = {
              user_id,
              totalHarvest: 0
            };
          }
          if (total_weight && parseFloat(total_weight) > 0) {
            farmerStats[user_id].totalHarvest += parseFloat(total_weight);
          }
        });
        
        // Convert to array, add farmer names, sort by total harvest, and take top 3
        const topFarmers = Object.values(farmerStats)
          .filter(stat => stat.totalHarvest > 0)
          .map(stat => {
            const user = users.find(u => u.user_id == stat.user_id || u.id == stat.user_id);
            return {
              ...stat,
              farmer_name: user ? `${user.firstname || ''} ${user.lastname || ''}`.trim() : 'Unknown Farmer'
            };
          })
          .sort((a, b) => b.totalHarvest - a.totalHarvest)
          .slice(0, 3)
          .map((item, index) => ({
            rank: index + 1,
            farmer_name: item.farmer_name,
            harvest_kg: Math.round(item.totalHarvest * 100) / 100 // Round to 2 decimal places
          }));
        setFarmerRankings(topFarmers);
      } else {
        setFarmerRankings([]);
      }
    } catch (error) {
      setFarmerRankings([]);
      console.error('Error fetching farmer stats:', error);
    }
  };

  // 3. Recent User Activity
  const fetchRecentUsers = async () => {
    try {
      const users = await fetchUsers();
      
      // Show all non-admin users (role != 1)
      const filteredUsers = users.filter(user => user.role != 1);
      
      const sortedUsers = filteredUsers
        .sort((a, b) => {
          const idA = Number(a.user_id || a.id);
          const idB = Number(b.user_id || b.id);
          return idB - idA;
        })
        .slice(0, 3);
      
      setRecentUsers(sortedUsers);
    } catch (error) {
      setRecentUsers([]);
      console.error('Error fetching recent users:', error);
    }
  };

  // 4. Latest Content
  const fetchLatestTip = async () => {
    try {
      const data = await fetchTipsData('status=published');
      
      if (data.status === 'success' && Array.isArray(data.tips) && data.tips.length > 0) {
        // Sort by created_at descending, pick the latest
        const sorted = data.tips.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setLatestTip(sorted[0]);
      } else {
        setLatestTip(null);
      }
    } catch (error) {
      setLatestTip(null);
      console.error('Error fetching latest tip:', error);
    }
  };

  // 5. Outdated Tip (published more than 1 year ago)
  const fetchOutdatedTip = async () => {
    try {
      const data = await fetchTipsData('status=published');
      if (data.status === 'success' && Array.isArray(data.tips) && data.tips.length > 0) {
        // Outdated = oldest tip (smallest created_at)
        const sorted = data.tips.slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        setOutdatedTip(sorted[0]);
      } else {
        setOutdatedTip(null);
      }
    } catch (error) {
      setOutdatedTip(null);
      console.error('Error fetching outdated tip:', error);
    }
  };

  // Fetch total number of users
  const fetchTotalUsers = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/get/get_users.php');
      const data = await response.json();
      if (data.success) {
        setTotalUsers(data.users?.length || 0);
      }
    } catch (error) {
      console.error('Error fetching total users:', error);
      setTotalUsers(0);
    }
  };

  // Fetch total number of reports
  const fetchTotalReports = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/report/fetch_reports.php');
      const data = await response.json();
      if (data.success && Array.isArray(data.reports)) {
        setTotalReports(data.reports.length);
      }
    } catch (error) {
      console.error('Error fetching total reports:', error);
      setTotalReports(0);
    }
  };

  const userData = JSON.parse(localStorage.getItem('user_data') || '{}');

  return (
    <>
      <div className="dashboard-grid">
        {/* Top Barangay Harvest Rankings */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-chart-bar"></i>
              Barangay Harvest Rankings
            </h3>
          </div>
          <div className="card-subtitle">
            Top performing barangays by total harvest
          </div>
          <div className="card-content">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Barangay</th>
                  <th>Total Harvest</th>
                </tr>
              </thead>
              <tbody>
                {barangayRankings.length > 0 ? (
                  barangayRankings.map((row) => (
                    <tr key={row.barangay}>
                      <td>#{row.rank || 'N/A'}</td>
                      <td>{row.barangay || 'N/A'}</td>
                      <td>{row.total_harvest || 0} kg</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="no-data-message">
                      No harvest data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div onClick={() => navigate('/statistics')} className="view-all-link" style={{ cursor: 'pointer' }}>
            View All Rankings <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Top Farmer Performance */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-user-friends"></i>
              Farmer Harvest Rankings
            </h3>
          </div>
          <div className="card-subtitle">
            Top performing farmers by total harvest
          </div>
          <div className="card-content">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Farmer</th>
                  <th>Total Harvest</th>
                </tr>
              </thead>
              <tbody>
                {farmerRankings.length > 0 ? (
                  farmerRankings.map((row, idx) => (
                    <tr key={`${row.farmer_name}-${idx}`}>
                      <td>#{row.rank || 'N/A'}</td>
                      <td>{row.farmer_name || 'N/A'}</td>
                      <td>{row.harvest_kg || 0} kg</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="no-data-message">
                      No farmer data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div onClick={() => navigate('/statistics')} className="view-all-link" style={{ cursor: 'pointer' }}>
            View All Farmers <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Recent User Activity */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-history"></i>
              Recent User Activity
            </h3>
          </div>
          <div className="card-content">
            {recentUsers.length > 0 ? (
              recentUsers.map((user) => (
                <div className="activity-item" key={user.user_id || user.id}>
                  <div className="activity-avatar">
                    <i className="fas fa-user"></i>
                  </div>
                  <div className="activity-details">
                    <div className="activity-text">
                      <strong>
                        {(user.firstname || user.firstName || '') + ' ' + (user.lastname || user.lastName || '')}
                      </strong>
                      <br />
                      <span style={{ fontSize: '0.95em', color: '#555' }}>
                        {user.email || ''}
                      </span>
                    </div>
                    {/* Optionally show last_login if available */}
                    {user.last_login && (
                      <div className="activity-time">{user.last_login}</div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="activity-item">
                <div className="activity-avatar">
                  <i className="fas fa-user"></i>
                </div>
                <div className="activity-details">
                  <div className="activity-text">No users found.</div>
                </div>
              </div>
            )}
          </div>
          <div onClick={() => navigate('/users')} className="view-all-link" style={{ cursor: 'pointer' }}>
            Manage All Users <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Latest Content */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-file-alt"></i>
              Latest Content
            </h3>
          </div>
          <div className="card-content">
            {latestTip ? (
              <div className="content-item">
                <div className="content-icon">
                  <i className="fas fa-lightbulb"></i>
                </div>
                <div className="content-details">
                  <div className="content-text">
                    <strong>{latestTip.title ? latestTip.title : 'Untitled Tip'}</strong>
                    <br />
                    <span style={{ fontSize: '0.95em', color: '#555' }}>
                      by {latestTip.author_name ? latestTip.author_name : 'Admin'}
                      <span style={{ marginLeft: 8 }}>
                        {latestTip.created_at ? new Date(latestTip.created_at).toLocaleString() : ''}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="content-item">
                <div className="content-icon">
                  <i className="fas fa-lightbulb"></i>
                </div>
                <div className="content-details">
                  <div className="content-text">No tips found.</div>
                </div>
              </div>
            )}
          </div>
          <div onClick={() => navigate('/tips')} className="view-all-link" style={{ cursor: 'pointer' }}>
            Manage Tips & Guides <i className="fas fa-arrow-right"></i>
          </div>
        </div>

        {/* Outdated Tip */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-exclamation-triangle"></i>
              Outdated Tip
            </h3>
          </div>
          <div className="card-content">
            {outdatedTip ? (
              <div className="content-item">
                <div className="content-icon">
                  <i className="fas fa-lightbulb"></i>
                </div>
                <div className="content-details">
                  <div className="content-text">
                    <strong>{outdatedTip.title ? outdatedTip.title : 'Untitled Tip'}</strong>
                    <br />
                    <span style={{ fontSize: '0.95em', color: '#555' }}>
                      by {outdatedTip.author_name ? outdatedTip.author_name : 'Admin'}
                      <span style={{ marginLeft: 8 }}>
                        {outdatedTip.created_at ? new Date(outdatedTip.created_at).toLocaleString() : ''}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="content-item">
                <div className="content-icon">
                  <i className="fas fa-lightbulb"></i>
                </div>
                <div className="content-details">
                  <div className="content-text">No outdated tips found.</div>
                </div>
              </div>
            )}
          </div>
          <div onClick={() => navigate('/tips')} className="view-all-link" style={{ cursor: 'pointer' }}>
            Manage Tips & Guides <i className="fas fa-arrow-right"></i>
          </div>
        </div>
      </div>
    </>
  );
};

export default DashboardGrid;
