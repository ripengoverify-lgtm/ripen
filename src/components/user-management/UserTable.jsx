const getStatusName = (status) => {
  // Status is now a string: 'verified' or 'pending'
  if (status === 'verified') return 'Verified';
  return 'Pending';
};

const UserTable = ({ users, loading, onUserAction }) => {
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <div className="table-scroll-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Barangay</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center' }}>
                  No users found
                </td>
              </tr>
            ) : (
              users.map(user => (
                <tr key={user.user_id || user.id}>
                  <td>{user.firstname} {user.lastname}</td>
                  <td>{user.email}</td>
                  <td>{user.barangay || 'Not specified'}</td>
                  <td>
                    <span className={`stats-badge ${user.role === 1 ? 'admin-badge' : 'user-badge'}`}>
                      {user.role === 1 ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td>
                    <span className={`stats-badge ${user.status === 'verified' ? 'verified-badge' : 'pending-badge'}`}>
                      {getStatusName(user.status)}
                    </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      className="action-button"
                      onClick={() => onUserAction('view', user)}
                      title="View Details"
                    >
                      <i className="fas fa-eye"></i>
                    </button>
                    <button
                      className="action-button"
                      onClick={() => onUserAction('edit', user)}
                      title="Edit User"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button
                      className="action-button"
                      onClick={() => onUserAction('delete', user)}
                      title="Delete User"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
    </>
  );
};

export default UserTable;
