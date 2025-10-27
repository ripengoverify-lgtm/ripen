import React, { useState } from 'react';
import PropTypes from 'prop-types';
import '../css/Statistics.css';

const StatisticsFilterModal = ({ onClose, onApply, type }) => {
  const initialFilters = {
    startDate: '',
    endDate: '',
    // interval is optional; empty means not selected
    interval: '',
    // reportType groups: 'all' | 'quarantine' | 'system'
    reportType: 'all'
  };
  const [filters, setFilters] = useState(initialFilters);

  // Helper to compute start/end dates for an interval when dates are empty
  const computeDatesForInterval = (interval) => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    let start = null;
    let end = null;
    if (interval === 'day') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      end = start;
    } else if (interval === 'week') {
      // week starting Monday
      const day = now.getDay();
      const diffToMonday = (day + 6) % 7; // 0->Mon
      start = new Date(now);
      start.setDate(now.getDate() - diffToMonday);
      end = new Date(start);
      end.setDate(start.getDate() + 6);
    } else if (interval === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (interval === 'year') {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31);
    }

    return { start: start ? toISODate(start) : '', end: end ? toISODate(end) : '' };
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    // Check if any filter is set (you can adjust this logic as needed)
    const hasData =
      filters.startDate ||
      filters.endDate ||
      (type === 'reports' ? filters.reportType !== 'all' : false);

    if (hasData) {
      onApply(filters);
      onClose();
    } else {
      // Pass a flag or empty data so parent can show "No data found"
      onApply({ noData: true });
      onClose();
    }
  };

  const handleClearFilters = () => {
    setFilters(initialFilters);
    onApply(initialFilters);
  };

  return (
    <div className="modal-overlay">
      <div className="user-details-modal-content" style={{ position: 'relative' }}>
        {/* X Close Button in upper right inside modal */}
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
            Filter Statistics
          </h2>
        </div>
        <div className="user-details-body">
          <form onSubmit={handleApplyFilters}>
            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-calendar-alt"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="startDate">From:</label>
                  <input
                    type="date"
                    id="startDate"
                    className="filter-input"
                    value={filters.startDate}
                    onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-calendar-alt"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="endDate">To:</label>
                  <input
                    type="date"
                    id="endDate"
                    className="filter-input"
                    value={filters.endDate}
                    onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="detail-row">
              <div className="detail-item">
                <div className="detail-icon">
                  <i className="fas fa-clock"></i>
                </div>
                <div className="detail-content">
                  <label htmlFor="interval">Interval:</label>
                  <select
                    id="interval"
                    className="filter-input"
                    value={filters.interval}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        // If dates are empty, auto populate for the selected interval
                        if (!filters.startDate && !filters.endDate) {
                          const d = computeDatesForInterval(val);
                          setFilters({ ...filters, interval: val, startDate: d.start, endDate: d.end });
                        } else {
                          setFilters({ ...filters, interval: val });
                        }
                      } else {
                        // cleared
                        setFilters({ ...filters, interval: '' });
                      }
                    }}
                  >
                    <option value="">-- Select interval --</option>
                    <option value="day">Day</option>
                    <option value="week">Week</option>
                    <option value="month">Month</option>
                    <option value="year">Year</option>
                  </select>
                </div>
              </div>
              {type === 'reports' && (
                <div className="detail-item">
                  <div className="detail-icon">
                    <i className="fas fa-file-alt"></i>
                  </div>
                  <div className="detail-content">
                    <label htmlFor="reportType">Report Type:</label>
                    <select
                      id="reportType"
                      className="filter-input"
                      value={filters.reportType}
                      onChange={(e) => setFilters({ ...filters, reportType: e.target.value })}
                    >
                      <option value="all">All</option>
                      <option value="quarantine">Quarantine Reports</option>
                      <option value="system">System Reports</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleClearFilters}
              >
                <i className="fas fa-undo"></i> Clear Filters
              </button>
              <button type="submit" className="btn-primary">
                <i className="fas fa-check"></i> Apply Filters
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

StatisticsFilterModal.propTypes = {
  onClose: PropTypes.func.isRequired,
  onApply: PropTypes.func.isRequired,
  type: PropTypes.string
};

export default StatisticsFilterModal;
