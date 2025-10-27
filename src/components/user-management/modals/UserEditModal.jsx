import React, { useState, useEffect } from 'react';
import '../UserManagement.css';

// Barangays will come from parent component via props

const UserEditModal = ({ user, isOpen, onClose, onSave, barangays = [] }) => {
  const [editedUser, setEditedUser] = useState(user || {});

  useEffect(() => {
    setEditedUser(user || {});
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // If changing barangay, find the barangay object and set both id and name
    if (name === 'barangay_id') {
      const selectedBarangay = barangays.find(b => b.id === parseInt(value));
      setEditedUser(prevUser => ({
        ...prevUser,
        barangay_id: value,
        barangay: selectedBarangay ? selectedBarangay.barangay_name : ''
      }));
    } else {
      setEditedUser(prevUser => ({
        ...prevUser,
        [name]: value
      }));
    }
  };

  // Set default city to Silang
  useEffect(() => {
    if (user && !user.city) {
      setEditedUser(prevUser => ({
        ...prevUser,
        city: 'Silang'
      }));
    }
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Always set province to Cavite and ensure user_id is present
    const userToSave = { ...editedUser, province: 'Cavite', user_id: user.user_id || user.id };
    // Just pass the data back to parent for admin verification
    onSave(userToSave);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="user-details-modal-content" style={{ width: '800px', maxWidth: '95%', position: 'relative' }}>
        {/* X Close Button in upper right */}
        <button
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: 'transparent',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: '#fff',
            zIndex: 2,
            transition: 'background 0.2s, color 0.2s',
            borderRadius: '20%',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          aria-label="Close"
          onClick={onClose}
          onMouseDown={e => e.currentTarget.style.background = '#e0e0e0'}
          onMouseUp={e => e.currentTarget.style.background = 'rgba(0,0,0,0.15)'}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = '#fff';
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = '#e81123'; // Windows red
            e.currentTarget.style.color = '#fff'; // White X
          }}
        >
          &#10005;
        </button>
        <div className="modal-header">
          <h2 className="modal-title">
            <i className="fas fa-edit"></i>
            Edit User
          </h2>
          {/* Remove the old close button here */}
        </div>
        <div className="user-details-body">
          <form onSubmit={handleSubmit}>
            <div className="detail-row">
              <div className="detail-item">
                <label>First Name</label>
                <input
                  type="text"
                  name="firstname"
                  value={editedUser.firstname || ''}
                  onChange={handleChange}
                  className="filter-input"
                  required
                />
              </div>
              <div className="detail-item">
                <label>Last Name</label>
                <input
                  type="text"
                  name="lastname"
                  value={editedUser.lastname || ''}
                  onChange={handleChange}
                  className="filter-input"
                  required
                />
              </div>
            </div>
            <div className="detail-row">
              <div className="detail-item">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={editedUser.email || ''}
                  onChange={handleChange}
                  className="filter-input"
                  required
                />
              </div>
              <div className="detail-item">
                <label>Mobile Number</label>
                <input
                  type="text"
                  name="mobile_number"
                  value={editedUser.mobile_number || ''}
                  onChange={handleChange}
                  className="filter-input"
                />
              </div>
            </div>
            <div className="detail-row">
              <div className="detail-item">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value="Silang"
                  className="filter-input"
                  readOnly
                  disabled
                />
              </div>
              <div className="detail-item">
                <label>Barangay</label>
                <select
                  name="barangay_id"
                  value={editedUser.barangay_id || ''}
                  onChange={handleChange}
                  className="filter-input"
                  required
                >
                  <option value="">Select Barangay</option>
                  {barangays.map(brgy => (
                    <option key={brgy.id} value={brgy.id}>
                      {brgy.barangay_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="detail-row single-item">
              <div className="detail-item full-width">
                <label>Province</label>
                <input
                  type="text"
                  name="province"
                  value="Cavite"
                  className="filter-input"
                  readOnly
                  disabled
                />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                <i className="fas fa-times"></i> Cancel
              </button>
              <button type="submit" className="btn-primary">
                <i className="fas fa-save"></i> Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UserEditModal;
