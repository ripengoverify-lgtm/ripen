import React, { useState } from 'react';
import ProfileForm from './ProfileForm';

const ProfileCard = ({ userData, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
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

  console.log('userData:', userData);

  const getStatus = () => {
    // Default to Active
    let status = 'Active';
    const lastOnline = userData?.last_online || userData?.created;
    if (lastOnline) {
      const lastDate = new Date(lastOnline.replace(' ', 'T'));
      const now = new Date();
      const diffTime = now - lastDate;
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      if (!isNaN(diffDays) && diffDays >= 90) {
        status = 'Inactive';
      }
    }
    return status;
  };

  const getRoleName = (roleId) => {
    const roles = {
      1: 'Super Admin',
      2: 'Admin',
      3: 'Staff',
      4: 'Farmer'
    };
    return roles[roleId] || 'User';
  };

  // Compose profile items as in the HTML
  const items = [
    {
      icon: 'user',
      label: 'Name',
      value: userData?.firstname && userData?.lastname
        ? `${userData.firstname} ${userData.lastname}` : 'N/A'
    },
    {
      icon: 'envelope',
      label: 'Email',
      value: userData?.email || 'N/A'
    },
    {
      icon: 'birthday-cake',
      label: 'Date of Birth',
      value: userData?.birthday || 'N/A'
    },
    {
      icon: 'phone',
      label: 'Contact Number',
      value: userData?.mobile_number || 'N/A'
    },
    {
      icon: 'shield',
      label: 'Role',
      value: userData?.role === 1 ? 'Admin' : 'User'
    },
    {
      icon: 'check-circle',
      label: 'Status',
      value: userData?.status === 1 || userData?.status === 'active' ? 'Active' : 'Inactive'
    },
    {
      icon: 'flag',
      label: 'Province',
      value: userData?.province || 'N/A',
      editable: false // Assuming province is not editable
    }
  ];

  const handleEditComplete = (updatedData) => {
    onUpdate(updatedData);
    setIsEditing(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const updatedData = {
      firstname: formData.firstName,
      lastname: formData.lastName,
      email: formData.email,
      mobile_number: formData.mobile_number,
      birthday: formData.birthday,
      barangay: formData.barangay,
      city: formData.city,
      province: 'Cavite' // Always Cavite
    };
    // ...rest of your code...
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // When edit button is clicked:
  const handleEdit = () => {
    setFormData({
      firstName: userData.firstName || userData.firstname || '',
      lastName: userData.lastName || userData.lastname || '',
      email: userData.email || '',
      mobile_number: userData.mobile_number || '',
      birthday: userData.birthday || '',
      barangay: userData.barangay || '',
      city: userData.city || '',
      password: '',
      confirmPassword: ''
    });
    setIsEditing(true);
  };

  if (isEditing) {
    return (
      <ProfileForm 
        userData={userData}
        onSubmit={handleEditComplete}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  // Avatar initial
  const avatarInitial = (userData?.firstname || 'A')[0];

  return (
    <div className="profile-card">
      <div className="profile-details">
        <div><strong>Name:</strong><br />{userData?.firstname} {userData?.lastname}</div>
        <div><strong>Email:</strong><br />{userData?.email}</div>
        <div><strong>Date of Birth:</strong><br />{userData?.birthday}</div>
        <div><strong>Contact Number:</strong><br />{userData?.mobile_number}</div>
        <div><strong>Barangay:</strong><br />{userData?.barangay}</div>
        <div><strong>City:</strong><br />{userData?.city}</div>
        <div><strong>Province:</strong><br />{userData?.province}</div>
        <div><strong>Role:</strong><br />{userData?.role === 1 ? 'Admin' : 'User'}</div>
        <div><strong>Status:</strong><br />{userData?.status === 1 || userData?.status === 'active' ? 'Active' : 'Inactive'}</div>
      </div>
    </div>
  );
};

export default ProfileCard;
