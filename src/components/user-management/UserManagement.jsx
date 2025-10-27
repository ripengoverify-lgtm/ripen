import { useState, useEffect } from 'react';
import UserTable from './UserTable';
import UserDetailsModal from './modals/UserDetailsModal';
import UserFilterModal from './modals/UserFilterModal';
import AdminPasswordModal from './modals/AdminPasswordModal';
import UserEditModal from './modals/UserEditModal';
import DashboardLayout from '../layout/DashboardLayout';
import Toast from '../Toast';
import { FaFilter } from 'react-icons/fa';
import DeleteConfirmModal from './modals/DeleteConfirmModal';
import './UserManagement.css';

// Removed barangays list - no longer needed

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ role: '', status: '' });
  const [barangayFilter, setBarangayFilter] = useState('');
  const [barangays, setBarangays] = useState([]);
  const [modals, setModals] = useState({
    details: false,
    filter: false,
    adminPassword: false,
    edit: false,
    confirmDelete: false
  });
  const [userToDelete, setUserToDelete] = useState(null);
  const [adminAction, setAdminAction] = useState(null); // 'edit' or 'delete'
  const [adminPasswordError, setAdminPasswordError] = useState('');
  const [pendingEditUser, setPendingEditUser] = useState(null);
  const [backgroundRefresh, setBackgroundRefresh] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Fetch users from backend - without showing loading indicator for background refreshes
  const fetchUsers = (isBackgroundRefresh = false) => {
    fetch('https://harvesttogo.is-great.org/back/fetch_all.php', {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        console.log('Fetched users data:', data);
        if (data.status === 'success' && data.users) {
          // Map users to ensure consistent structure
          const mappedUsers = data.users.map(user => ({
            user_id: user.user_id || user.id,
            firstname: user.firstname || '',
            lastname: user.lastname || '',
            email: user.email || '',
            mobile_number: user.mobile_number || '',
            barangay_id: user.barangay_id,
            barangay: user.barangay || 'N/A',
            city: user.city || 'N/A',
            province: user.province || 'Cavite',
            role: parseInt(user.role) || 0,
            status: user.status || 'pending', // Keep as string: 'pending' or 'verified'
            created_at: user.created_at || user.created || '',
            last_login: user.last_login || ''
          }));
          
          // Sort: Admin first, then by created_at desc
          mappedUsers.sort((a, b) => {
            if (a.role === b.role) {
              return (b.created_at || '').localeCompare(a.created_at || '');
            }
            return b.role - a.role; // Admin (1) before user (0)
          });
          
          setUsers(mappedUsers);
          setFilteredUsers(mappedUsers);
        }
      })
      .catch(err => {
        console.error("Error fetching users:", err);
      });
  };
  
  // Fetch barangays
  const fetchBarangays = () => {
    fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php', {
      headers: {
        'Content-Type': 'application/json'
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setBarangays(data.data);
        }
      })
      .catch(err => {
        console.error("Error fetching barangays:", err);
      });
  };

  // Initial fetch
  useEffect(() => {
    fetchUsers();
    fetchBarangays();
  }, []);

  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line
  }, [filters, searchTerm, users, barangayFilter]);

  const applyFilters = () => {
    let filtered = [...users];
    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(user => 
        user.firstname?.toLowerCase().includes(term) ||
        user.lastname?.toLowerCase().includes(term) ||
        user.email?.toLowerCase().includes(term) ||
        `${user.firstname} ${user.lastname}`.toLowerCase().includes(term)
      );
    }
    // Filter by role
    if (filters.role) {
      const roleValue = parseInt(filters.role);
      filtered = filtered.filter(user => user.role === roleValue);
    }
    
    // Filter by status (string comparison)
    if (filters.status) {
      filtered = filtered.filter(user => user.status === filters.status);
    }
    
    // Filter by barangay
    if (barangayFilter) {
      filtered = filtered.filter(user => user.barangay === barangayFilter);
    }
    
    setFilteredUsers(filtered);
  };

  const handleFilterApply = (newFilters) => {
  setFilters(newFilters);
  setModals(prev => ({ ...prev, filter: false }));
  };

  const handleSearch = (e) => setSearchTerm(e.target.value);

  // Table row click: show details modal
  const handleRowClick = (user) => {
    setCurrentUser(user);
    setModals(prev => ({ ...prev, details: true }));
  };

  // Edit button: open edit modal first
  const handleEdit = (user) => {
    setCurrentUser(user);
    setModals(prev => ({ ...prev, edit: true }));
  };

  // Delete button: ask for admin password first
  const handleDelete = (user) => {
    setCurrentUser(user);
    setModals(prev => ({ ...prev, confirmDelete: true }));
  };

  // When edit modal is saved, show admin password modal
  const handleEditSave = (editedUser) => {
    setPendingEditUser(editedUser);
    setModals(prev => ({ ...prev, edit: false, adminPassword: true }));
    setAdminAction('edit');
  };

  // After admin password is verified
  const handleAdminPasswordConfirm = async (password) => {
    setAdminPasswordError('');
    // Only send password, no email
    const formData = new FormData();
    formData.append('password', password);

    try {
      const res = await fetch('https://harvesttogo.is-great.org/back/verify_admin.php', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.authenticated) {
        setModals(prev => ({ ...prev, adminPassword: false }));
        if (adminAction === 'edit' && pendingEditUser) {
          await actuallySaveEdit(pendingEditUser);
          setPendingEditUser(null);
        } else if (adminAction === 'delete') {
          await handleDeleteConfirm();
        }
      } else {
        setAdminPasswordError('Invalid password. Please try again.');
      }
    } catch (err) {
      console.error('Error verifying admin password:', err);
      setAdminPasswordError('Connection error. Please try again.');
    }
  };

  // Actually delete user
  const handleDeleteConfirm = async () => {
    if (!currentUser) return;
    const formData = new FormData();
    formData.append('user_id', currentUser.user_id || currentUser.id);
    try {
      const res = await fetch('https://harvesttogo.is-great.org/back/delete/delete_user.php', {
        method: 'POST',
        body: formData,
        // Remove credentials if causing CORS issues
        // credentials: 'include'
      });
      const data = await res.json();
      if (data.status === 'success') {
        // Hide modals and reset state
        setCurrentUser(null);
        setModals(prev => ({ ...prev, details: false }));
        
        // Refresh data in background
        fetchUsers(true);
        
        showToast('User deleted successfully');
      } else {
        alert(data.message || 'Failed to delete user');
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Connection error. Please try again.');
    }
  };

  // Actually save user edits
  const actuallySaveEdit = async (editedUser) => {
    console.log('Saving user with data:', editedUser);
    try {
      const res = await fetch('https://harvesttogo.is-great.org/back/edit/edit_user.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editedUser),
        // Remove credentials if causing CORS issues
        // credentials: 'include'
      });
      const data = await res.json();
      console.log('Edit response:', data);
      if (data.status === 'success') {
        // Hide modals and reset state
        setCurrentUser(null);
        setModals(prev => ({ ...prev, details: false }));
        
        // Refresh data in background
        fetchUsers(true);
        
        showToast('User updated successfully');
      } else {
        alert(data.message || 'Failed to update user');
      }
    } catch (err) {
      console.error('Error updating user:', err);
      alert('Connection error. Please try again.');
    }
  };

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3300); // 3000ms display + 300ms animation
  };

  return (
    <DashboardLayout>
      <div className="toast-container">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
          />
        ))}
      </div>
      <div className="user-management-container">
        {/* Barangay Filter Dropdown */}
        <div className="barangay-filter-container">
          <select
            id="barangay-filter"
            value={barangayFilter}
            onChange={(e) => setBarangayFilter(e.target.value)}
            className="barangay-filter-select"
          >
            <option value="">All Barangays</option>
            {barangays.map((brgy) => (
              <option key={brgy.id} value={brgy.barangay_name}>
                {brgy.barangay_name} ({brgy.city})
              </option>
            ))}
          </select>
          {barangayFilter && (
            <button
              className="clear-barangay-filter"
              onClick={() => setBarangayFilter('')}
              title="Clear barangay filter"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
        </div>

        <div className="search-filter-container">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>
          <button
            className="filter-button"
            onClick={() => setModals(prev => ({ ...prev, filter: true }))}
          >
            <FaFilter /> Filter
          </button>
        </div>

        <UserTable
          users={filteredUsers}
          onUserAction={(action, user) => {
            if (action === 'edit') handleEdit(user);
            else if (action === 'delete') handleDelete(user);
            else if (action === 'view') handleRowClick(user);
          }}
          onRowClick={handleRowClick}
        />

        {/* Filter Modal */}
        {modals.filter && (
          <UserFilterModal
            isOpen={modals.filter}
            onClose={() => setModals(prev => ({ ...prev, filter: false }))}
            onApply={handleFilterApply}
            filters={filters}
          />
        )}

        {/* Details Modal */}
        {modals.details && currentUser && (
          <UserDetailsModal
            user={currentUser}
            onClose={() => {
              setModals(prev => ({ ...prev, details: false }));
              setCurrentUser(null);
            }}
            onEdit={() => handleEdit(currentUser)}
            onDelete={() => handleDelete(currentUser)}
          />
        )}

        {/* Admin Password Modal */}
        {modals.adminPassword && (
          <AdminPasswordModal
            onConfirm={handleAdminPasswordConfirm}
            onClose={() => setModals(prev => ({ ...prev, adminPassword: false }))}
            error={adminPasswordError}
          />
        )}

        {/* Edit Modal */}
        {modals.edit && currentUser && (
          <UserEditModal
            isOpen={modals.edit}
            onClose={() => setModals(prev => ({ ...prev, edit: false }))}
            user={currentUser}
            onSave={handleEditSave}
            barangays={barangays}
          />
        )}

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          isOpen={modals.confirmDelete && currentUser !== null}
          onClose={() => setModals(prev => ({ ...prev, confirmDelete: false }))}
          onConfirm={() => {
            setModals(prev => ({ ...prev, confirmDelete: false, adminPassword: true }));
            setAdminAction('delete');
          }}
        />
      </div>
    </DashboardLayout>
  );
};

export default UserManagement;
