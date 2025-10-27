import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/Login.css';
import logoImage from '../assets/logo2.png';
import MySQLAuthService from '../mysql_auth_service';

const Login = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        rememberMe: false
    });
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showVerificationModal, setShowVerificationModal] = useState(false);
    const [pendingEmail, setPendingEmail] = useState('');

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Prepare FormData (backend expects POST form data, not JSON)
            const formDataToSend = new FormData();
            formDataToSend.append('email', formData.email);
            formDataToSend.append('password', formData.password);

            const response = await fetch('https://harvesttogo.is-great.org/back/login.php', {
                method: 'POST',
                body: formDataToSend,
                credentials: 'include'
            });

            const data = await response.json();
            console.log('Login response:', data);

            if (data.status === 'success' && data.data) {
                const userData = data.data;
                
                // Check verification status
                if (userData.status === 'pending') {
                    // Show modal instead of snackbar
                    setPendingEmail(userData.email);
                    setShowVerificationModal(true);
                    setIsLoading(false);
                    return;
                }

                // Check if verified
                if (userData.status === 'verified') {
                    // Store user data
                    localStorage.setItem('user_data', JSON.stringify(userData));
                    
                    // Check role: Admin goes to dashboard, regular users see Install App
                    const role = parseInt(userData.role, 10);
                    if (role === 1) {
                        // Admin
                        navigate('/dashboard');
                    } else {
                        // Regular verified user - show Install App page
                        navigate('/install');
                    }
                } else {
                    showSnackbar('Account status is ' + userData.status, 'error');
                }
            } else {
                showSnackbar(data.message || 'Invalid credentials', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showSnackbar(error.message || 'Login failed', 'error');
        } finally {
            setIsLoading(false);
        }
    };


    // Check if admin is logged in and session is valid
    const [isAdmin, setIsAdmin] = useState(false);
    // Always check session validity on every render
    useEffect(() => {
        const checkSession = async () => {
            const userData = localStorage.getItem('user_data');
            if (!userData) {
                setIsAdmin(false);
                return;
            }
            try {
                const parsed = JSON.parse(userData);
                if (parsed && parseInt(parsed.role, 10) === 1) {
                    // Verify session with backend
                    const res = await fetch('https://harvesttogo.is-great.org/back/verify_admin.php', { credentials: 'include' });
                    const data = await res.json();
                    setIsAdmin(data.authenticated === true);
                } else {
                    setIsAdmin(false);
                }
            } catch {
                setIsAdmin(false);
            }
        };
        checkSession();
    });

    // Update isAdmin to false after logout
    const handleLogout = async () => {
        try {
            const res = await fetch('https://harvesttogo.is-great.org/back/logout.php', { method: 'POST', credentials: 'include' });
            const data = await res.json();
            localStorage.removeItem('user_data');
            setIsAdmin(false);
            showSnackbar('Logged out successfully', 'success');
            // Re-check session after logout
            setTimeout(() => {
                window.location.reload();
            }, 200);
        } catch (e) {
            showSnackbar('Logout failed', 'error');
        }
    };

    return (
    <div className="table-container">
        <div className="table-column">
            <div className="login-box">
                <img src={logoImage} alt="RipeN-Go Logo" className="auth-logo" />
                <form onSubmit={handleSubmit}>
                    <h1 style={{ marginBottom: 8, marginTop: 0 }}>Welcome to Harvest To Go</h1>
                    <div className="form-group" style={{ marginBottom: 8 }}>
                        <label>Email address or Phone number</label>
                        <input
                            type="text"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="Your email or phone number"
                            required
                        />
                    </div>
                    <div className="form-group" style={{ marginBottom: 12 }}>
                        <label style={{ marginBottom: 6, display: 'block' }}>Password</label>
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Password"
                            required
                            autoComplete="current-password"
                        />
                    </div>
                    <div className="remember-forgot">
                        <div className="remember-me">
                            <input
                                type="checkbox"
                                id="rememberMe"
                                name="rememberMe"
                                checked={formData.rememberMe}
                                onChange={handleChange}
                            />
                            <label htmlFor="rememberMe">Remember me</label>
                        </div>
                        <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
                    </div>
                    <button type="submit" className="login-button" disabled={isLoading} style={{ margin: '15px 0' }}>
                        <span className={`button-text${isLoading ? ' hidden' : ''}`}>Log in</span>
                        <div className={`spinner${!isLoading ? ' hidden' : ''}`}></div>
                    </button>
                    <div className="signup-link" style={{ fontSize: '14px' }}>
                        <a href="/signup">Don't have an account? Sign up</a>
                    </div>
                </form>
            </div>
        </div>

        {/* Verification Required Modal */}
        {showVerificationModal && (
            <div className="modal-overlay">
                <div className="verification-required-modal">
                    <div className="modal-icon">
                        <i className="fas fa-envelope-open-text"></i>
                    </div>
                    <h2>Account Pending Verification</h2>
                    <p>Your account is not yet verified, please verify your email to continue</p>
                    <button 
                        className="verify-email-button"
                        onClick={() => {
                            setShowVerificationModal(false);
                            navigate('/verification', { state: { email: pendingEmail } });
                        }}
                    >
                        Verify Email
                    </button>
                </div>
            </div>
        )}
    </div>
    );
}

export default Login;

