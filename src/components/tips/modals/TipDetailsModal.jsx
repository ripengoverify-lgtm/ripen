import React from 'react';
import PropTypes from 'prop-types';
import '../../../styles/TipDetailsModal.css';

const TipDetailsModal = ({ show, tip, onClose, onEdit, onDelete }) => {
  if (!show || !tip) return null;

  const formatDate = (dateString) => {
    if (!dateString || dateString === '0000-00-00 00:00:00') return '';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    }).format(date);
  };

  // Convert categories to array if it's a string
  const categoryArray = Array.isArray(tip.categories)
    ? tip.categories
    : tip.category ? tip.category.split(',').map(c => c.trim()) : [];  

  // Tag color mapping for each category
  const tagColorMap = {
    Banana:      { bg: '#FFE156', color: '#222' }, // Banana Yellow
    Ripe:        { bg: '#F9A602', color: '#222' }, // Deep Yellow
    Overripe:    { bg: '#B8860B', color: '#fff' }, // Dark Goldenrod
    Fertilizer:  { bg: '#8BC34A', color: '#222' }, // Green
    Soil:        { bg: '#A0522D', color: '#fff' }, // Sienna
    Pruning:     { bg: '#327b36ff', color: '#fff' }, // Dark Green
    Harvesting:  { bg: '#FF9800', color: '#222' }, // Orange
    Mango:       { bg: '#FFC324', color: '#222' }, // Mango Yellow
    Unripe:      { bg: '#AED581', color: '#222' }, // Light Green
    Nurture:     { bg: '#4FC3F7', color: '#222' }, // Light Blue
    Insecticide: { bg: '#D84315', color: '#fff' }, // Rust
    Watering:    { bg: '#2196F3', color: '#fff' }, // Blue
    Pollination: { bg: '#FFD700', color: '#222' }, // Gold
    Storage:     { bg: '#90A4AE', color: '#222' }, // Gray Blue
    Papaya:      { bg: '#F88379', color: '#222' }, // Papaya
    Rotten:      { bg: '#6D4C41', color: '#fff' }, // Brown
    Tree:        { bg: '#388E3C', color: '#fff' }, // Green
    Propagation: { bg: '#81C784', color: '#222' }, // Soft Green
    'Pest Control': { bg: '#E53935', color: '#fff' }, // Red
    Climate:     { bg: '#00B8D4', color: '#fff' }, // Cyan
    Planting:    { bg: '#43A047', color: '#fff' }, // Green
  };
  const defaultTagColor = { bg: '#e0e0e0', color: '#222' };

  return (
    <div className="tip-details-modal">
      <div className="tip-details-content" style={{ position: 'relative' }}>
        {/* X Close Button in upper right, copied style from FilterModal.jsx */}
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
        
        <div className="tip-details-header">
          <h1 className="tip-details-title">{tip.title}</h1>
          <div className="tip-details-meta">
            <div className="tip-details-author">
              <i className="fas fa-user"></i>
              {tip.author_name || tip.posted_by_name || 'Unknown Author'}
            </div>
            <div>
              <i className="fas fa-clock" style={{ marginRight: '7px' }}></i>
              {formatDate(tip.created_at)}
            </div>
          </div>
          <div className="tip-details-categories">
            {categoryArray.map((category, index) => {
              const { bg, color } = tagColorMap[category] || defaultTagColor;
              return (
                <span
                  key={index}
                  className="category-tag"
                  style={{
                    background: bg,
                    color: color,
                    padding: '4px 12px',
                    borderRadius: '16px',
                    marginRight: '8px',
                    marginBottom: '4px',
                    display: 'inline-block',
                    fontWeight: 500,
                    fontSize: '0.95em',
                    letterSpacing: '0.5px'
                  }}
                >
                  {category}
                </span>
              );
            })}
          </div>
        </div>

        <div className="tip-details-body">          {(tip.description || tip.content || '').split('\n').map((paragraph, idx) => (
            paragraph.trim() && (
              <p key={idx} style={{ marginBottom: '1rem', whiteSpace: 'pre-line' }}>
                {paragraph.trim()}
              </p>
            )
          ))}
          
          {/* Media Grid */}
          {tip.media && tip.media.length > 0 && (
            <div className="tip-details-media">
              {tip.media.map((media, index) => (
                <div key={index} className="media-item">
                  {media.file_type === 'image' ? (
                    <img 
                      src={`https://harvesttogo.is-great.org/back/assets/${media.file_path}`} 
                      alt="" 
                      className="media-content"
                      onClick={() => window.open(`https://harvesttogo.is-great.org/back/assets/${media.file_path}`, '_blank')}
                    />
                  ) : (
                    <video 
                      src={`https://harvesttogo.is-great.org/back/assets/${media.file_path}`}
                      controls
                      className="media-content"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {tip.link && (
            <p className="tip-link">
              <a href={tip.link} target="_blank" rel="noopener noreferrer">
                {tip.link}
              </a>
            </p>
          )}
        </div>        <div className="tip-details-footer">
          <div className="footer-content">
            <div className="footer-info">
              Last updated: {formatDate(tip.updated_at || tip.created_at)}
            </div>
            <div className="footer-buttons">              <button 
                className="edit-button" 
                onClick={() => onEdit && onEdit(tip)}
                style={{ backgroundColor: '#347928' }}
              >
                <i className="fas fa-edit"></i> Edit
              </button>
              <button 
                className="delete-button" 
                onClick={() => onDelete && onDelete()}
                style={{ backgroundColor: '#dc3545' }}
              >
                <i className="fas fa-trash"></i> Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

TipDetailsModal.propTypes = {
  show: PropTypes.bool.isRequired,
  tip: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired
};

export default TipDetailsModal;
