import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import '../Reports.css';

const ReportsFilterModal = ({ show, currentFilters, onApply, onClear, onClose }) => {
  console.log('ReportsFilterModal initializing with currentFilters:', currentFilters);
  
  // Initialize with currentFilters but ensure all keys exist (excluding time period)
  const [filters, setFilters] = useState({
    barangay: currentFilters.barangay || '',
    issueType: currentFilters.issueType || '',
    user: currentFilters.user || '',
    userDisplayName: currentFilters.userDisplayName || '',
    year: currentFilters.year || '',
    month: currentFilters.month || '',
    status: currentFilters.status || ''
  });
  console.log('Initial filters state in modal:', filters);
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Silang Barangays list
  const barangays = [
    "Acacia", "Adlas", "Anahaw I", "Anahaw II", "Balubad", "Balucuc", "Barandal",
    "Batas", "Bayi", "Biga I", "Biga II", "Biluso", "Buguion", "Bulihan",
    "Burol", "Carmen", "Cabangis", "Caluangan", "Canlubang", "Hoyo", "Iba",
    "Inchican", "Kalubkob", "Kaong", "Lalaan I", "Lalaan II", "Litlit",
    "Lucsuhin", "Lumil", "Maguyam", "Malabag", "Mataas Na Burol", "Munting Ilog",
    "Paligawan", "Pasong Langka", "Pooc I", "Pooc II", "Pulong Bunga",
    "Pulong Saging", "Putting Kahoy", "Sabutan", "San Vicente", "Santol",
    "Tartaria", "Tibig", "Tubuan I", "Tubuan II", "Ulat", "Barangay I (Pob.)",
    "Barangay II (Pob.)", "Barangay III (Pob.)", "Barangay IV (Pob.)", "Barangay V (Pob.)"
  ];

  // Issue Types
  const issueTypes = [
    "Tree/Farm Quarantine",
    "System Bug",
    "Camera Issue"
  ];
  
  // Additional issue type variations (for matching but not displayed in dropdown)
  const issueTypeVariations = {
    "System Bug": ["System Bugs", "system bug", "system bugs"],
    "Camera Issue": ["Camera Issues", "camera issue", "camera issues"]
  };

  // Status Options
  const statusOptions = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "ongoing", label: "Ongoing" },
    { value: "resolved", label: "Resolved" },
    { value: "cancelled", label: "Cancelled" }
  ];

  // Fetch users with role 0 when component mounts
  useEffect(() => {
    if (show) {
      fetchUsers();
    }
  }, [show]);

  // Function to fetch users
  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      // Using fetch_all.php which returns all users
      const response = await fetch('https://harvesttogo.is-great.org/back/fetch_all.php');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('User data from fetch_all.php:', data);
      
      if (data.status === 'success' && Array.isArray(data.users)) {
        // Filter to only show non-admin users (role 0 or role 2)
        const filteredUsers = data.users.filter(user => user.role === 0 || user.role === 2);
        setUsers(filteredUsers);
        console.log(`Loaded ${filteredUsers.length} non-admin users from ${data.users.length} total users`);
        
        // If we have a current user filter but no userDisplayName, try to find the matching user
        if (filters.user && !filters.userDisplayName) {
          const matchingUser = filteredUsers.find(user => user.email === filters.user);
          if (matchingUser) {
            console.log('Found matching user object:', matchingUser);
          } else {
            console.warn(`Could not find user object for email: ${filters.user}`);
          }
        }
      } else {
        throw new Error('Invalid response format from fetch_all.php');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
      setError('Could not load users - please try again later');
    } finally {
      setLoading(false);
    }
  };
  
  // Helper function to process user data in different formats
  const processUserData = (data) => {
    // Check if data is valid and convert to array if needed
    if (!data) {
      setUsers([]);
      console.warn('Received empty data from API');
    } else if (Array.isArray(data)) {
      setUsers(data);
      console.log(`Received ${data.length} users as array`);
    } else if (typeof data === 'object') {
      // Handle different object formats
      if (data.users && Array.isArray(data.users)) {
        // If data has a users property that is an array
        setUsers(data.users);
        console.log(`Received ${data.users.length} users from data.users`);
      } else if (data.data && Array.isArray(data.data)) {
        // If data has a data property that is an array
        setUsers(data.data);
        console.log(`Received ${data.data.length} users from data.data`);
      } else {
        // Convert object to array if needed (some APIs return objects with numeric keys)
        const usersArray = Object.values(data);
        setUsers(Array.isArray(usersArray) ? usersArray : []);
        console.log(`Converted object to array, got ${usersArray.length} users`);
      }
    } else {
      setUsers([]);
      console.warn(`Unexpected data format: ${typeof data}`);
    }
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // If this is a user selection, capture the display name
    if (name === 'user') {
      if (value) {
        // Get the selected option element
        const selectedOption = e.target.options[e.target.selectedIndex];
        
        // Get the display name from the data attribute or use the option text
        const displayName = selectedOption.dataset.displayName || selectedOption.text;
        console.log(`Selected user: ${value}, display name: ${displayName}`);
        
        // Find the matching user object for additional validation
        const selectedUser = users.find(user => user.email === value);
        if (selectedUser) {
          console.log('Found matching user object:', selectedUser);
        } else {
          console.warn(`Could not find user object for email: ${value}`);
        }
        
        // Store both the email value and the display name
        setFilters({ 
          ...filters, 
          [name]: value,
          userDisplayName: displayName 
        });
      } else {
        // Handle "All Users" selection (empty value)
        console.log('Clearing user selection');
        setFilters({ 
          ...filters, 
          user: '',
          userDisplayName: '' 
        });
      }
    } else {
      // For other fields, just use the value directly
      console.log(`Setting ${name} to ${value}`);
      setFilters({ ...filters, [name]: value });
    }
  };

  // Apply filters and close modal
  const handleApply = (e) => {
    if (e) e.preventDefault(); // Prevent form submission
    console.log('Processing filters from modal:', filters);
    
    // Clean up and validate filters
    const cleanedFilters = {
      // Barangay: ensure it's in the valid list
      barangay: filters.barangay && barangays.includes(filters.barangay.trim()) 
        ? filters.barangay.trim() 
        : '',
        
      // Issue type: ensure it's in the valid list with case-insensitive matching
      // and handling singular/plural forms
      issueType: filters.issueType ? (() => {
        const inputType = filters.issueType.trim();
        
        // First check for exact match
        if (issueTypes.includes(inputType)) {
          return inputType;
        }
        
        // Then try case-insensitive match against main types
        const lowerInputType = inputType.toLowerCase();
        const matchingType = issueTypes.find(type => type.toLowerCase() === lowerInputType);
        if (matchingType) return matchingType;
        
        // Finally check variations
        for (const [mainType, variations] of Object.entries(issueTypeVariations)) {
          if (variations.includes(inputType) || variations.some(v => v.toLowerCase() === lowerInputType)) {
            return mainType; // Return the canonical form
          }
        }
        
        return ''; // No match found
      })() : '',
        
      // User: ensure it matches a valid user
      user: filters.user && users.some(u => u.email === filters.user.trim())
        ? filters.user.trim()
        : '',
        
      // User display name: use what was captured in handleChange, without strict validation
      // This allows matching by display name in the backend/filtering logic
      userDisplayName: filters.userDisplayName ? filters.userDisplayName.trim() : '',
        
      // Year and Month filters
      year: filters.year || '',
      month: filters.month || '',
        
      // Status: ensure it's a valid status
      status: filters.status && statusOptions.some(opt => opt.value === filters.status)
        ? filters.status
        : ''
    };
    
    // Log what filters were actually applied
    const appliedFilters = Object.entries(cleanedFilters)
      .filter(([_, value]) => value !== '')
      .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});
      
    console.log('Filters being applied:', appliedFilters);
    
    // Call the onApply callback with the cleaned filters
    onApply(cleanedFilters);
  };

  // Clear all filters (time period is handled separately)
  const handleClear = (e) => {
    if (e) e.preventDefault(); // Prevent form submission
    const clearedFilters = {
      barangay: '',
      issueType: '',
      user: '',
      userDisplayName: '',
      year: '',
      month: '',
      status: ''
    };
    setFilters(clearedFilters);
    onClear();
  };

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div className="user-details-modal-content" style={{ 
        position: 'relative',
        width: '700px',
        maxWidth: '90%',
        display: 'flex',
        flexDirection: 'column',
        height: 'auto',
        maxHeight: '90vh'
      }}>
        {/* Close button remains the same */}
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
            zIndex: 2
          }}
          onClick={onClose}
        >
          &#10005;
        </button>

        <div className="modal-header">
          <h2 className="modal-title">
            <i className="fas fa-filter"></i>
            Filter Reports
          </h2>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleApply(e); }}>
          <div className="user-details-body" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '20px',
            padding: '25px 30px',
            maxHeight: 'calc(90vh - 180px)',
            overflowY: 'auto'
          }}>
            {/* Barangay */}
            <div className="detail-item">
              <div className="detail-icon">
                <i className="fas fa-map-marker-alt"></i>
              </div>
              <div className="detail-content">
                <label>Barangay</label>
                <select
                  name="barangay"
                  className="filter-input"
                  value={filters.barangay}
                  onChange={handleChange}
                >
                  <option value="">All Barangays</option>
                  {barangays.map(barangay => (
                    <option key={barangay} value={barangay}>{barangay}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Year */}
            <div className="detail-item">
              <div className="detail-icon">
                <i className="fas fa-calendar-day"></i>
              </div>
              <div className="detail-content">
                <label>Year</label>
                <select
                  name="year"
                  className="filter-input"
                  value={filters.year}
                  onChange={handleChange}
                >
                  <option value="">All Years</option>
                  {[2023, 2024, 2025].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Month */}
            <div className="detail-item">
              <div className="detail-icon">
                <i className="fas fa-calendar"></i>
              </div>
              <div className="detail-content">
                <label>Month</label>
                <select
                  name="month"
                  className="filter-input"
                  value={filters.month}
                  onChange={handleChange}
                >
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i} value={i}>
                      {new Date(0, i).toLocaleString('en-US', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Issue Type */}
            <div className="detail-item">
              <div className="detail-icon">
                <i className="fas fa-exclamation-circle"></i>
              </div>
              <div className="detail-content">
                <label>Issue Type</label>
                <select
                  name="issueType"
                  className="filter-input"
                  value={filters.issueType}
                  onChange={handleChange}
                >
                  <option value="">All Issue Types</option>
                  {issueTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* User */}
            <div className="detail-item">
              <div className="detail-icon">
                <i className="fas fa-user"></i>
              </div>
              <div className="detail-content">
                <label>User</label>
                <select
                  name="user"
                  className="filter-input"
                  value={filters.user}
                  onChange={handleChange}
                  disabled={loading}
                >
                  <option value="">All Users</option>
                  {Array.isArray(users) && users.length > 0 ? (
                    users.map((user) => {
                      const displayName = `${user.firstname || ''} ${user.lastname || ''}`.trim() || user.email;
                      return (
                        <option key={user.id || user.user_id} value={user.email} data-display-name={displayName}>
                          {displayName}
                        </option>
                      );
                    })
                  ) : (
                    <option value="" disabled>{loading ? 'Loading users...' : 'No users available'}</option>
                  )}
                </select>
              </div>
            </div>

            {/* Status */}
            <div className="detail-item">
              <div className="detail-icon">
                <i className="fas fa-info-circle"></i>
              </div>
              <div className="detail-content">
                <label>Status</label>
                <select
                  name="status"
                  className="filter-input"
                  value={filters.status}
                  onChange={handleChange}
                >
                  <option value="">All Statuses</option>
                  {statusOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-actions" style={{
            borderTop: '1px solid #e0e0e0',
            padding: '16px',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            background: '#fff'
          }}>
            <button
              type="button"
              className="secondary-button"
              onClick={handleClear}
              style={{
                padding: '8px 16px',
                background: '#f0f0f0',
                border: '1px solid #ccc',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Clear Filter
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={handleApply}
              style={{
                padding: '8px 16px',
                background: '#347928',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Apply Filter
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

ReportsFilterModal.propTypes = {
  show: PropTypes.bool.isRequired,
  currentFilters: PropTypes.object.isRequired,
  onApply: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired
};

export default ReportsFilterModal;
            