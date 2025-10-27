import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Header.css';

const Header = ({ userData }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/dashboard':
        return 'Dashboard';
      case '/users':
        return 'User Management';
      case '/tips':
        return 'Tips & Guides';
      case '/monitor':
        return 'Distribution Monitor';
      case '/statistics':
        return 'Statistics';
      case '/reports':
        return 'Reports';
      case '/profile':
        return 'My Profile';
      default:
        return 'Dashboard';
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      // Clear user data from localStorage
      localStorage.removeItem('userData');
      // Navigate to login
      navigate('/login');
    }
  };

  return (
    <header className="header">
      <div className="header-left">
        <h1>{getPageTitle()}</h1>
      </div>
      <div className="header-right">
        <div className="user-profile" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          <div className="user-info">
            <div className="user-name">
              {userData?.firstname && userData?.lastname
                ? `${userData.firstname} ${userData.lastname}`
                : userData?.email || 'User'}
            </div>
            <div className="user-role">
              {userData?.role === 1 ? 'Administrator' : 'User'}
            </div>
          </div>
          <div className="user-avatar">
            <span>
              {userData?.firstname
                ? userData.firstname.charAt(0).toUpperCase()
                : 'U'}
            </span>
          </div>
          {isMenuOpen && (
            <div className="profile-menu">
              <Link to="/profile" className="menu-item" onClick={() => setIsMenuOpen(false)}>
                <i className="fas fa-user"></i>
                My Profile
              </Link>
              <button className="menu-item" onClick={handleLogout}>
                <i className="fas fa-sign-out-alt"></i>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
