import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from './dashboard/Sidebar';
import Header from './dashboard/Header';
import WelcomeSection from './dashboard/WelcomeSection';
import StatsGrid from './dashboard/StatsGrid';
import DashboardGrid from './dashboard/DashboardGrid';
import { fetchUsers, fetchTipsStats, fetchReports } from '../utils/apiUtils';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState({
    userCount: 0,
    farmCount: 0,
    tipsPublished: 0,
    tipsDrafts: 0,
    reports: {
      total: 0,
      resolved: 0,
      ongoing: 0,
      pending: 0,
      cancelled: 0
    }
  });

  useEffect(() => {
    // Check authentication
    const userDataRaw = localStorage.getItem('user_data');
    let parsedUserData = null;
    try {
      parsedUserData = JSON.parse(userDataRaw);
      setUserData(parsedUserData);
    } catch (e) {
      console.error('Error parsing user data:', e);
      navigate('/login');
      return;
    }

    if (!parsedUserData || typeof parsedUserData.role === 'undefined' || Number(parsedUserData.role) !== 1) {
      navigate('/login');
      return;
    }

    // Fetch all stats
    fetchStats();
  }, [navigate]);

  const fetchStats = async () => {
    try {
      // Fetch user count using utility function
      const users = await fetchUsers();
      const farmerCount = users.filter(user => user.role != 1).length;
      setStats(prev => ({
        ...prev,
        userCount: users.length,
        farmCount: farmerCount
      }));

      // Fetch tips stats using utility function
      const tipsData = await fetchTipsStats();
      setStats(prev => ({
        ...prev,
        tipsPublished: tipsData.published,
        tipsDrafts: tipsData.drafts
      }));

      // Fetch reports stats using utility function
      const reports = await fetchReports();
      setStats(prev => ({
        ...prev,
        reports: {
          total: reports.length,
          resolved: reports.filter(r => r.status === 'resolved').length,
          ongoing: reports.filter(r => r.status === 'ongoing').length,
          pending: reports.filter(r => r.status === 'pending').length,
          cancelled: reports.filter(r => r.status === 'cancelled').length
        }
      }));
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Set default values on error
      setStats(prev => ({
        ...prev,
        userCount: 0,
        farmCount: 0,
        tipsPublished: 0,
        tipsDrafts: 0,
        reports: {
          total: 0,
          resolved: 0,
          ongoing: 0,
          pending: 0,
          cancelled: 0
        }
      }));
    }
  };

  const handleLogout = () => {
    const confirmed = window.confirm("Are you sure you want to logout?");
    if (confirmed) {
      localStorage.removeItem('user_data');
      navigate('/login');
    }
  };

  if (!userData) {
    return null; // or a loading spinner
  }

  return (
    <div className="app-container">
      <Sidebar onLogout={handleLogout} />
      <main className="main-content">
        <Header userData={userData} />
        <div className="page-content">          <WelcomeSection userName={userData.firstname} />
          <StatsGrid stats={stats} />
          <DashboardGrid />
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
