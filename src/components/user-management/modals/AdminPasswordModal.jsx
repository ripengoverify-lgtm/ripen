import { useState, useEffect } from 'react';

const AdminPasswordModal = ({ onConfirm, onClose, error: parentError }) => {
  const [error, setError] = useState('');
  const [loggedInAdmin, setLoggedInAdmin] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Fetch the currently logged-in admin from backend (session-based)
  useEffect(() => {
    const fetchLoggedInAdmin = async () => {
      try {
        // This endpoint returns the current_user based on session
        const res = await fetch('https://harvesttogo.is-great.org/back/get/get_users.php', {
          credentials: 'include'
        });
        const data = await res.json();
        if (data.current_user) {
          setLoggedInAdmin(data.current_user);
          console.log('Logged in admin:', data.current_user);
        } else {
          setLoggedInAdmin(null);
          // Don't set error immediately - wait for user to try submitting
        }
      } catch (e) {
        setLoggedInAdmin(null);
        // Don't set error immediately - wait for user to try submitting
      }
    };
    fetchLoggedInAdmin();
  }, []);

  const verifyAdminPassword = async (password) => {
    const formData = new FormData();
    formData.append('password', password.trim()); // Trim whitespace
    console.log('Password length:', password.length);
    
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/verify_admin.php', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      
      const data = await response.json();
      console.log('Server response:', data);
      
      if (data.authenticated === false && data.message) {
        setError(data.message);
      }
      
      return data.authenticated === true;
    } catch (err) {
      console.error("Error verifying password:", err);
      setError("Connection error. Please try again.");
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    const password = e.target.password.value;
    if (!password) {
      setError('Password is required');
      return;
    }
    
    // Let the backend verify_admin.php handle authentication
    // The logged-in check will be done server-side
    const isAuthenticated = await verifyAdminPassword(password);
    if (isAuthenticated) {
      onConfirm(password);
    } else {
      // Only show generic error if backend didn't provide a message
      if (!error) setError('Invalid password. Please try again.');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="admin-password-modal">
        <div className="modal-header">
          <div className="header-content">
            <div className="header-icon">
              <i className="fas fa-shield-alt"></i>
            </div>
            <div className="header-text">
              <h2 className="modal-title">Admin Verification</h2>
            </div>
          </div>
        </div>
        
        <div className="modal-body">
          <button className="back-button" onClick={onClose}>
            <i className="fas fa-arrow-left"></i> Back
          </button>
          
          <div className="verification-prompt">
            <p>Security verification required to proceed</p>
            <p>Please enter your password to continue:</p>
          </div>
          
          {loggedInAdmin && (
            <div className="admin-info">
              <div className="admin-avatar">
                <i className="fas fa-user-shield"></i>
              </div>
              <div className="admin-details">
                <div className="admin-label">Logged in as:</div>
                <div className="admin-name">{loggedInAdmin.firstname} {loggedInAdmin.lastname}</div>
                <div className="admin-email">({loggedInAdmin.email})</div>
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="password-form">
            <div className="input-container">
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  className="password-input"
                  placeholder="Admin Password"
                  autoFocus
                />
                <button 
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>
            
            <button 
              type="submit" 
              className="verify-button"
            >
              <i className="fas fa-lock"></i>
              Verify
            </button>
            
            {(error || parentError) && (
              <div className="error-message">
                <i className="fas fa-exclamation-triangle"></i>
                <span>{error || parentError}</span>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminPasswordModal;
