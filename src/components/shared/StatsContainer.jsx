import React from 'react';
import PropTypes from 'prop-types';

const StatsContainer = ({ children, title }) => {
  return (
    <div className="stats-section" style={{
      background: '#ffffff',
      borderRadius: '16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      padding: '24px',
      marginBottom: '24px'
    }}>
      {title && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          paddingBottom: '12px',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: '600',
            color: '#347928',
            margin: 0
          }}>
            {title}
          </h3>
        </div>
      )}
      <div className="stats-content">
        {children}
      </div>
    </div>
  );
};

StatsContainer.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.string
};

export default StatsContainer;