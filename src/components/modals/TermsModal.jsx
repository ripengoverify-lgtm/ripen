import React, { useState } from 'react';

const TermsModal = ({ isOpen, onClose, onAgree, onCancel }) => {
  const [modalChecked, setModalChecked] = useState(false);

  const handleToggleAgree = () => {
    const agreeCheckbox = document.getElementById('modalAgree');
    if (agreeCheckbox && !agreeCheckbox.disabled) {
      const nextChecked = !agreeCheckbox.checked;
      agreeCheckbox.checked = nextChecked;
      setModalChecked(nextChecked);
    }
  };

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    const agreeCheckbox = document.getElementById('modalAgree');
    if (scrollTop + clientHeight >= scrollHeight - 2) {
      agreeCheckbox.disabled = false;
    } else {
      agreeCheckbox.disabled = true;
      agreeCheckbox.checked = false;
      setModalChecked(false);
    }
  };

  if (!isOpen) return null;

  // Only allow proceed if checked
  const handleProceed = () => {
    if (modalChecked) {
      onAgree();
      setModalChecked(false);
    } else {
      alert('Please agree to the Terms & Conditions to proceed.');
    }
  };

  return (
    <div className="modal-overlay" style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
      <div className="user-details-modal-content" style={{ 
        position: 'relative',
        maxWidth: 800,
        width: '90%',
        maxHeight: '90vh',
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        background: '#fff'
      }}>
        {/* Close button in upper right */}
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
            <i className="fas fa-file-alt" style={{ marginRight: 8 }}></i>
            Terms and Conditions
          </h2>
        </div>

        <div style={{
          padding: '2rem',
          background: '#fff',
          flex: '1 1 auto',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: 'calc(90vh - 60px)'
        }}>
          <div 
            className="modal-terms-content" 
            onScroll={handleScroll}
            style={{
              maxHeight: '400px',
              overflowY: 'auto',
              padding: '16px',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              marginBottom: '20px'
            }}
          >
            <p className="terms-header" style={{ 
              fontWeight: 600,
              color: '#1a1a1a',
              marginBottom: '16px'
            }}>
              In compliance with Republic Act No. 10173, or the Data Privacy Act of 2012
            </p>
            <p>
              By proceeding, you voluntarily agree and consent to the following:
            </p>
            <ol>
              <li>
                I authorize this application to collect, store, and process my personal data,
                including but not limited to my name, email, birthday, contact number, and
                any data I upload such as fruit images and expense records.
              </li>
              <li>
                I understand that my data will be used solely for legitimate purposes such
                as system usage, account verification, feature improvement, analytics, and
                personalized user experience.
              </li>
              <li>
                I am aware that the system may utilize my device's camera and gallery to
                support image analysis features and that results generated from these
                analyses will be stored securely.
              </li>
              <li>
                I acknowledge that my data may be shared with authorized personnel for
                monitoring and quality assurance purposes, always in compliance with data
                privacy regulations.
              </li>
              <li>
                I understand that I have the right to request access, correction, or deletion
                of my personal data by contacting the system administrators through the
                provided channels.
              </li>
            </ol>
          </div>

          <div 
            className="modal-checkbox" 
            onClick={handleToggleAgree}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              marginBottom: '24px',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              id="modalAgree"
              disabled
              checked={modalChecked}
              onChange={e => setModalChecked(e.target.checked)}
              style={{ width: 18, height: 18, cursor: 'pointer', accentColor: '#347928' }}
            />
            <label 
              htmlFor="modalAgree" 
              style={{ color: '#4a5568', margin: 0, whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none' }}
            >
              I agree to the Terms & Conditions
            </label>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            borderTop: '1px solid #e2e8f0',
            paddingTop: '20px',
            marginTop: '20px',
            position: 'relative',
            zIndex: 10
          }}>
            <button
              className="filter-btn secondary"
              onClick={onCancel}
              style={{
                padding: '8px 24px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                background: '#fff',
                color: '#1a1a1a',
                cursor: 'pointer',
                fontWeight: '500',
                minWidth: '100px'
              }}
            >
              Cancel
            </button>
            <button
              className="filter-btn primary"
              onClick={handleProceed}
              style={{
                padding: '8px 24px',
                borderRadius: '8px',
                border: 'none',
                background: '#347928',
                color: '#fff',
                cursor: modalChecked ? 'pointer' : 'not-allowed',
                opacity: modalChecked ? 1 : 0.7,
                fontWeight: '500',
                minWidth: '100px'
              }}
            >
              Proceed
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsModal;
