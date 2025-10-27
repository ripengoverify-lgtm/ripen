import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layout/DashboardLayout';
import BarangayStats from './BarangayStats';
import FarmerStats from './FarmerStats';
import ReportsStats from './ReportsStats';
import { MonitorStats } from '../monitor/MonitorPage.jsx';
import SupportTypeTable from './SupportTypeTable.jsx';
import ShotStatistics from './ShotStatistics';
import './css/Statistics.css';

const StatisticsPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('harvest');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if user is logged in
    const userData = localStorage.getItem('user_data');
    if (!userData) {
      navigate('/login');
    }
  }, [navigate]);

  const renderContent = () => {
    if (isLoading) {
      return <div className="loading">Loading...</div>;
    }
    switch (activeTab) {
      case 'harvest':
        // Show both tables in one tab, with shared search
        return (
          <div className="harvest-tables-combined" style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 40,
            maxWidth: '100%',
            margin: '0 auto'
          }}>
            <BarangayStats />
            <FarmerStats />
          </div>
        );
      case 'statistics':
        // Show all statistics in one tab
        return (
          <div className="statistics-tables-combined" style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
            <ShotStatistics />
            <ReportsStats />
            <MonitorStats />
          </div>
        );
      default:
        return <BarangayStats />;
    }
  };

  return (
    <DashboardLayout>
        <div className="statistics-content-wrapper" style={{ 
          width: '100%', 
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 40px'
        }}>
          <div className="tab-bar">
            <button
              className={`tab ${activeTab === 'harvest' ? 'active' : ''}`}
              onClick={() => setActiveTab('harvest')}
            >
              Harvest Rankings
            </button>
            <button
              className={`tab ${activeTab === 'statistics' ? 'active' : ''}`}
              onClick={() => setActiveTab('statistics')}
            >
              Statistics
            </button>

          </div>

          <div className="tab-content">
            {renderContent()}
          </div>
        </div>
    </DashboardLayout>
  );
};

export default StatisticsPage;
