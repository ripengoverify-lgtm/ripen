import React from 'react';
import PropTypes from 'prop-types';

const TipsList = ({ tips, loading, onTipClick, onEdit, onDelete }) => {
  if (loading) {
    return <div className="tips-list">Loading...</div>;
  }

  if (!tips.length) {
    return <div className="tips-list">No tips available.</div>;
  }

  // Helper to trim and preserve paragraphs
  const getPreview = (text) => {
    if (!text) return '';
    // Remove leading/trailing whitespace, preserve paragraphs
    const trimmed = text.trim();
    if (trimmed.length <= 100) return trimmed;
    // Find the last whitespace before 100 chars to avoid cutting words
    const cutoff = trimmed.slice(0, 100);
    const lastSpace = cutoff.lastIndexOf(' ');
    return trimmed.slice(0, lastSpace > 60 ? lastSpace : 100) + '...';
  };

  return (
    <div className="tips-list">
      {tips.map(tip => (
        <div key={tip.id} className="tip-card" onClick={() => onTipClick(tip)}>
          <div className="tip-card-content">
            <div className="tip-header">
              <h3 className="tip-title">{tip.title}</h3>
              <div className="tip-meta">
                <span className="tip-author">
                  <i className="fas fa-user"></i>
                  {tip.author_name || 'Admin'}
                </span>
                <span className="tip-date">
                  <i className="fas fa-calendar"></i>
                  {tip.created_at ? new Date(tip.created_at).toLocaleString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: 'numeric',
                    hour12: true
                  }) : ''}
                </span>
              </div>
            </div>
            
            <div className="tip-categories">
              {Array.isArray(tip.categories)
                ? tip.categories.map((cat, i) => (
                    <span key={i} className="category-badge">{cat}</span>
                  ))
                : null}
            </div>
            
            <p className="tip-preview">
              {getPreview(tip.description || tip.content)}
            </p>
          </div>
          
          {tip.media && tip.media.length > 0 && (
            <div className="tip-media-grid">
              {tip.media.slice(0, 4).map((media, index) => (
                <div key={index} className="tip-media">
                  {media.file_type === 'image' ? (
                    <img src={`https://harvesttogo.is-great.org/back/assets/${media.file_path}`} alt="" className="tip-media-preview" />
                  ) : (
                    <video 
                      src={`https://harvesttogo.is-great.org/back/assets/${media.file_path}`} 
                      className="tip-media-preview" 
                      controls 
                      preload="metadata" 
                    />
                  )}
                </div>
              ))}
              {tip.media.length > 4 && (
                <div className="tip-media-more">
                  <span>+{tip.media.length - 4}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

TipsList.propTypes = {
  tips: PropTypes.array.isRequired,
  loading: PropTypes.bool.isRequired,
  onTipClick: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired
};

export default TipsList;
