import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../dashboard/Sidebar';
import Header from '../dashboard/Header';

const DashboardLayout = ({ children }) => {
  const navigate = useNavigate();
  const [showSidebar, setShowSidebar] = useState(true);
  const userData = JSON.parse(localStorage.getItem('user_data'));

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('user_data');
      navigate('/login');
    }
  };

  const toggleSidebar = () => {
    setShowSidebar(!showSidebar);
  };

  return (
    <div className="dashboard-container">
      <Sidebar onLogout={handleLogout} />
      <div className="main-content">
        <Header onMenuClick={toggleSidebar} userData={userData} />
        <main className="content-area">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
