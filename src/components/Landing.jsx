import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/Landing.css';
import logo from '../assets/logo2.png';

const Landing = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkRememberMe = async () => {
      try {
        const remembered = localStorage.getItem('remember_me') === 'true';
        if (remembered) {
          navigate('/dashboard');
        }
      } catch (error) {
        console.error('Error checking remember me status:', error);
      }
    };

    checkRememberMe();
  }, [navigate]);

  return (
    <div className="landing-container">
      <div className="content-container">
        <img src={logo} alt="Harvest To Go Logo" className="logo" />
        <h1 className="title">Harvest To Go</h1>
        <p className="description">
          Monitor your harvest with precision and take control of your fruit's ripeness and count, all in one place
        </p>
        <div className="button-container">
          <Link to="/login" className="button">Sign In</Link>
          <Link to="/signup" className="button">Create account</Link>
        </div>
      </div>
    </div>
  );
};

export default Landing;
