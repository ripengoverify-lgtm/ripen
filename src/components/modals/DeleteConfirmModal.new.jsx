import React from 'react';
import './DeleteConfirmModal.css';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="confirm-delete">
        <h3>Confirm Delete</h3>
        <div className="modal-content">
          <p className="message">Are you sure you want to delete this user?</p>
          <p className="warning">This action cannot be undone.</p>
        </div>
        <div className="modal-actions">
          <button
            className="modal-btn"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="modal-btn"
            onClick={onConfirm}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;