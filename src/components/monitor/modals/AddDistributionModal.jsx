import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import '../Monitor.css';

const AddDistributionModal = ({ show, onClose, items: initialItems, onSuccess, distribution }) => {
  const [formData, setFormData] = useState({
    farmer: '',
    farmerId: null,
    farmerName: '',
    barangay: '',
    barangayId: null,
    supportType: '',
    quantity: '1.00',
    dateGiven: new Date().toISOString().split('T')[0],
    givenBy: '',
    remarks: ''
  });
  const [users, setUsers] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [items, setItems] = useState(initialItems);
  const [givenByOptions, setGivenByOptions] = useState([]);
  const [loadingGivenBy, setLoadingGivenBy] = useState(false);
  const [isBarangayEditable, setIsBarangayEditable] = useState(false);
  const [toast, setToast] = useState('');

  // Fetch farmers (both database users and custom farmers)
  useEffect(() => {
    fetch('https://harvesttogo.is-great.org/back/get/get_all_farmers.php')
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') setUsers(data.users || []);
      })
      .catch(err => console.error('Error fetching farmers:', err));
  }, []);

  // Fetch barangays
  useEffect(() => {
    fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php')
      .then(res => res.json())
      .then(data => {
        if (data.success) setBarangays(data.data || []);
      })
      .catch(err => console.error('Error fetching barangays:', err));
  }, []);

  // Always fetch latest items and given by when modal opens
  useEffect(() => {
    if (show) {
      // Fetch items
      fetch('https://harvesttogo.is-great.org/back/get/get_items.php')
        .then(res => res.json())
        .then(data => {
          if (data.success) setItems(data.items || []);
        });

      // Fetch given by
      setLoadingGivenBy(true);
      fetch('https://harvesttogo.is-great.org/back/get/get_givenby.php')
        .then(res => res.json())
        .then(data => {
          if (data.success) setGivenByOptions(data.given_by_list || []);
          setLoadingGivenBy(false);
        })
        .catch(() => {
          setGivenByOptions([]);
          setLoadingGivenBy(false);
        });
    }
  }, [show]);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  // When modal opens, if a farmer is already selected, update barangay
  useEffect(() => {
    if (show && formData.farmer) {
      const selectedUser = users.find(
        user => String(user.id) === String(formData.farmer)
      );
      if (selectedUser && formData.barangay !== selectedUser.barangay) {
        setFormData(prev => ({
          ...prev,
          barangay: selectedUser.barangay || ''
        }));
      }
    }
  }, [show, users, formData.farmer]);

  // If distribution prop is provided (i.e., on edit), populate the form with its data
  useEffect(() => {
    if (show && distribution) {
      const givenByName = givenByOptions.find(gb => String(gb.given_by_id) === String(distribution.given_by))?.name || distribution.given_by;
      setFormData({
        farmer: distribution.farmer_id,
        barangay: distribution.barangay || '',
        supportType: distribution.support_type,
        quantity: distribution.quantity,
        dateGiven: distribution.date_given.split(' ')[0],
        givenBy: givenByName,
        remarks: distribution.remarks || ''
      });
    }
  }, [show, distribution, givenByOptions]);

  const customSelectStyles = {
    control: (base) => ({
      ...base,
      minHeight: '42px',
      border: '1px solid #e5e7eb',
      borderRadius: '6px',
      boxShadow: 'none',
      '&:hover': {
        border: '1px solid #e5e7eb',
      }
    }),
    placeholder: (base) => ({
      ...base,
      color: '#9ca3af',
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected ? '#347928' : state.isFocused ? '#f3f4f6' : 'white',
      color: state.isSelected ? 'white' : '#1f2937',
    })
  };

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const userData = JSON.parse(localStorage.getItem('user_data'));
      if (!userData?.user_id) throw new Error('User not logged in');

      // Debug: Log form data
      console.log('Form Data on Submit:', {
        farmerId: formData.farmerId,
        farmerName: formData.farmerName,
        barangay: formData.barangay,
        barangayId: formData.barangayId,
        isBarangayEditable
      });

      // Validate farmer name (either selected or typed)
      if (!formData.farmerName || !formData.farmerName.trim()) {
        throw new Error('Please enter or select a farmer name');
      }

      // If custom farmer (no farmerId), validate full name format
      if (!formData.farmerId) {
        const nameParts = formData.farmerName.trim().split(' ').filter(part => part.length > 0);
        if (nameParts.length < 2) {
          throw new Error(`Please enter full name (First and Last name). Current: "${formData.farmerName.trim()}"`);
        }
      }

      // Validate barangay for custom farmers
      if (!formData.farmerId && !formData.barangayId) {
        throw new Error('⚠️ Barangay is required for custom farmer. Please select a barangay from the dropdown.');
      }

      if (!formData.supportType.trim()) throw new Error('Please enter support type');
      if (!formData.quantity || formData.quantity <= 0) throw new Error('Please enter a valid quantity');
      if (!formData.dateGiven) throw new Error('Please select date given');

      // Add new support type to items DB if not in dropdown
      let supportTypeValue = formData.supportType.trim();
      let itemId = null;
      const existingItem = items.find(item => item.name.toLowerCase() === supportTypeValue.toLowerCase());
      if (!existingItem) {
        // Add to DB
        const addItemRes = await fetch('https://harvesttogo.is-great.org/back/add/add_item.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: supportTypeValue })
        });
        const addItemData = await addItemRes.json();
        if (addItemData.success && addItemData.item_id) {
          itemId = addItemData.item_id;
          fetch('https://harvesttogo.is-great.org/back/get/get_items.php')
            .then(res => res.json())
            .then(data => {
              if (data.success) setItems(data.items || []);
            });
        }
      } else {
        itemId = existingItem.id;
      }

      // Find the givenById by name from existing options only
      let givenByValue = formData.givenBy.trim();
      let givenById = null;
      
      if (givenByValue) {
        const existingGivenBy = givenByOptions.find(
          gb => gb.name.toLowerCase() === givenByValue.toLowerCase()
        );
        
        if (existingGivenBy) {
          givenById = existingGivenBy.given_by_id;
        } else {
          throw new Error('Please select a valid "Given By" option from the list.');
        }
      } else {
        throw new Error('Please select "Given By".');
      }

      // Save distribution
      const response = await fetch('https://harvesttogo.is-great.org/back/add/add_distribution.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmer_id: formData.farmerId,
          custom_farmer_name: !formData.farmerId ? formData.farmerName.trim() : null,
          custom_barangay_id: (!formData.farmerId && formData.barangayId) ? formData.barangayId : null,
          support_type: formData.supportType.trim(),
          quantity: parseFloat(formData.quantity).toFixed(2),
          date_given: formData.dateGiven,
          remarks: formData.remarks || '',
          given_by: givenByValue,
          current_user_id: userData.user_id
        })
      });

      const data = await response.json();

      if (data.success) {
        onSuccess('Distribution added successfully!', 'success');
        onClose();
      } else {
        throw new Error(data.message || 'Failed to add distribution');
      }
    } catch (error) {
      console.error('Error saving distribution:', error);
      onSuccess(error.message, 'error');
    }
  };

  // Handle farmer change (when selected from dropdown or created)
  const handleFarmerSelect = (selectedOption) => {
    if (!selectedOption) {
      setFormData(prev => ({
        ...prev,
        farmerId: null,
        farmerName: '',
        barangay: '',
        barangayId: null
      }));
      setIsBarangayEditable(true);
      return;
    }

    // Check if this is an existing user from database
    const selectedUser = users.find(u => String(u.user_id || u.id) === String(selectedOption.value));
    
    if (selectedUser) {
      // Existing farmer from database/custom
      setFormData(prev => ({
        ...prev,
        farmerId: selectedUser.user_id || selectedUser.id,
        farmerName: `${selectedUser.firstname} ${selectedUser.lastname}`,
        barangay: selectedUser.barangay || '',
        barangayId: selectedUser.barangay_id || null
      }));
      setIsBarangayEditable(false); // Existing farmer - barangay locked
    } else {
      // Newly created custom farmer (typed by user)
      setFormData(prev => ({
        ...prev,
        farmerId: null,
        farmerName: selectedOption.label, // Use the typed value
        barangay: '',
        barangayId: null
      }));
      setIsBarangayEditable(true); // New custom farmer - barangay editable
    }
  };

  // Handle manual farmer name typing
  const handleFarmerInputChange = (inputValue) => {
    // Check if typed name matches any existing farmer
    const matchedFarmer = users.find(
      u => `${u.firstname} ${u.lastname}`.toLowerCase() === inputValue.toLowerCase()
    );

    if (matchedFarmer) {
      // Matched existing farmer - lock barangay
      setFormData(prev => ({
        ...prev,
        farmerId: matchedFarmer.user_id || matchedFarmer.id,
        farmerName: inputValue,
        barangay: matchedFarmer.barangay || '',
        barangayId: matchedFarmer.barangay_id || null
      }));
      setIsBarangayEditable(false);
    } else {
      // Custom name - allow barangay selection
      setFormData(prev => ({
        ...prev,
        farmerId: null,
        farmerName: inputValue,
        barangayId: null
      }));
      setIsBarangayEditable(true);
    }
  };

  // Helper to get option object for CreatableSelect
  const getOption = (options, value) => {
    if (!value) return null;
    const found = options.find(opt => opt.value === value);
    return found || { value, label: value };
  };

  // Helper to clear all fields and close modal
  const handleCloseAndClear = () => {
    setFormData({
      farmer: '',
      farmerId: null,
      farmerName: '',
      barangay: '',
      barangayId: null,
      supportType: '',
      quantity: '1.00',
      dateGiven: new Date().toISOString().split('T')[0],
      givenBy: '',
      remarks: ''
    });
    setIsBarangayEditable(false);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div
        className="user-details-modal-content"
        style={{
          position: 'relative',
          maxWidth: 700,
          width: '100%',
          borderRadius: 16,
          boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
          background: '#fff',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* X Close Button in upper right corner inside modal */}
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
          onClick={handleCloseAndClear}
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
          <h2 className="modal-title">
            <i className="fas fa-plus-square" style={{ marginRight: 8 }}></i>
            {distribution ? 'Edit Distribution Record' : 'Add Distribution Record'}
          </h2>
        </div>
        <div className="user-details-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Farmer Name *</label>
                <CreatableSelect
                  isClearable
                  onChange={handleFarmerSelect}
                  onInputChange={(inputValue, action) => {
                    // When user types, immediately check if it matches existing farmer
                    if (action.action === 'input-change') {
                      handleFarmerInputChange(inputValue);
                    }
                  }}
                  options={users.map(user => ({
                    value: user.user_id || user.id,
                    label: `${user.firstname} ${user.lastname}`,
                    barangay: user.barangay
                  }))}
                  placeholder="Type or select farmer name"
                  styles={customSelectStyles}
                  value={formData.farmerName ? {
                    value: formData.farmerId,
                    label: formData.farmerName
                  } : null}
                  formatCreateLabel={(inputValue) => `Create: "${inputValue}"`}
                  onBlur={() => {
                    // On blur, if there's a typed value but no selection, treat as custom farmer
                    if (!formData.farmerId && formData.farmerName) {
                      setIsBarangayEditable(true);
                    }
                  }}
                />
              </div>

              <div className="form-group">
                <label>
                  Barangay *
                  {isBarangayEditable && (
                    <span style={{color: '#ef4444', fontSize: '12px', marginLeft: '8px'}}>
                      (Please select)
                    </span>
                  )}
                </label>
                {isBarangayEditable ? (
                  <Select
                    isClearable
                    onChange={(newValue) => {
                      setFormData(prev => ({
                        ...prev,
                        barangay: newValue?.label || '',
                        barangayId: newValue?.value || null
                      }));
                    }}
                    options={barangays.map(brgy => ({
                      value: brgy.id,
                      label: brgy.barangay_name
                    }))}
                    placeholder="🔽 Click to select barangay"
                    styles={{
                      ...customSelectStyles,
                      control: (base) => ({
                        ...customSelectStyles.control(base),
                        borderColor: formData.barangayId ? '#10b981' : '#f59e0b',
                        borderWidth: '2px'
                      })
                    }}
                    value={formData.barangayId ? {
                      value: formData.barangayId,
                      label: formData.barangay
                    } : null}
                    menuIsOpen={undefined}
                  />
                ) : (
                  <input
                    type="text"
                    className="filter-input"
                    value={formData.barangay}
                    readOnly
                    style={{backgroundColor: '#f5f5f5', cursor: 'not-allowed'}}
                    placeholder="Auto-filled from selected farmer"
                  />
                )}
              </div>

              <div className="form-group">
                <label>Quantity *</label>
                <input
                  type="number"
                  className="filter-input"
                  value={formData.quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                  onBlur={(e) => {
                    const value = parseFloat(e.target.value);
                    if (!isNaN(value)) {
                      setFormData(prev => ({ ...prev, quantity: value.toFixed(2) }));
                    }
                  }}
                  step="0.01"
                  min="0.01"
                  required
                />
              </div>

              <div className="form-group">
                <label>Date Given</label>
                <input
                  type="date"
                  className="filter-input"
                  value={formData.dateGiven}
                  onChange={(e) => setFormData(prev => ({ ...prev, dateGiven: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Support Type</label>
                <CreatableSelect
                  isClearable
                  onChange={(newValue) => setFormData(prev => ({
                    ...prev,
                    supportType: newValue?.value || ''
                  }))}
                  options={items.map(item => ({
                    value: item.name,
                    label: item.name
                  }))}
                  placeholder="Type or select support type"
                  styles={customSelectStyles}
                  value={formData.supportType ? { value: formData.supportType, label: formData.supportType } : null}
                />
              </div>

              <div className="form-group">
                <label>Given By</label>
                <Select
                  isClearable
                  isSearchable={false}
                  isDisabled={loadingGivenBy}
                  isLoading={loadingGivenBy}
                  onChange={(newValue) => setFormData(prev => ({
                    ...prev,
                    givenBy: newValue?.value || ''
                  }))}
                  options={givenByOptions.map(option => ({
                    value: option.name,
                    label: option.name
                  }))}
                  placeholder="Select given by"
                  styles={customSelectStyles}
                  value={formData.givenBy ? { value: formData.givenBy, label: formData.givenBy } : null}
                />
              </div>

              <div className="form-group remarks">
                <label>Remarks</label>
                <textarea
                  className="filter-input"
                  value={formData.remarks}
                  onChange={(e) => setFormData(prev => ({ ...prev, remarks: e.target.value }))}
                  placeholder="Remarks (optional)"
                  rows={4}
                />
              </div>
            </div>
            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button type="button" className="btn-secondary" onClick={handleCloseAndClear}>
                <i className="fas fa-times"></i> Cancel
              </button>
              <button type="submit" className="btn-primary">
                <i className="fas fa-save"></i> {distribution ? 'Update Distribution' : 'Save Distribution'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

AddDistributionModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  items: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string
  })).isRequired,
  onSuccess: PropTypes.func.isRequired,
  distribution: PropTypes.object
};

export default AddDistributionModal;
