import React from 'react';
import PropTypes from 'prop-types';
import './TimeFilter.css';

const StatusFilterBar = ({ selectedStatus, setSelectedStatus, selectedPeriod, setSelectedPeriod, onPeriodChange }) => {
  return (
    <div className="status-filter-container">
      <div className="filter-buttons">
        {['all', 'pending', 'ongoing', 'resolved', 'cancelled'].map(status => (
          <button
            key={status}
            className={`filter-btn ${selectedStatus === status ? 'active' : ''}`}
            onClick={() => setSelectedStatus(status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>
      <select
        className="time-period-select"
        value={selectedPeriod}
        onChange={(e) => {
          setSelectedPeriod(e.target.value);
          onPeriodChange(e.target.value);
        }}
      >
        <option value="month">For This Month</option>
        <option value="year">For This Year</option>
      </select>
    </div>
  );
};

StatusFilterBar.propTypes = {
  selectedStatus: PropTypes.string.isRequired,
  setSelectedStatus: PropTypes.func.isRequired,
  selectedPeriod: PropTypes.string.isRequired,
  setSelectedPeriod: PropTypes.func.isRequired,
  onPeriodChange: PropTypes.func.isRequired
};

export default StatusFilterBar;