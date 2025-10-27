import React, { useState } from 'react';
import PropTypes from 'prop-types';

const DraftsModal = ({ show, tips, onClose, onEdit, onPublish, onSave }) => {
  const [selectedTip, setSelectedTip] = useState(null);

  if (!show) return null;

  const handleEdit = (tip) => {
    onEdit(tip);
  };

  const handleClose = () => {
    setSelectedTip(null);
    onClose();
  };

  return (
    <div className="modal show">
      <div className="modal-content">
        <h2 className="modal-title">Drafts</h2>
        <div id="draftsList">
          {!tips.length ? (
            <p>No drafts available.</p>
          ) : (
            <div className="tips-list">
              {tips.map(tip => (
                <div 
                  key={tip.id} 
                  className={`tip-list-item ${selectedTip?.id === tip.id ? 'selected' : ''}`}
                  onClick={() => setSelectedTip(tip)}
                >
                  <div className="tip-list-content">
                    <h3 className="tip-title">{tip.title}</h3>
                    <div className="tip-categories">
                      {(Array.isArray(tip.categories) ? tip.categories : tip.category?.split(',') || [])
                        .map(category => (
                          <span key={category.trim()} className="category-tag">
                            {category.trim()}
                          </span>
                        ))}
                    </div>
                    <p className="tip-description">{tip.description || tip.content}</p>
                    <div className="tip-meta">
                      <span>Created: {new Date(tip.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                  {tip.image_video && (
                    <div className="tip-image">
                      <img src={`../back/assets/${tip.image_video}`} alt="Tip media" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="modal-actions">
          <button className="secondary-button" onClick={handleClose}>
            Close
          </button>
          {selectedTip && (
            <>
              <button 
                className="primary-button" 
                onClick={() => onSave(selectedTip)}
                style={{ backgroundColor: '#4a90e2' }}
              >
                Save
              </button>
              <button 
                className="primary-button" 
                onClick={() => onPublish(selectedTip)}
                style={{ backgroundColor: '#347928' }}
              >
                Publish
              </button>
              <button 
                className="primary-button" 
                onClick={() => handleEdit(selectedTip)}
                style={{ backgroundColor: '#347928' }}
              >
                <i className="fas fa-edit"></i> Edit
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

DraftsModal.propTypes = {
  show: PropTypes.bool.isRequired,
  tips: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onPublish: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired
};

export default DraftsModal;
