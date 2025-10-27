import React from 'react';
import './FilterModal.css';

const DistributionDetailsModal = ({ distribution, onClose }) => {
  if (!distribution) return null;

  return (
    <div 
      className="modal-overlay" 
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100vh',
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}
    >
      <div 
        className="modal-container" 
        onClick={(e) => e.stopPropagation()} 
        style={{ 
          maxWidth: '950px',
          width: '100%',
          background: 'white',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
          position: 'relative'
        }}
      >
        {/* Close button */}
        <button
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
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
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#e81123';
            e.currentTarget.style.color = '#fff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = '#fff';
          }}
        >
          &#10005;
        </button>

        {/* Header */}
        <div 
          className="modal-header"
          style={{
            background: '#347928',
            padding: '1.5rem 2rem',
            borderRadius: '12px 12px 0 0',
            margin: 0,
            color: 'white'
          }}
        >
          <h2 
            className="modal-title"
            style={{
              margin: 0,
              fontSize: '1.5rem',
              fontWeight: 500,
              color: 'white',
              textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              letterSpacing: '0.5px'
            }}
          >
            <i className="fas fa-box" style={{ marginRight: 8 }}></i>
            Distribution Details
          </h2>
        </div>

        {/* Body */}
        <div
          style={{
            padding: '1.5rem 2.5rem',
            background: '#fff',
            flex: '1 1 auto',
            overflowY: 'auto',
            overflowX: 'hidden'
          }}
        >
          {/* Farmer Name Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
              padding: '1.2rem',
              borderRadius: '10px',
              marginBottom: '2rem',
              textAlign: 'center'
            }}
          >
            <h2
              style={{
                margin: 0,
                color: '#347928',
                fontWeight: 600,
                fontSize: '1.4rem',
              }}
            >
              {distribution.farmerName}
            </h2>
          </div>
          
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 320px',
              gap: '2.5rem',
              alignItems: 'start'
            }}
          >
            {/* Left column: details */}
            <div>
              {/* Farmer Information Section */}
              <div style={{ marginBottom: '2.5rem' }}>
                <h3 style={{ 
                  color: '#347928', 
                  fontSize: '1.05rem', 
                  fontWeight: 600,
                  marginBottom: '1.2rem',
                  marginTop: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <i className="fas fa-user" style={{ fontSize: '0.95rem' }}></i>
                  Farmer Information
                </h3>
                <div style={{ display: 'grid', rowGap: 12 }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Type:</span>
                    <span style={{ fontStyle: 'italic', color: '#64748b' }}>Custom Entry (Not registered user)</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Barangay:</span>
                    <span>{distribution.barangay}</span>
                  </div>
                </div>
              </div>

              {/* Distribution Record Section */}
              <div style={{ 
                marginBottom: '1rem',
                borderTop: '1px solid #e5e7eb',
                paddingTop: '1.5rem'
              }}>
                <h3 style={{ 
                  color: '#347928', 
                  fontSize: '1.05rem', 
                  fontWeight: 600,
                  marginBottom: '1.2rem',
                  marginTop: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <i className="fas fa-clipboard-list" style={{ fontSize: '0.95rem' }}></i>
                  Distribution Record
                </h3>
                <div style={{ display: 'grid', rowGap: 12 }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Record ID:</span>
                    <span style={{ fontWeight: 600 }}>
                      #{distribution.id}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Support Type:</span>
                    <span style={{ fontWeight: 600, color: '#347928' }}>
                      {distribution.supportType}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Quantity:</span>
                    <span>{distribution.quantity}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Barangay:</span>
                    <span>{distribution.barangay}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Date Given:</span>
                    <span>
                      {new Date(distribution.dateGiven).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Given By:</span>
                    <span>{distribution.givenBy}</span>
                  </div>
                  {distribution.remarks && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 500, color: '#64748b', minWidth: '100px' }}>Remarks:</span>
                      <span>{distribution.remarks}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right column: Visual Card */}
            <div>
              <div
                style={{
                  background: 'linear-gradient(135deg, #2e7d32 0%, #43a047 100%)',
                  borderRadius: '16px',
                  padding: '3rem 2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 20px rgba(46, 125, 50, 0.3)',
                  minHeight: '300px'
                }}
              >
                {/* Box Icon */}
                <div style={{
                  fontSize: '4rem',
                  marginBottom: '0.8rem',
                  filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))'
                }}>
                  📦
                </div>

                {/* Quantity */}
                <div style={{
                  fontSize: '4rem',
                  fontWeight: 'bold',
                  color: 'white',
                  lineHeight: 1,
                  marginBottom: '0.5rem',
                  textShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
                }}>
                  {distribution.quantity}
                </div>

                {/* Support Type */}
                <div style={{
                  fontSize: '1.3rem',
                  fontWeight: 600,
                  color: 'white',
                  textAlign: 'center',
                  marginBottom: '0.5rem',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)'
                }}>
                  {distribution.supportType}
                </div>

                {/* Distributed Badge */}
                <div style={{
                  fontSize: '1rem',
                  fontWeight: 500,
                  color: 'rgba(255, 255, 255, 0.95)',
                  textAlign: 'center'
                }}>
                  Distributed
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="modal-actions"
          style={{
            borderTop: '1px solid #e2e8f0',
            padding: '1.5rem 2rem',
            background: '#fff',
            flexShrink: 0
          }}
        >
          <button
            style={{
              background: '#e2e8f0',
              color: '#1e293b',
              border: 'none',
              borderRadius: 8,
              padding: '0.8em 1.5em',
              fontWeight: 600,
              fontSize: 16,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              width: '100%'
            }}
            onClick={onClose}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#cbd5e1';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#e2e8f0';
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DistributionDetailsModal;
