import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/Signup.css';
import TermsModal from './modals/TermsModal';
import '../styles/TermsModal.css';

const Signup = () => {
    const navigate = useNavigate();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [barangays, setBarangays] = useState([]);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        mobileNumber: '',
        barangayId: '',
        city: '',
        province: '',
        password: '',
        confirmPassword: '',
        terms: false
    });

    const [errors, setErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordCriteria, setPasswordCriteria] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false
    });
    const [showCriteria, setShowCriteria] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Fetch barangays on mount
    useEffect(() => {
        const fetchBarangays = async () => {
            try {
                const response = await fetch('https://harvesttogo.is-great.org/back/get/get_barangays.php');
                const result = await response.json();
                
                if (result.success && result.data) {
                    setBarangays(result.data);
                }
            } catch (error) {
                console.error('Error fetching barangays:', error);
            }
        };

        fetchBarangays();
    }, []);


    // Password strength validation
    const isPasswordStrong = (pwd) => {
        return (
            pwd.length >= 8 &&
            /[A-Z]/.test(pwd) &&
            /[a-z]/.test(pwd) &&
            /\d/.test(pwd)
        );
    };

    // (Removed duplicate handleChange, only the new version with validation and live counter remains)
    // Helper to count only non-space characters
    const countNoSpaces = (str) => (str || '').replace(/\s/g, '').length;

    const showSnackbar = (message, type = 'success') => {
        const snackbar = document.createElement('div');
        snackbar.className = `snackbar ${type}`;
        snackbar.textContent = message;
        document.body.appendChild(snackbar);
        setTimeout(() => snackbar.remove(), 3000);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        let newValue = value;

        if (name === 'firstName' || name === 'lastName') {
            // Only allow letters, hyphen, and spaces
            newValue = newValue.replace(/[^A-Za-z\-\s]/g, '');
            // Max 15 non-space chars
            if (countNoSpaces(newValue) > 15) {
                let trimmed = '';
                let count = 0;
                for (let c of newValue) {
                    if (c !== ' ') count++;
                    if (count > 15) break;
                    trimmed += c;
                }
                newValue = trimmed;
            }
            if (errors[name]) {
                setErrors(prev => ({ ...prev, [name]: '' }));
            }
        }
        
        if (name === 'mobileNumber') {
            newValue = newValue.replace(/[^0-9\s]/g, '');
            if (countNoSpaces(newValue) > 11) {
                let trimmed = '';
                let count = 0;
                for (let c of newValue) {
                    if (c !== ' ') count++;
                    if (count > 11) break;
                    trimmed += c;
                }
                newValue = trimmed;
            }
            if (errors.mobileNumber) {
                setErrors(prev => ({ ...prev, mobileNumber: '' }));
            }
        }

        if (name === 'email') {
            if (errors.email) {
                setErrors(prev => ({ ...prev, email: '' }));
            }
        }

        // Auto-fill city and province when barangay is selected
        if (name === 'barangayId') {
            const selectedBarangay = barangays.find(b => b.id === parseInt(value));
            if (selectedBarangay) {
                setFormData(prev => ({
                    ...prev,
                    barangayId: value,
                    city: selectedBarangay.city,
                    province: selectedBarangay.province
                }));
            } else {
                setFormData(prev => ({
                    ...prev,
                    barangayId: value,
                    city: '',
                    province: ''
                }));
            }
            if (errors.barangayId) {
                setErrors(prev => ({ ...prev, barangayId: '' }));
            }
            return;
        }

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : newValue
        }));
    };

    // Update criteria as user types
    const handlePasswordChange = (e) => {
        const value = e.target.value;
        setFormData(prev => ({
            ...prev,
            password: value
        }));

        setPasswordCriteria({
            length: value.length >= 8,
            uppercase: /[A-Z]/.test(value),
            lowercase: /[a-z]/.test(value),
            number: /\d/.test(value)
        });

        setShowCriteria(value.length > 0 && !isPasswordStrong(value));
        if (errors.password) {
            setErrors(prev => ({ ...prev, password: '' }));
        }
    };


    const validateForm = () => {
        const newErrors = {};

        if (!formData.firstName || !formData.firstName.match(/^[A-Za-z ]+$/)) {
            newErrors.firstName = 'Only letters are allowed';
        }
        if (!formData.lastName || !formData.lastName.match(/^[A-Za-z ]+$/)) {
            newErrors.lastName = 'Only letters are allowed';
        }
        if (!formData.email || !formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
            newErrors.email = 'Please enter a valid email address';
        }
        const mobileDigits = countNoSpaces(formData.mobileNumber);
        if (!formData.mobileNumber) {
            newErrors.mobileNumber = 'Mobile number is required';
        } else if (mobileDigits !== 11) {
            newErrors.mobileNumber = 'Must be exactly 11 digits';
        }
        if (!formData.barangayId) {
            newErrors.barangayId = 'Barangay is required';
        }
        // Password strength checks
        if (!formData.password || !isPasswordStrong(formData.password)) {
            newErrors.password = 'Password must be at least 8 characters, include uppercase, lowercase, and a number.';
        }
        // Password match check
        if (!formData.confirmPassword || formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Password and Confirm Password do not match.';
        }
        if (!formData.terms) {
            newErrors.terms = 'You must agree to the Terms & Conditions';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        console.log('Form submitted with data:', formData);
        setIsLoading(true);

        try {
            if (!validateForm()) {
                setIsLoading(false);
                return;
            }

            if (!formData.terms) {
                setErrors(prev => ({ ...prev, terms: 'Please agree to the Terms and Conditions' }));
                setIsLoading(false);
                return;
            }

            // Prepare data for insert.php
            const dataToSend = {
                firstname: formData.firstName.trim(),
                lastname: formData.lastName.trim(),
                email: formData.email.trim().toLowerCase(),
                mobile_number: formData.mobileNumber.replace(/\s/g, '').trim(),
                barangay_id: parseInt(formData.barangayId),
                password: formData.password,
                confirm_password: formData.confirmPassword
            };

            console.log('Sending data:', dataToSend);

            const response = await fetch('https://harvesttogo.is-great.org/back/insert.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dataToSend)
            });
            
            console.log('Server response status:', response.status);

            const responseText = await response.text();
            console.log('Raw server response:', responseText);

            let data;
            try {
                data = JSON.parse(responseText);
                console.log('Parsed server response:', data);
            } catch (e) {
                console.error('Failed to parse server response:', e);
                throw new Error('Server returned invalid response. Please try again.');
            }

            // Check if the response contains specific error messages
            if (data.message && data.message.includes('Email already exists')) {
                throw new Error('This email is already registered. Please use a different email.');
            }

            if (!response.ok) {
                throw new Error(`Server error: ${data.message || response.statusText}`);
            }

            if (data.status === 'success') {
                // Show success modal
                setIsSuccessModalOpen(true);
            } else {
                throw new Error(data.message || 'Registration failed. Please try again.');
            }
        } catch (error) {
            console.error('Signup Error:', error);
            showSnackbar(error.message || 'An error occurred during registration.', 'error');
            setErrors(prev => ({ ...prev, submit: error.message }));
        } finally {
            setIsLoading(false);
        }
    };

    // Remove checkbox from main form, only allow checking via modal
    const handleTermsClick = (e) => {
        if (!formData.terms) {
            e.preventDefault();
            setIsModalOpen(true);
        }
    };

    // Modal handlers now only open/close modal and set terms
    const handleModalAgree = () => {
        setFormData(prev => ({ ...prev, terms: true }));
        setIsModalOpen(false);
    };

    const handleModalCancel = () => {
        setFormData(prev => ({ ...prev, terms: false }));
        setIsModalOpen(false);
    };


    return (
        <div className="table-container">
            <div className="table-column">
                <div className="signup-box">
                    <form onSubmit={handleSubmit}>
                        {/* Step Indicator */}
                        <div className="step-indicator">
                            <div className="step active">
                                <div className="step-circle">1</div>
                                <div className="step-label">Register</div>
                            </div>
                            <div className="step-line"></div>
                            <div className="step">
                                <div className="step-circle">2</div>
                                <div className="step-label">Verify</div>
                            </div>
                        </div>
                        
                        <h1 className="title">Create Account</h1>
                        
                        <div className="form-row">
                            <div className="form-group" style={{ position: 'relative' }}>
                                <label>First Name</label>
                                <input
                                    type="text"
                                    name="firstName"
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    className={errors.firstName ? 'invalid' : ''}
                                    required
                                    autoComplete="off"
                                    style={{ paddingRight: 48 }}
                                    placeholder="Enter first name"
                                />
                                <span style={{
                                    position: 'absolute',
                                    right: 16,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 12,
                                    color: '#888',
                                    background: 'rgba(255,255,255,0.85)',
                                    borderRadius: 8,
                                    padding: '1px 7px',
                                    pointerEvents: 'none',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                                }}>{countNoSpaces(formData.firstName)}/15</span>
                                {errors.firstName && <div className="error-message">{errors.firstName}</div>}
                            </div>
                            <div className="form-group" style={{ position: 'relative' }}>
                                <label>Last Name</label>
                                <input
                                    type="text"
                                    name="lastName"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    className={errors.lastName ? 'invalid' : ''}
                                    required
                                    autoComplete="off"
                                    style={{ paddingRight: 48 }}
                                    placeholder="Enter last name"
                                />
                                <span style={{
                                    position: 'absolute',
                                    right: 16,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 12,
                                    color: '#888',
                                    background: 'rgba(255,255,255,0.85)',
                                    borderRadius: 8,
                                    padding: '1px 7px',
                                    pointerEvents: 'none',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                                }}>{countNoSpaces(formData.lastName)}/15</span>
                                {errors.lastName && <div className="error-message">{errors.lastName}</div>}
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className={errors.email ? 'invalid' : ''}
                                    required
                                    placeholder="Enter email"
                                />
                                {errors.email && <div className="error-message">{errors.email}</div>}
                            </div>
                            <div className="form-group" style={{ position: 'relative' }}>
                                <label>Mobile Number</label>
                                <input
                                    type="tel"
                                    name="mobileNumber"
                                    value={formData.mobileNumber}
                                    onChange={handleChange}
                                    className={errors.mobileNumber ? 'invalid' : ''}
                                    required
                                    autoComplete="off"
                                    style={{ paddingRight: 48 }}
                                    placeholder="Enter 11 digit number"
                                />
                                <span style={{
                                    position: 'absolute',
                                    right: 16,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 12,
                                    color: '#888',
                                    background: 'rgba(255,255,255,0.85)',
                                    borderRadius: 8,
                                    padding: '1px 7px',
                                    pointerEvents: 'none',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                                }}>{countNoSpaces(formData.mobileNumber)}/11</span>
                                {errors.mobileNumber && <div className="error-message">{errors.mobileNumber}</div>}
                            </div>
                        </div>



                        <div className="form-row">
                            <div className="form-group">
                                <label>Barangay</label>
                                <select
                                    name="barangayId"
                                    value={formData.barangayId}
                                    onChange={handleChange}
                                    className={errors.barangayId ? 'invalid' : ''}
                                    required
                                >
                                    <option value="">Select Barangay</option>
                                    {barangays.map(barangay => (
                                        <option key={barangay.id} value={barangay.id}>
                                            {barangay.barangay_name}
                                        </option>
                                    ))}
                                </select>
                                {errors.barangayId && <div className="error-message">{errors.barangayId}</div>}
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Password</label>
                                <div className="password-input">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handlePasswordChange}
                                        onFocus={() => setShowCriteria(true)}
                                        onBlur={() => setShowCriteria(false)}
                                        required
                                        placeholder="Enter password"
                                    />
                                    <button
                                        type="button"
                                        className="toggle-password"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        <i className={`fas fa-eye${showPassword ? '-slash' : ''}`}></i>
                                    </button>
                                </div>
                                {/* Password criteria feedback */}
                                {showCriteria && (
                                    <ul style={{listStyle: 'none', paddingLeft: 0, margin: '8px 0'}}>
                                        <li id="lengthCriteria" style={{color: passwordCriteria.length ? 'green' : 'red'}}>
                                            <span className="icon">{passwordCriteria.length ? '✓' : '✗'}</span> At least 8 characters
                                        </li>
                                        <li id="uppercaseCriteria" style={{color: passwordCriteria.uppercase ? 'green' : 'red'}}>
                                            <span className="icon">{passwordCriteria.uppercase ? '✓' : '✗'}</span> At least 1 uppercase letter
                                        </li>
                                        <li id="lowercaseCriteria" style={{color: passwordCriteria.lowercase ? 'green' : 'red'}}>
                                            <span className="icon">{passwordCriteria.lowercase ? '✓' : '✗'}</span> At least 1 lowercase letter
                                        </li>
                                        <li id="numberCriteria" style={{color: passwordCriteria.number ? 'green' : 'red'}}>
                                            <span className="icon">{passwordCriteria.number ? '✓' : '✗'}</span> At least 1 number
                                        </li>
                                    </ul>
                                )}
                                {errors.password && <div className="error-message">{errors.password}</div>}
                            </div>
                            <div className="form-group">
                                <label>Confirm Password</label>
                                <div className="password-input">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        required
                                        placeholder="Confirm password"
                                    />
                                    <button
                                        type="button"
                                        className="toggle-password"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                        <i className={`fas fa-eye${showConfirmPassword ? '-slash' : ''}`}></i>
                                    </button>
                                </div>
                                {errors.confirmPassword && <div className="error-message">{errors.confirmPassword}</div>}
                            </div>
                        </div>

                        <div className="terms-container" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                                type="checkbox"
                                id="terms"
                                name="terms"
                                checked={formData.terms}
                                onChange={() => {}} // Prevent direct change
                                onClick={e => {
                                    if (formData.terms) {
                                        // Uncheck if already checked
                                        setFormData(prev => ({ ...prev, terms: false }));
                                    } else {
                                        // Open modal if not checked
                                        e.preventDefault();
                                        setIsModalOpen(true);
                                    }
                                }}
                                style={{ margin: 0 }}
                            />
                            <label htmlFor="terms" className="terms-label" style={{ margin: 0, cursor: 'pointer' }}>I agree to the Terms & Conditions</label>
                            {errors.terms && (
                                <ul style={{ listStyle: 'none', paddingLeft: 0, margin: '8px 0' }}>
                                    <li style={{ color: 'red' }}>
                                        <span className="icon">✗</span> {errors.terms}
                                    </li>
                                </ul>
                            )}
                        </div>

                        <button 
                            type="submit" 
                            className="submit-button"
                            disabled={isLoading}
                        >
                            {isLoading ? 'Signing up...' : 'Sign Up'}
                        </button>

                        <div className="login-link">
                            <Link to="/login">Already have an account? Login</Link>
                        </div>
                    </form>
                </div>
            </div>
            <TermsModal
                isOpen={isModalOpen}
                onClose={handleModalCancel}
                onAgree={handleModalAgree}
                onCancel={handleModalCancel}
            />

            {/* Success Modal */}
            {isSuccessModalOpen && (
                <div className="modal-overlay">
                    <div className="success-modal">
                        <div className="success-icon">
                            <i className="fas fa-check-circle"></i>
                        </div>
                        <h2>Registration Successful</h2>
                        <p>Your account has been created successfully.</p>
                        <p>Please verify your email address to complete the registration process.</p>
                        <button 
                            className="modal-ok-button"
                            onClick={() => {
                                setIsSuccessModalOpen(false);
                                navigate('/verification', { state: { email: formData.email } });
                            }}
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Signup;


