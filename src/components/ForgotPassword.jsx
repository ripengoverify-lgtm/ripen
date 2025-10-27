import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/ForgotPassword.css';
import logoImage from '../assets/logo2.png';

const ForgotPassword = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        verificationCode: '',
        password: '',
        confirmPassword: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [step, setStep] = useState(1); // 1: Enter email, 2: Enter code, 3: Reset password
    const [resendTimeout, setResendTimeout] = useState(false);
    const [passwordCriteria, setPasswordCriteria] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false
    });
    const [showCriteria, setShowCriteria] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear any errors when user is typing
        if (error) {
            setError('');
        }
    };

    const handlePasswordChange = (e) => {
        const value = e.target.value;
        setFormData(prev => ({
            ...prev,
            password: value
        }));

        // Update password criteria validation
        setPasswordCriteria({
            length: value.length >= 8,
            uppercase: /[A-Z]/.test(value),
            lowercase: /[a-z]/.test(value),
            number: /\d/.test(value)
        });

        setShowCriteria(value.length > 0);
    };

    const showSnackbar = (message, type) => {
        const existingSnackbar = document.querySelector('.snackbar');
        if (existingSnackbar) existingSnackbar.remove();

        const snackbar = document.createElement('div');
        snackbar.className = `snackbar ${type}`;
        snackbar.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            padding: 12px 24px;
            border-radius: 4px;
            color: white;
            background-color: ${type === 'error' ? '#dc3545' : '#347928'};
            z-index: 1000;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        `;
        snackbar.textContent = message;
        document.body.appendChild(snackbar);
        setTimeout(() => snackbar.remove(), 3000);
    };

    const isPasswordStrong = (pwd) => {
        return (
            pwd.length >= 8 &&
            /[A-Z]/.test(pwd) &&
            /[a-z]/.test(pwd) &&
            /\d/.test(pwd)
        );
    };

    const handleSendResetLink = async (e) => {
        if (e) e.preventDefault();
        setIsLoading(true);
        setError('');

        if (!formData.email) {
            setError('Please enter your email');
            setIsLoading(false);
            return;
        }

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('email', formData.email);
            formDataToSend.append('action', 'request');

            const response = await fetch('https://harvesttogo.is-great.org/back/forgot-password.php', {
                method: 'POST',
                body: formDataToSend
            });

            // Check if response is OK before trying to parse JSON
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Response error:', errorText);
                throw new Error(`Server responded with status: ${response.status}. Details: ${errorText}`);
            }

            const data = await response.json();

            if (data.status === 'success') {
                showSnackbar('Verification code sent to your email', 'success');
                setStep(2); // Move to enter verification code
            } else {
                setError(data.message || 'Failed to send reset link');
                showSnackbar(data.message || 'Failed to send reset link', 'error');
            }
        } catch (error) {
            console.error(error);
            setError('An error occurred. Please try again.');
            showSnackbar('An error occurred. Please try again.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyCode = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        if (!formData.verificationCode) {
            setError('Please enter the verification code');
            setIsLoading(false);
            return;
        }

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('email', formData.email);
            formDataToSend.append('code', formData.verificationCode);
            formDataToSend.append('action', 'verify');

            const response = await fetch('https://harvesttogo.is-great.org/back/forgot-password.php', {
                method: 'POST',
                body: formDataToSend
            });

            // Check if response is OK before trying to parse JSON
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Response error:', errorText);
                throw new Error(`Server responded with status: ${response.status}. Details: ${errorText}`);
            }

            const data = await response.json();

            if (data.status === 'success') {
                showSnackbar('Code verified successfully', 'success');
                setStep(3); // Move to reset password
            } else {
                setError(data.message || 'Invalid verification code');
                showSnackbar(data.message || 'Invalid verification code', 'error');
            }
        } catch (error) {
            console.error(error);
            setError('An error occurred. Please try again.');
            showSnackbar('An error occurred. Please try again.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        if (!isPasswordStrong(formData.password)) {
            const errorMsg = 'Password must be at least 8 characters, include uppercase, lowercase, and a number.';
            setError(errorMsg);
            showSnackbar(errorMsg, 'error');
            setIsLoading(false);
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            const errorMsg = 'Passwords do not match';
            setError(errorMsg);
            showSnackbar(errorMsg, 'error');
            setIsLoading(false);
            return;
        }

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('email', formData.email);
            formDataToSend.append('code', formData.verificationCode);
            formDataToSend.append('password', formData.password);
            formDataToSend.append('action', 'reset');
            
            const response = await fetch('https://harvesttogo.is-great.org/back/forgot-password.php', {
                method: 'POST',
                body: formDataToSend
            });

            // Check if response is OK before trying to parse JSON
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Response error:', errorText);
                throw new Error(`Server responded with status: ${response.status}. Details: ${errorText}`);
            }

            const data = await response.json();

            if (data.status === 'success') {
                showSnackbar('Password reset successfully', 'success');
                setTimeout(() => {
                    navigate('/login');
                }, 2000);
            } else {
                setError(data.message || 'Failed to reset password');
                showSnackbar(data.message || 'Failed to reset password', 'error');
            }
        } catch (error) {
            console.error(error);
            setError('An error occurred. Please try again.');
            showSnackbar('An error occurred. Please try again.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="table-container">
            <div className="table-column">
                <div className="login-box">
                    <div className="logo-container">
                        <img src={logoImage} alt="Logo" />
                    </div>

                    <h1 className="centered-heading">
                        {step === 1 ? 'Reset your password' : (step === 2 ? 'Verify Code' : 'Reset Password')}
                    </h1>

                    {step === 1 && (
                        <p className="intro-text">
                            Enter your email address and we'll send you instructions to reset your password.
                        </p>
                    )}

                    <div className="steps-container">
                        <div className="steps-line"></div>
                        <div className={`step ${step === 1 ? 'active' : ''}`}>
                            <div className="step-number">1</div>
                            <div className="step-label">Email</div>
                        </div>
                        <div className={`step ${step === 2 ? 'active' : ''}`}>
                            <div className="step-number">2</div>
                            <div className="step-label">Verify</div>
                        </div>
                        <div className={`step ${step === 3 ? 'active' : ''}`}>
                            <div className="step-number">3</div>
                            <div className="step-label">Reset</div>
                        </div>
                    </div>

                    {step === 1 && (
                        <form onSubmit={handleSendResetLink}>
                            <div className="form-group">
                                <label htmlFor="email">
                                    Email address
                                </label>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Enter your email address"
                                    required
                                />
                                {error && <div className="field-error">Email not found</div>}
                            </div>

                            
                            <button 
                                type="submit" 
                                className="login-button" 
                                disabled={isLoading}
                            >
                                <span className={`button-text${isLoading ? ' hidden' : ''}`}>
                                    Send Reset Instructions
                                </span>
                                <div className={`spinner${!isLoading ? ' hidden' : ''}`}></div>
                            </button>
                            
                            <div className="back-link">
                                <a href="/login">
                                    ← Back to Login
                                </a>
                            </div>
                            
                            <div className="signup-prompt">
                                Don't have an account? <Link to="/signup">Sign up</Link>
                            </div>
                        </form>
                    )}

                    {step === 2 && (
                        <form onSubmit={handleVerifyCode}>
                            <div className="form-group">
                                <label htmlFor="verificationCode">
                                    Verification Code
                                </label>
                                <input
                                    type="text"
                                    id="verificationCode"
                                    name="verificationCode"
                                    value={formData.verificationCode}
                                    onChange={handleChange}
                                    placeholder="Enter the 6-digit verification code"
                                    required
                                    maxLength={6}
                                    className="verification-code-input"
                                />
                                {error && <div className="field-error">{error}</div>}
                            </div>
                            <button 
                                type="submit" 
                                className="login-button" 
                                disabled={isLoading}
                            >
                                <span className={`button-text${isLoading ? ' hidden' : ''}`}>
                                    Verify Code
                                </span>
                                <div className={`spinner${!isLoading ? ' hidden' : ''}`}></div>
                            </button>
                            
                            <div className="resend-code">
                                <button 
                                    type="button"
                                    onClick={() => {
                                        handleSendResetLink();
                                        setResendTimeout(true);
                                        setTimeout(() => setResendTimeout(false), 60000); // 1 minute timeout
                                    }}
                                    disabled={isLoading || resendTimeout}
                                >
                                    {resendTimeout ? 'Wait 1 minute...' : 'Resend Code'}
                                </button>
                            </div>
                            
                            <div className="back-link">
                                <button 
                                    type="button" 
                                    onClick={() => setStep(1)}
                                >
                                    ← Change email
                                </button>
                            </div>
                        </form>
                    )}

                    {step === 3 && (
                        <form onSubmit={handleResetPassword}>
                            {error && <div className="error-message">{error}</div>}
                            <div className="form-group">
                                <label htmlFor="password">
                                    New Password
                                </label>
                                <div className="password-input">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        id="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handlePasswordChange}
                                        onFocus={() => setShowCriteria(true)}
                                        placeholder="Enter new password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="toggle-password"
                                        tabIndex={-1}
                                    >
                                        <i className={`fas fa-eye${showPassword ? '-slash' : ''}`}></i>
                                    </button>
                                </div>
                                {/* Password criteria feedback */}
                                {showCriteria && (
                                    <ul className="password-criteria-list">
                                        <li className={`password-criteria-item ${passwordCriteria.length ? 'valid' : 'invalid'}`}>
                                            <span className="password-criteria-icon">
                                                {passwordCriteria.length ? '✓' : '○'}
                                            </span> 
                                            At least 8 characters
                                        </li>
                                        <li className={`password-criteria-item ${passwordCriteria.uppercase ? 'valid' : 'invalid'}`}>
                                            <span className="password-criteria-icon">
                                                {passwordCriteria.uppercase ? '✓' : '○'}
                                            </span> 
                                            At least 1 uppercase letter
                                        </li>
                                        <li className={`password-criteria-item ${passwordCriteria.lowercase ? 'valid' : 'invalid'}`}>
                                            <span className="password-criteria-icon">
                                                {passwordCriteria.lowercase ? '✓' : '○'}
                                            </span> 
                                            At least 1 lowercase letter
                                        </li>
                                        <li className={`password-criteria-item ${passwordCriteria.number ? 'valid' : 'invalid'}`}>
                                            <span className="password-criteria-icon">
                                                {passwordCriteria.number ? '✓' : '○'}
                                            </span> 
                                            At least 1 number
                                        </li>
                                    </ul>
                                )}
                            </div>
                            <div className="form-group">
                                <label htmlFor="confirmPassword">
                                    Confirm Password
                                </label>
                                <div className="password-input">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="Confirm your password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="toggle-password"
                                        tabIndex={-1}
                                    >
                                        <i className={`fas fa-eye${showConfirmPassword ? '-slash' : ''}`}></i>
                                    </button>
                                </div>
                            </div>
                            <button 
                                type="submit" 
                                className="login-button" 
                                disabled={isLoading}
                            >
                                <span className={`button-text${isLoading ? ' hidden' : ''}`}>
                                    Reset Password
                                </span>
                                <div className={`spinner${!isLoading ? ' hidden' : ''}`}></div>
                            </button>
                            
                            <div className="back-link">
                                <a href="/login">
                                    ← Back to Login
                                </a>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
