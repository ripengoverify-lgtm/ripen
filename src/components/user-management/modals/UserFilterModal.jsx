import React, { useState, useEffect } from 'react';
import '../UserManagement.css';

const barangays = {
  Silang: [
    "Adlas", "Balite I", "Balite Ig", "Balubad", "Batas", "Biga I", "Biluso", "Buho", "Bucal", "Bulihan", "Cabangaan", "Carmen", "Hukay", "Iba", "Inchican", "Kalubkob", "Kaong", "Lalaan I", "Lalaan II", "Litlit", "Lucsuhin", "Lumil", "Maguyam", "Malabag", "Mataas Na Burol", "Munting Ilog", "Paligawan", "Pasong Langka", "Barangay I (Pob.)", "Barangay II (Pob.)", "Barangay III (Pob.)", "Barangay IV (Pob.)", "Barangay V (Pob.)", "Pooc I", "Pulong Bunga", "Pulong Saging", "Puting Kahoy", "Sabutan", "San Miguel I", "San Vicente I", "Santol", "Tartaria", "Tibig", "Tubuan I", "Ulat", "Acacia", "Anahaw I", "Ipil I", "Narra I", "Yakal", "Anahaw II", "Banaba", "Biga II", "Hoyo", "Ipil II", "Malaking Tatyao", "Narra II", "Narra III", "Pooc II", "San Miguel II", "San Vicente II", "Toledo", "Tubuan II", "Tubuan III"
  ]
};

const UserFilterModal = ({ isOpen, onClose, onApply, filters }) => {
  const [currentFilters, setCurrentFilters] = useState(filters || {
    role: '',
    status: ''
  });

  useEffect(() => {
  setCurrentFilters(filters || { role: '', status: '' });
  }, [filters]);

  if (!isOpen) return null;

  const handleApplyFilters = () => {
    onApply(currentFilters);
    onClose(); // Modal closes only when Apply Filter is clicked
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      role: '',
      status: ''
    };
    setCurrentFilters(clearedFilters);
    onApply(clearedFilters);
    // Do NOT call onClose here
  };

  return (
    <div className="modal-overlay">
      <div className="user-details-modal-content" style={{ position: 'relative' }}>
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
            <i className="fas fa-filter"></i>
            Filter Users
          </h2>
        </div>

        <div className="user-details-body">
          <div className="detail-row">
            <div className="detail-item full-width">
              <div className="detail-icon">
                <i className="fas fa-user-tag"></i>
              </div>
              <div className="detail-content">
                <label>Access Level</label>
                <select
                  value={currentFilters.role}
                  onChange={(e) => setCurrentFilters(prev => ({ ...prev, role: e.target.value }))}
                  className="filter-input"
                >
                  <option value="">All Access Levels</option>
                  <option value="1">Admin</option>
                  <option value="0">User</option>
                </select>
              </div>
            </div>
          </div>

          {/* Barangay filter removed */}

          <div className="detail-row">
            <div className="detail-item full-width">
              <div className="detail-icon">
                <i className="fas fa-toggle-on"></i>
              </div>
              <div className="detail-content">
                <label>Account Status</label>
                <select
                  value={currentFilters.status}
                  onChange={(e) => setCurrentFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="filter-input"
                >
                  <option value="">All Status</option>
                  <option value="verified">Verified</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={handleClearFilters} type="button">
            <i className="fas fa-undo"></i> Clear Filter
          </button>
          <button 
            className="btn-primary" 
            onClick={handleApplyFilters} 
            type="button"
            style={{ backgroundColor: '#28a745' }}  
          >
            <i className="fas fa-filter"></i> Apply Filter
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserFilterModal;
