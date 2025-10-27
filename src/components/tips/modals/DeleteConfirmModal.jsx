import React from 'react';
import '../../user-management/modals/DeleteConfirmModal.css';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="delete-confirm">
        <h3>Confirm Delete</h3>
        <div className="modal-body">
          <p>Are you sure you want to delete this tip?</p>
          <p>This action cannot be undone.</p>
        </div>
        <div className="modal-actions">
          <button onClick={onClose}>Cancel</button>
          <button onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;