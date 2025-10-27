import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

const FilterModal = ({ show, users, items, currentFilters, givenByOptions, onApply, onClear, onClose }) => {
  const [filters, setFilters] = useState(currentFilters);

  // Keep filters in sync with currentFilters prop
  useEffect(() => {
    setFilters(currentFilters);
  }, [currentFilters, show]);

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div className="user-details-modal-content" style={{ position: 'relative' }}>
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
            e.currentTarget.style.background = '#e81123';
            e.currentTarget.style.color = '#fff';
          }}
        >
          &#10005;
        </button>
        <div className="modal-header">
          <h2 className="modal-title" style={{ color: '#fff' }}>
            <i className="fas fa-filter"></i>
            Filter Distribution Records
          </h2>
        </div>

        <div className="user-details-body">
          <form onSubmit={(e) => {
            e.preventDefault();
            onApply(filters);
          }}>
            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-user"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="userFilter">User:</label>
                  <select
                    id="userFilter"
                    className="filter-input"
                    value={filters.user !== null && filters.user !== undefined ? filters.user : ''}
                    onChange={e => setFilters(prev => ({
                      ...prev,
                      user: e.target.value !== '' ? e.target.value : null
                    }))}
                  >
                    <option value="">All Users</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.firstname} {user.lastname}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-box"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="itemFilter">Support Type:</label>
                  <select
                    id="itemFilter"
                    className="filter-input"
                    value={filters.item || ''}
                    onChange={e => setFilters(prev => ({ ...prev, item: e.target.value || null }))}
                  >
                    <option value="">All Items</option>
                    {items.map(item => (
                      <option key={item.id} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-calendar-alt"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="yearFilter">Year:</label>
                  <select
                    id="yearFilter"
                    className="filter-input"
                    value={filters.year || ''}
                    onChange={e => setFilters(prev => ({ ...prev, year: e.target.value || null }))}
                  >
                    <option value="">All Years</option>
                    {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-calendar-alt"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="monthFilter">Month:</label>
                  <select
                    id="monthFilter"
                    className="filter-input"
                    value={filters.month || ''}
                    onChange={e => setFilters(prev => ({ ...prev, month: e.target.value || null }))}
                  >
                    <option value="">All Months</option>
                    <option value="1">January</option>
                    <option value="2">February</option>
                    <option value="3">March</option>
                    <option value="4">April</option>
                    <option value="5">May</option>
                    <option value="6">June</option>
                    <option value="7">July</option>
                    <option value="8">August</option>
                    <option value="9">September</option>
                    <option value="10">October</option>
                    <option value="11">November</option>
                    <option value="12">December</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-hands-helping"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="givenByFilter">Given By:</label>
                  <select
                    id="givenByFilter"
                    className="filter-input"
                    value={filters.givenBy || ''}
                    onChange={e => setFilters(prev => ({ ...prev, givenBy: e.target.value || null }))}
                  >
                    <option value="">All</option>
                    {givenByOptions?.map(option => (
                      <option key={option.given_by_id} value={option.given_by_id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-map-marker-alt"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="barangayFilter">Barangay:</label>
                  <select
                    id="barangayFilter"
                    className="filter-input"
                    value={filters.barangay || ''}
                    onChange={e => setFilters(prev => ({ ...prev, barangay: e.target.value || null }))}
                  >
                    <option value="">All Barangays</option>
                    {[...new Set(users.map(user => user.barangay).filter(Boolean))].sort().map(barangay => (
                      <option key={barangay} value={barangay}>
                        {barangay}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setFilters({
                    user: null,
                    year: null,
                    month: null,
                    item: null,
                    givenBy: null,
                    barangay: null
                  });
                  onClear();
                }}
              >
                <i className="fas fa-undo"></i> Clear Filters
              </button>
              <button 
                type="submit" 
                className="btn-primary"
                style={{ backgroundColor: '#28a745' }}
              >
                <i className="fas fa-check"></i> Apply Filters
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

FilterModal.propTypes = {
  show: PropTypes.bool.isRequired,
  users: PropTypes.array.isRequired,
  items: PropTypes.array.isRequired,
  currentFilters: PropTypes.object.isRequired,
  onApply: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  givenByOptions: PropTypes.array
};

export default FilterModal;
