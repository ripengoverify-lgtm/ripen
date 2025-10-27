import React, { useState, useEffect } from 'react';
import { FaUser, FaEnvelope, FaBirthdayCake, FaPhone, FaLock } from 'react-icons/fa';

const ProfileForm = ({ userData, onCancel, onSubmit }) => {
  const [formData, setFormData] = useState({
    firstname: userData?.firstname || '',
    lastname: userData?.lastname || '',
    email: userData?.email || '',
    mobile_number: userData?.mobile_number || '',
    birthday: userData?.birthday || '',
    barangay: userData?.barangay || '',
    city: userData?.city || '',
    password: '',
    confirm_password: ''
  });

  useEffect(() => {
    setFormData({
      firstname: userData?.firstname || '',
      lastname: userData?.lastname || '',
      email: userData?.email || '',
      mobile_number: userData?.mobile_number || '',
      birthday: userData?.birthday || '',
      barangay: userData?.barangay || '',
      city: userData?.city || '',
      password: '',
      confirm_password: ''
    });
  }, [userData]);

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Name validation
    if (formData.firstname.length > 15) {
      newErrors.firstname = 'First name must be 15 characters or less';
    }
    if (formData.lastname.length > 15) {
      newErrors.lastname = 'Last name must be 15 characters or less';
    }

    // Email validation
    const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\\.com$/i;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Must be a valid email address ending with .com';
    }

    // Phone validation
    const phoneRegex = /^[0-9]{11}$/;
    if (!phoneRegex.test(formData.mobile_number)) {
      newErrors.mobile_number = 'Must be 11 digits';
    }

    // Password validation
    if (formData.password || formData.confirm_password) {
      if (formData.password !== formData.confirm_password) {
        newErrors.confirm_password = 'Passwords do not match';
      }
      if (formData.password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const updatedData = {
      firstname: formData.firstname,
      lastname: formData.lastname,
      email: formData.email,
      mobile_number: formData.mobile_number,
      birthday: formData.birthday,
      barangay: formData.barangay,
      city: formData.city,
      province: 'Cavite'
    };
    if (validateForm()) {
      // Remove password fields if they're empty
      const submitData = { ...formData };
      if (!submitData.password) {
        delete submitData.password;
        delete submitData.confirm_password;
      }
      onSubmit({ ...userData, ...submitData });
    }
  };

  console.log('userData:', userData);

  return (
    <form id="profileForm" onSubmit={handleSubmit}>
      <div className="form-group">
        <span className="form-icon"><FaUser /></span>
        <label>First Name</label>
        <input
          type="text"
          name="firstname"
          value={formData.firstname}
          onChange={handleChange}
          required
        />
        {errors.firstname && <div className="error-message">{errors.firstname}</div>}
        <span className="char-count">{formData.firstname.length}/15</span>
      </div>

      <div className="form-group">
        <span className="form-icon"><FaUser /></span>
        <label>Last Name</label>
        <input
          type="text"
          name="lastname"
          value={formData.lastname}
          onChange={handleChange}
          required
        />
        {errors.lastname && <div className="error-message">{errors.lastname}</div>}
        <span className="char-count">{formData.lastname.length}/15</span>
      </div>

      <div className="form-group">
        <span className="form-icon"><FaEnvelope /></span>
        <label>Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          required
        />
        {errors.email && <div className="error-message">{errors.email}</div>}
      </div>

      <div className="form-group">
        <span className="form-icon"><FaPhone /></span>
        <label>Mobile Number</label>
        <input
          type="tel"
          name="mobile_number"
          value={formData.mobile_number}
          onChange={handleChange}
          pattern="[0-9]{11}"
          placeholder="Enter mobile number"
          required
        />
        {errors.mobile_number && <div className="error-message">{errors.mobile_number}</div>}
      </div>

      <div className="form-group">
        <span className="form-icon"><FaBirthdayCake /></span>
        <label>Birthday</label>
        <input
          type="date"
          name="birthday"
          value={formData.birthday}
          onChange={handleChange}
          required
        />
        {errors.birthday && <div className="error-message">{errors.birthday}</div>}
      </div>

      <div className="form-group">
        <span className="form-icon"><FaLock /></span>
        <label>New Password</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Leave blank to keep current password"
        />
        {errors.password && <div className="error-message">{errors.password}</div>}
      </div>

      <div className="form-group">
        <span className="form-icon"><FaLock /></span>
        <label>Confirm Password</label>
        <input
          type="password"
          name="confirm_password"
          value={formData.confirm_password}
          onChange={handleChange}
          placeholder="Leave blank to keep current password"
        />
        {errors.confirm_password && <div className="error-message">{errors.confirm_password}</div>}
      </div>

      <div className="form-group">
        <label>Province</label>
        <input
          type="text"
          name="province"
          value="Cavite"
          readOnly
        />
      </div>

      <div className="form-group form-buttons">
        <button type="button" className="button cancel" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button">
          Save Changes
        </button>
      </div>
    </form>
  );
};

export default ProfileForm;

<ProfileForm 
  userData={userData}
  onSubmit={handleEditComplete}
  onCancel={() => setIsEditing(false)}
/>
