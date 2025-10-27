import { Link, useLocation } from 'react-router-dom';
import logo from '../../assets/logo2.png';

const Sidebar = ({ onLogout }) => {
  const location = useLocation();
  const menuItems = [
    { path: '/dashboard', icon: 'fas fa-home', label: 'Dashboard' },
    { path: '/users', icon: 'fas fa-users', label: 'User Management' },
    { path: '/tips', icon: 'fas fa-lightbulb', label: 'Tips & Guides' },
    { path: '/monitor', icon: 'fas fa-box', label: 'Distribution Monitor' },
    { path: '/statistics', icon: 'fas fa-chart-bar', label: 'Statistics' },
    { path: '/reports', icon: 'fas fa-flag', label: 'Reports' } // Updated path
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Link to="/dashboard" className="logo-link">
          <img src={logo} alt="RIPEN-GO Logo" className="logo-image" />
          <span className="logo-text">Harvest To Go</span>
        </Link>
      </div>
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <i className={item.icon}></i>
            <span>{item.label}</span>
          </Link>
        ))}
        <button className="nav-item logout-button" onClick={onLogout}>
          <i className="fas fa-sign-out-alt"></i>
          <span>Logout</span>
        </button>
      </nav>
    </aside>
  );
};

export default Sidebar;
