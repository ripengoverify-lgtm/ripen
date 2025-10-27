import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DashboardLayout from '../layout/DashboardLayout';
import AdminPasswordModal from '../user-management/modals/AdminPasswordModal';
import './Profile.css';


const ProfilePage = () => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [pendingUpdateData, setPendingUpdateData] = useState(null);
  const [barangays, setBarangays] = useState([]);
  const [originalEmail, setOriginalEmail] = useState('');
  const [emailChanged, setEmailChanged] = useState(false);
  const [showEmailVerifyModal, setShowEmailVerifyModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    email: '',
    mobile_number: '',
    barangay: '',
    city: '',
    province: '',
    barangay_id: '',
    password: '',
    confirmPassword: ''
  });

  // Fetch barangays on mount
  useEffect(() => {
    fetchBarangays();
    loadUserData();
  }, []);

  const fetchBarangays = async () => {
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php');
      const result = await response.json();
      if (result.success && result.data) {
        setBarangays(result.data);
      }
    } catch (error) {
      console.error('Error fetching barangays:', error);
    }
  };

  const loadUserData = async () => {
    setLoading(true);
    try {
      // Get user_id from localStorage
      const storedUserData = localStorage.getItem('user_data');
      if (!storedUserData) {
        toast.error('Please log in again');
        return;
      }
      
      const { user_id } = JSON.parse(storedUserData);
      
      const response = await fetch(`https://harvesttogo.is-great.org/back/get/get_users.php?user_id=${user_id}`, {
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      
      const result = await response.json();
      const data = result.user; // Flutter expects { user: {...} }
      
      if (data) {
        setUserData(data);
        setOriginalEmail(data.email || '');
        setFormData({
          user_id: data.id,
          firstname: data.firstname || '',
          lastname: data.lastname || '',
          email: data.email || '',
          mobile_number: data.mobile_number || '',
          barangay_id: data.barangay_id || '',
          city: data.city || '',
          province: data.province || 'Cavite',
          password: '',
          confirmPassword: ''
        });
      } else {
        toast.error('Failed to load user data');
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
      toast.error('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Check if email changed (only for admin)
    if (name === 'email' && userData?.role === 1) {
      setEmailChanged(value !== originalEmail);
    }
    
    // Auto-fill city and province when barangay_id changes
    if (name === 'barangay_id') {
      const selectedBarangay = barangays.find(b => b.id === parseInt(value));
      if (selectedBarangay) {
        setFormData(prev => ({
          ...prev,
          barangay_id: value,
          city: selectedBarangay.city,
          province: selectedBarangay.province
        }));
        return;
      }
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check password match if changing password
    if (formData.password || formData.confirmPassword) {
      if (!formData.password || !formData.confirmPassword) {
        toast.error('Please fill in both password fields');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
      if (formData.password.length < 8) {
        toast.error('Password must be at least 8 characters long');
        return;
      }
    }

    const updatedData = {
      user_id: formData.user_id,
      firstname: formData.firstname,
      lastname: formData.lastname,
      email: formData.email,
      mobile_number: formData.mobile_number,
      barangay_id: parseInt(formData.barangay_id)
    };
    
    // Only include new_password if user wants to change it
    if (formData.password && formData.password.trim()) {
      updatedData.new_password = formData.password;
    }

    // If admin changed email, require email verification first
    if (emailChanged && userData?.role === 1) {
      setPendingUpdateData(updatedData);
      await sendVerificationCode();
      setShowEmailVerifyModal(true);
    } else {
      // No email change, proceed with normal admin password verification
      setPendingUpdateData(updatedData);
      setShowVerifyModal(true);
    }
  };

  const sendVerificationCode = async () => {
    setLoading(true);
    try {
      console.log('Sending verification code to:', formData.email);
      
      const response = await fetch('https://harvesttogo.is-great.org/back/send_verification.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: formData.email,
          is_email_change: true  // Tell backend this is an email change, not registration
        })
      });
      
      const data = await response.json();
      console.log('Verification response:', data);
      
      if (data.success || data.status === 'success') {
        toast.success('Verification code sent to ' + formData.email + '. Check your inbox and spam folder!');
      } else {
        toast.error(data.message || 'Failed to send verification code');
        console.error('Backend error:', data);
      }
    } catch (error) {
      console.error('Error sending verification code:', error);
      toast.error('Network error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailCode = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/verify_email_code.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          code: verificationCode
        })
      });
      const data = await response.json();
      
      if (data.status === 'success' || data.verified === true || data.valid === true) {
        setShowEmailVerifyModal(false);
        setShowPasswordModal(true);
        toast.success('Email verified! Please enter your password to confirm');
      } else {
        toast.error(data.message || 'Invalid verification code');
      }
    } catch (error) {
      console.error('Error verifying code:', error);
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordConfirm = async () => {
    if (!adminPassword) {
      toast.error('Please enter your password');
      return;
    }
    
    setLoading(true);
    try {
      // Verify password first
      const verifyResponse = await fetch('https://harvesttogo.is-great.org/back/login.php', {
        method: 'POST',
        body: new URLSearchParams({
          email: originalEmail,
          password: adminPassword
        })
      });
      const verifyData = await verifyResponse.json();
      
      if (verifyData.status !== 'success') {
        toast.error('Incorrect password');
        setLoading(false);
        return;
      }
      
      // Password correct, proceed with update
      await handleVerifiedUpdate(adminPassword);
    } catch (error) {
      console.error('Error verifying password:', error);
      toast.error('Network error');
      setLoading(false);
    }
  };

  // Called after admin password verified in modal
  const handleVerifiedUpdate = async (password) => {
    if (!pendingUpdateData) return;
    setShowVerifyModal(false);
    setShowPasswordModal(false);
    setLoading(true);

    // Attach admin password and email_verified flag for server-side verification
    const payload = { 
      ...pendingUpdateData, 
      admin_password: password,
      // Mark as verified if email was changed and verified
      email_verified: emailChanged ? 1 : pendingUpdateData.email_verified,
      status: emailChanged ? 'verified' : pendingUpdateData.status
    };

    try {
      const response = await fetch('https://harvesttogo.is-great.org/back/edit/edit_user.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      });
      const data = await response.json();
      if (data.status === 'success') {
        // Update localStorage with new user data
        const storedUserData = localStorage.getItem('user_data');
        if (storedUserData) {
          const parsedData = JSON.parse(storedUserData);
          const updatedData = {
            ...parsedData,
            firstname: payload.firstname || parsedData.firstname,
            lastname: payload.lastname || parsedData.lastname,
            email: payload.email || parsedData.email,
            mobile_number: payload.mobile_number || parsedData.mobile_number,
            barangay_id: payload.barangay_id || parsedData.barangay_id,
            city: payload.city || parsedData.city,
            province: payload.province || parsedData.province,
            // If email was changed and verified, mark as verified
            email_verified: emailChanged ? 1 : parsedData.email_verified,
            status: emailChanged ? 'verified' : parsedData.status
          };
          localStorage.setItem('user_data', JSON.stringify(updatedData));
        }
        
        await loadUserData();
        setIsEditing(false);
        setEmailChanged(false);
        setVerificationCode('');
        setAdminPassword('');
        // Clear password fields after successful update
        setFormData(prev => ({
          ...prev,
          password: '',
          confirmPassword: ''
        }));
        toast.success('Profile updated successfully', { position: 'top-right' });
      } else {
        toast.error(data.message || 'Failed to update profile');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      toast.error('Error connecting to server');
    } finally {
      setLoading(false);
      setPendingUpdateData(null);
    }
  };

  if (loading && !userData) {
    return (
      <DashboardLayout>
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!userData) {
    return (
      <DashboardLayout>
        <div className="alert alert-warning">
          User data could not be loaded. Please try again later.
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="admin-profile">
        <h1>Admin Profile</h1>
        {isEditing ? (
          <form onSubmit={handleSubmit} className="edit-profile-form">
            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-user"></i>
              </div>
              <div className="field-content">
                <label>First Name</label>
                <input
                  type="text"
                  name="firstname"
                  value={formData.firstname}
                  onChange={handleChange}
                  placeholder="Enter first name"
                  required
                />
                <div className="char-count">{formData.firstname.length}/15</div>
              </div>
            </div>

            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-user"></i>
              </div>
              <div className="field-content">
                <label>Last Name</label>
                <input
                  type="text"
                  name="lastname"
                  value={formData.lastname}
                  onChange={handleChange}
                  placeholder="Enter last name"
                  required
                />
                <div className="char-count">{formData.lastname.length}/15</div>
              </div>
            </div>

            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-envelope"></i>
              </div>
              <div className="field-content">
                <label>Email {userData?.role !== 1 && <span style={{color: '#999', fontSize: '12px'}}>(Cannot be changed)</span>}</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter email"
                  required
                  readOnly={userData?.role !== 1}
                  style={userData?.role !== 1 ? {backgroundColor: '#f5f5f5', cursor: 'not-allowed'} : {}}
                />
                {emailChanged && userData?.role === 1 && (
                  <div style={{color: '#ff9800', fontSize: '12px', marginTop: '4px'}}>
                    Email verification will be required
                  </div>
                )}
              </div>
            </div>

            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-phone"></i>
              </div>
              <div className="field-content">
                <label>Mobile Number</label>
                <input
                  type="tel"
                  name="mobile_number"
                  value={formData.mobile_number}
                  onChange={handleChange}
                  pattern="[0-9]{11}"
                  placeholder="Enter mobile number"
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-map-marker-alt"></i>
              </div>
              <div className="field-content">
                <label>Barangay</label>
                <select
                  name="barangay_id"
                  value={formData.barangay_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Barangay</option>
                  {barangays.map(brgy => (
                    <option key={brgy.id} value={brgy.id}>
                      {brgy.barangay_name} ({brgy.city}, {brgy.province})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-lock"></i>
              </div>
              <div className="field-content">
                <label>New Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Leave blank if unchanged"
                />
              </div>
            </div>

            <div className="form-field">
              <div className="field-icon">
                <i className="fas fa-lock"></i>
              </div>
              <div className="field-content">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Leave blank if unchanged"
                />
              </div>
            </div>

            <div className="form-actions">
              <button 
                type="button" 
                className="cancel-btn" 
                onClick={() => {
                  setIsEditing(false);
                  // Clear password fields when canceling
                  setFormData(prev => ({
                    ...prev,
                    password: '',
                    confirmPassword: ''
                  }));
                }}
                disabled={loading}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="save-btn"
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
  ) : (
          <div className="profile-view">
            <div className="info-grid">
              <div className="info-item">
                <i className="fas fa-user icon"></i>
                <div className="info-content">
                  <label>Name:</label>
                  <span>{userData.firstname} {userData.lastname}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-envelope icon"></i>
                <div className="info-content">
                  <label>Email:</label>
                  <span>{userData.email}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-phone icon"></i>
                <div className="info-content">
                  <label>Contact Number:</label>
                  <span>{userData.mobile_number || 'N/A'}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-map-marker-alt icon"></i>
                <div className="info-content">
                  <label>Barangay:</label>
                  <span>{userData.barangay || 'N/A'}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-city icon"></i>
                <div className="info-content">
                  <label>City:</label>
                  <span>{userData.city || 'N/A'}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-flag icon"></i>
                <div className="info-content">
                  <label>Province:</label>
                  <span>{userData.province || 'N/A'}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-shield-alt icon"></i>
                <div className="info-content">
                  <label>Role:</label>
                  <span>{userData.role === 1 ? 'Admin' : 'User'}</span>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-circle icon"></i>
                <div className="info-content">
                  <label>Status:</label>
                  <span>{userData.status === 1 ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            </div>

            <button className="edit-profile-btn" onClick={() => setIsEditing(true)}>
              <i className="fas fa-user-edit"></i>
            </button>
          </div>
        )}
        {showVerifyModal && (
          <AdminPasswordModal
            onClose={() => setShowVerifyModal(false)}
            onConfirm={(pwd) => handleVerifiedUpdate(pwd)}
          />
        )}

        {/* Email Verification Modal */}
        {showEmailVerifyModal && (
          <div className="modal-overlay">
            <div className="verification-modal">
              <h2>Email Verification</h2>
              <p>We've sent a verification code to <strong>{formData.email}</strong></p>
              <div className="form-group">
                <label>Enter Verification Code</label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter code"
                  maxLength={6}
                />
              </div>
              <div className="modal-actions">
                <button 
                  className="cancel-btn"
                  onClick={() => {
                    setShowEmailVerifyModal(false);
                    setVerificationCode('');
                  }}
                >
                  Cancel
                </button>
                <button 
                  className="save-btn"
                  onClick={handleVerifyEmailCode}
                  disabled={!verificationCode || loading}
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Password Confirmation Modal */}
        {showPasswordModal && (
          <div className="modal-overlay">
            <div className="verification-modal">
              <h2>Confirm Password</h2>
              <p>Please enter your current password to confirm the email change</p>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>
              <div className="modal-actions">
                <button 
                  className="cancel-btn"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setAdminPassword('');
                  }}
                >
                  Cancel
                </button>
                <button 
                  className="save-btn"
                  onClick={handlePasswordConfirm}
                  disabled={!adminPassword || loading}
                >
                  {loading ? 'Confirming...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;
