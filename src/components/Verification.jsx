import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import '../styles/Verification.css';

const Verification = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState(location.state?.email || '');
    const [verificationCode, setVerificationCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [resendTimer, setResendTimer] = useState(0);
    const [canResend, setCanResend] = useState(true);

    // Countdown timer for resend
    useEffect(() => {
        if (resendTimer <= 0) {
            setCanResend(true);
            return;
        }
        
        const interval = setInterval(() => {
            setResendTimer(prev => {
                if (prev <= 1) {
                    setCanResend(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        
        return () => clearInterval(interval);
    }, [resendTimer]);

    const showSnackbar = (msg, type = 'success') => {
        const snackbar = document.createElement('div');
        snackbar.className = `snackbar ${type}`;
        snackbar.textContent = msg;
        document.body.appendChild(snackbar);
        setTimeout(() => snackbar.remove(), 3000);
    };

    const handleSendCode = async () => {
        if (!email) {
            setError('Please enter your email');
            return;
        }

        if (!canResend) {
            setError(`Please wait ${resendTimer} seconds before resending`);
            return;
        }

        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            const response = await fetch('https://harvesttogo.is-great.org/back/send_verification.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (data.success || data.status === 'success') {
                setMessage('Verification code sent to your email');
                showSnackbar('Verification code sent!', 'success');
                // Start 60-second countdown
                setResendTimer(60);
                setCanResend(false);
                // Clear the input field for new code
                setVerificationCode('');
            } else {
                setError(data.message || 'Failed to send verification code');
            }
        } catch (err) {
            console.error('Error sending code:', err);
            setError('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        
        if (!verificationCode.trim()) {
            setError('Please enter the verification code');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            const response = await fetch('https://harvesttogo.is-great.org/back/verify_email_code.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    code: verificationCode
                })
            });

            const data = await response.json();

            if (data.status === 'success' || data.verified === true || data.valid === true) {
                showSnackbar('Email verified successfully!', 'success');
                setTimeout(() => {
                    navigate('/login');
                }, 1500);
            } else {
                setError(data.message || 'Invalid verification code');
            }
        } catch (err) {
            console.error('Error verifying code:', err);
            setError('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="table-container">
            <div className="table-column">
                <div className="verification-box">
                    {/* Step Indicator */}
                    <div className="step-indicator">
                        <div className="step completed">
                            <div className="step-circle">1</div>
                            <div className="step-label">Register</div>
                        </div>
                        <div className="step-line completed"></div>
                        <div className="step active">
                            <div className="step-circle">2</div>
                            <div className="step-label">Verify</div>
                        </div>
                    </div>
                    
                    <div className="verification-content-main">
                        <div className="verification-icon">
                            <i className="fas fa-envelope"></i>
                        </div>
                        
                        <h1 className="title">Email Verification</h1>
                        
                        {email && (
                            <div className="email-display">
                                <p className="email-text">Verification code will be sent to:</p>
                                <p className="email-address">{email}</p>
                                <p className="email-note">
                                    <i className="fas fa-info-circle"></i> Note: When you request a new code, the previous code will be invalidated.
                                </p>
                            </div>
                        )}
                        
                        <form onSubmit={handleVerify}>
                            <div className="verification-form-group">
                                <label>Enter Verification Code</label>
                                <input
                                    type="text"
                                    value={verificationCode}
                                    onChange={(e) => setVerificationCode(e.target.value)}
                                    placeholder="Enter code"
                                    maxLength={6}
                                    className={error ? 'invalid' : ''}
                                />
                                {error && <div className="error-message">{error}</div>}
                                {message && <div className="success-message">{message}</div>}
                            </div>

                            <button 
                                type="button"
                                className="send-code-button"
                                onClick={handleSendCode}
                                disabled={isLoading || !canResend}
                            >
                                {isLoading ? 'Sending...' : 
                                 !canResend ? `Resend Code (${resendTimer}s)` : 
                                 'Send Verification Code'}
                            </button>

                            <button 
                                type="submit"
                                className="verify-button"
                                disabled={isLoading || !verificationCode}
                            >
                                {isLoading ? 'Verifying...' : 'Verify'}
                            </button>
                        </form>

                        <div className="back-to-login">
                            <Link to="/login">Back to login</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Verification;
