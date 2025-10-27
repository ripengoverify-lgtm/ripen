import React, { useState } from 'react';
import PropTypes from 'prop-types';
import '../../../styles/AddTipModal.css';

const FilterModal = ({ show, categories, selectedCategories, onApply, onClear, onClose }) => {
  const [selected, setSelected] = useState(selectedCategories);

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div
        className="user-details-modal-content"
        style={{ position: 'relative' }}
      >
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
            Filter Tips
          </h2>
        </div>
        <div className="user-details-body">
          <label style={{ marginBottom: 8, display: 'block' }}>
            <i className="fas fa-tags" style={{ marginRight: 8 }}></i>
            Categories
          </label>
          <div className="category-grid">
            {categories.map(category => (
              <div key={category} className="category-item">
                <input
                  type="checkbox"
                  id={`filter-${category}`}
                  value={category}
                  checked={selected.includes(category)}
                  onChange={e => {
                    const category = e.target.value;
                    setSelected(prev =>
                      e.target.checked
                        ? [...prev, category]
                        : prev.filter(c => c !== category)
                    );
                  }}
                />
                <label htmlFor={`filter-${category}`}>{category}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button
            className="btn-secondary"
            onClick={() => {
              onClear();
              setSelected([]);
            }}
          >
            <i className="fas fa-undo"></i> Clear
          </button>
          <button
            className="btn-primary"
            onClick={() => onApply(selected)}
          >
            <i className="fas fa-filter"></i> Apply
          </button>
        </div>
      </div>
    </div>
  );
};

FilterModal.propTypes = {
  show: PropTypes.bool.isRequired,
  categories: PropTypes.array.isRequired,
  selectedCategories: PropTypes.array.isRequired,
  onApply: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired
};

export default FilterModal;