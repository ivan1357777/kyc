import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import './login.css';
// eslint-disable-next-line
import CryptoJS from 'crypto-js';
import { GoogleLogin } from '@react-oauth/google';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

const Login = () => {
  const navigate = useNavigate();
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTime, setLockTime] = useState(null);
  const [countdown, setCountdown] = useState(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [securityKey, setSecurityKey] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [googleCredential, setGoogleCredential] = useState(null);

  // ===== ADMIN AUTHENTICATION STATE =====
  const [showAdminInput, setShowAdminInput] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminAccessText, setAdminAccessText] = useState('');
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [generatedAdminCode, setGeneratedAdminCode] = useState('');
  const [adminVerified, setAdminVerified] = useState(false);

  // eslint-disable-next-line
  const [walletAddress, setWalletAddress] = useState('');

  const safeSetLocalStorage = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.error('Failed to write to localStorage:', e);
    }
  };

  // Check for stored admin verification
  useEffect(() => {
    const storedAdminVerified = localStorage.getItem('adminVerified');
    if (storedAdminVerified === 'true') {
      setAdminVerified(true);
    }
  }, []);

  // If a security key is already set, redirect to the main page.
  useEffect(() => {
    const storedIsLoggedIn = localStorage.getItem('isLoggedIn');
    const storedSecurityKey = localStorage.getItem('securityKey');
    const expectedSecurityKey = localStorage.getItem('expectedSecurityKey');
    
    // Only consider logged in if BOTH flags are present and security key matches
    if (storedIsLoggedIn === 'true' && storedSecurityKey && storedSecurityKey === expectedSecurityKey) {
      navigate('/');
    }
  }, [navigate]);

  // Set initial states using localStorage values on mount
  useEffect(() => {
    const storedEmail = localStorage.getItem('email');
    if (storedEmail) {
      setEmail(storedEmail);
    }
    
    if (localStorage.getItem('isLoggedIn') === 'true') {
      setIsLoggedIn(true);
    }
  }, []);

  // Load lock state from localStorage on component mount
  useEffect(() => {
    const storedLockTime = localStorage.getItem('lockTime');
    const storedFailedAttempts = localStorage.getItem('failedAttempts');
    
    if (storedLockTime) {
      const now = new Date();
      const lockDate = new Date(storedLockTime);
      
      if (now < lockDate) {
        setIsLocked(true);
        setLockTime(lockDate); // ✅ FIX: store as Date
        setFailedAttempts(parseInt(storedFailedAttempts || '5', 10));
      } else {
        localStorage.removeItem('lockTime');
        localStorage.removeItem('failedAttempts');
        setIsLocked(false); // Important: reset isLocked
        setCountdown(null); // Clear countdown
      }
    }
  }, []);

  // Enhanced keyboard shortcut with security checks
  useEffect(() => {
    const handleShortcut = (e) => {
      if (isLocked) return;
      
      if (e.shiftKey && e.ctrlKey && e.altKey && e.key === "A") {
        const now = new Date();
        if (!lockTime || now > new Date(lockTime)) {
          setIsLocked(false);
          setFailedAttempts(0);
        }
        
        setShowAdminInput(true);
        console.log("Admin panel activated via secure shortcut");
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [isLocked, lockTime]);

  // Auto-lock after multiple failed attempts
  useEffect(() => {
    if (failedAttempts >= 5) {
      const lockDuration = 5 * 60 * 1000; // 5 minutes
      const unlockTime = new Date(Date.now() + lockDuration);
      
      setLockTime(unlockTime); // ✅ always store as Date in state
      setIsLocked(true);
      setError(`Too many attempts. Try again after ${unlockTime.toLocaleTimeString()}`);
      
      // Store in localStorage
      safeSetLocalStorage('lockTime', unlockTime.toISOString()); // ✅ store string in localStorage
      safeSetLocalStorage('failedAttempts', failedAttempts.toString());
    }
  }, [failedAttempts]);

  // Enhanced countdown timer effect
  useEffect(() => {
    let interval;

    const unlockAccount = () => {
      setIsLocked(false);
      setCountdown(null);
      setFailedAttempts(0);
      localStorage.removeItem('lockTime');
      localStorage.removeItem('failedAttempts');
    };

    const updateCountdown = () => {
      if (!lockTime) return;

      const now = new Date();
      const diff = lockTime - now;

      if (diff <= 0) {
        clearInterval(interval);
        unlockAccount();
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setCountdown(`${minutes}:${seconds < 10 ? '0' + seconds : seconds}`);
      }
    };

    if (isLocked && lockTime instanceof Date) {
      updateCountdown();
      interval = setInterval(updateCountdown, 1000);
    }

    return () => clearInterval(interval);
  }, [isLocked, lockTime]);

  // Session timeout for admin
  useEffect(() => {
    let timeout;
    if (adminVerified) {
      timeout = setTimeout(() => {
        handleAdminLogout();
        setError('Admin session expired due to inactivity');
      }, 15 * 60 * 1000); // 15 minutes
    }

    const resetTimer = () => {
      if (adminVerified) {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          handleAdminLogout();
          setError('Admin session expired due to inactivity');
        }, 15 * 60 * 1000);
      }
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keypress', resetTimer);

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keypress', resetTimer);
    };
  }, [adminVerified]);

  // Enhanced admin verification with logging
  const handleVerifyAdminCode = async () => {
    if (adminCodeInput === generatedAdminCode) {
      try {
        // log attempt (unchanged)
        await fetch('http://localhost:5000/api/log-admin-action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'ADMIN_LOGIN',
            email: adminEmail,
            ip: window.location.hostname,
            userAgent: navigator.userAgent
          })
        });

        // build headers (optionally include JWT if present)
        const headers = { 'Content-Type': 'application/json' };
        const jwt = localStorage.getItem('token');
        if (jwt) headers.Authorization = `Bearer ${jwt}`;

        // include accessText (required by your server policy)
        const payload = {
          email: adminEmail,
          code: adminCodeInput,
          accessText: adminAccessText
        };

        const verifyResp = await fetch('http://localhost:5000/api/admin/verify', {
          method: 'POST',
          headers,
          credentials: 'include',      // send/receive the httpOnly admin cookie
          body: JSON.stringify(payload)
        });

        // don’t throw away the server’s message
        const verifyData = await verifyResp.json().catch(() => ({}));
        if (!verifyResp.ok || !verifyData?.verified) {
          setError(verifyData?.error || `Admin verification failed (${verifyResp.status}).`);
          return;
        }

        setAdminVerified(true);
        safeSetLocalStorage('adminVerified', 'true');
        setError('Admin verified! Access granted.');
        setShowAdminInput(false);
      } catch (err) {
        setError('Failed to verify admin: ' + err.message);
      }
    } else {
      setFailedAttempts(prev => prev + 1);
      setError(`Incorrect admin code. ${5 - failedAttempts} attempts remaining`);
    }
  };

  const handleEmailChange = (e) => setEmail(e.target.value);
  const handlePasswordChange = (e) => setPassword(e.target.value);
  const handleSecurityKeyChange = (e) => setSecurityKey(e.target.value);

  const closeLogin = () => {
    navigate('/');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    
    // Basic client-side validation
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      console.log('Server response:', data); // Debugging

      if (!response.ok) {
        if (response.status === 429) {
          // Handle both possible server response formats
          const lockTime = data.lockUntil || data.resetTime;
        
          if (!lockTime) {
            throw new Error('No lock time received from server');
          }

          const lockDate = new Date(lockTime);
          if (isNaN(lockDate.getTime())) {
            throw new Error(`Invalid lock time format: ${lockTime}`);
          }

          setIsLocked(true);
          setLockTime(lockDate); // use Date in React state
          safeSetLocalStorage('lockTime', lockDate.toISOString()); // use ISO in storage
          setError(data.error || 'Account locked. Please wait.');
        } else {
          // Handle other errors (like 400 Bad Request)
          setError(data.error || 'Login failed');
          setFailedAttempts(prev => prev + 1);
        }
      } else {
        // store the JWT we’ll use for admin-only endpoints:
        safeSetLocalStorage('token', data.token);
        if (data.user.role === 'admin') {
          safeSetLocalStorage('adminVerified', 'true');
        }
        // existing state writes
        safeSetLocalStorage('isLoggedIn', 'true');
        safeSetLocalStorage('email', email);
        safeSetLocalStorage('userId', data.user.id);
        safeSetLocalStorage('user', JSON.stringify(data.user));
        safeSetLocalStorage('expectedSecurityKey', data.encryptedKey);
        setIsLoggedIn(true);
      }
    } catch (error) {
      console.error('Login error:', error);
      setError(error.message || 'Login failed. Please try again later.');
    }
  };

  const handleSecuritySubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!securityKey.trim()) {
      setError('Security Key cannot be empty.');
      return;
    }

    // Retrieve the expected security key from localStorage
    const expectedSecurityKey = localStorage.getItem('expectedSecurityKey');

    // Compare the user input with the expected encrypted key
    if (securityKey !== expectedSecurityKey) {
      setError('Invalid Security Key.');
      // Clear the logged in state if key is wrong
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('securityKey');
      return;
    }

    // If the key is valid, store it and refresh the page
    safeSetLocalStorage('securityKey', securityKey);
    safeSetLocalStorage('isLoggedIn', 'true');
    
    // Force page refresh to ensure all data loads correctly
    window.location.reload();
  };

  // ===== ADMIN ACCESS FUNCTIONS =====

  // Helper function to get the current date string in Romania time
  const getRomaniaDateString = () => {
    return new Date().toLocaleDateString('en-US', { timeZone: 'Europe/Bucharest' });
  };

  // Generate a random admin code with today's Romania date
  const generateAdminCode = () => {
    const randomString = Math.random().toString(36).substring(2, 8).toUpperCase();
    const today = getRomaniaDateString();
    return `${today}-${randomString}`;
  };

  const handleSendAdminCode = async () => {
    if (!adminEmail) {
      setError('Please enter a valid email address for admin access.');
      return;
    }

    const code = generateAdminCode();
    setGeneratedAdminCode(code);
    try {
      const response = await fetch('http://localhost:5000/api/send-admin-code', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ email: adminEmail, code, accessText: adminAccessText }),
        credentials: 'include' // If using cookies
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send admin code.');
      }
      setError('Admin code sent to your email.');
    } catch (error) {
      setError('Error sending admin code: ' + error.message);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('adminVerified');
    setAdminVerified(false);
    setGeneratedAdminCode('');
    setAdminCodeInput('');
    setAdminEmail('');
    setAdminAccessText('');
    setError('Admin logged out.');
  };

  // NEW: Phantom Wallet Connection
  // eslint-disable-next-line
  const connectPhantomWallet = async () => {
    setError(''); // Clear any previous errors
    
    if (!window.solana || !window.solana.isPhantom) {
      setError('Phantom wallet not found. Please install it from https://phantom.app/');
      return;
    }

    try {
      const resp = await window.solana.connect();
      const phantomWalletAddress = resp.publicKey.toString();
      setWalletAddress(phantomWalletAddress);

      // Check if wallet exists in database
      const response = await fetch(`http://localhost:5000/api/check-wallet/${phantomWalletAddress}`);
      const data = await response.json();

      if (data.exists) {
        // Existing user - proceed to security key
        setIsLoggedIn(true);
        
        // Store wallet address in localStorage
        safeSetLocalStorage('walletAddress', phantomWalletAddress);
      } else {
        // New user - show account creation form
        setIsLoggedIn(false);
        
        // Reset form data
      }
    } catch (err) {
      console.error('Error connecting to Phantom wallet:', err);
      if (err.code === 4001) {
        setError('Connection request was rejected by user.');
      } else {
        setError('Failed to connect to wallet. Please try again.');
      }
    }
  };

  const handlePhantomLogin = async () => {
    try {
      // 1. Check if Phantom is available
      if (!window.solana || !window.solana.isPhantom) {
        setError('Phantom Wallet not detected. Please install Phantom Wallet first.');
        window.open('https://phantom.app/', '_blank');
        return;
      }

      // 2. Connect to Phantom
      const response = await window.solana.connect();
      const address = response.publicKey.toString();
      console.log('Connected with address:', address);

      // 3. Initiate wallet login with backend
      const initResponse = await fetch('http://localhost:5000/api/wallet-login-init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress: address })
      });

      const initData = await initResponse.json();

      if (!initResponse.ok) {
        if (initResponse.status === 404) {
          // New user - redirect to signup
          navigate('/signup', { 
            state: { 
              walletAddress: address,
              message: 'Please complete your registration' 
            } 
          });
          return;
        }
        throw new Error(initData.error || 'Login failed');
      }

      // 4. Verify response structure before proceeding
      if (!initData.user || !initData.user._id || !initData.encryptedKey) {
        throw new Error('Invalid server response format');
      }

      // 5. Store user data and show security key form
      safeSetLocalStorage('expectedSecurityKey', initData.encryptedKey);
      safeSetLocalStorage('user', JSON.stringify({
        id: initData.user._id, // Using _id which is standard in MongoDB
        email: initData.user.email,
        walletAddress: address
      }));
      
      setIsLoggedIn(true);
      setError('Encrypted security key sent to your email');

    } catch (err) {
      console.error('Phantom Login Error:', err);
      setError(err.message || 'Failed to connect with Phantom');
    }
  };

  // NEW: Handle input changes for new account form
  // eslint-disable-next-line
  const handleNewAccountChange = (e) => {
    // Placeholder for handling new account form input changes
  };

  const handleGoogleLogin = async (credentialResponse) => {
    setError('');
    try {
      const response = await fetch('http://localhost:5000/api/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Google login failed');
      }

      // store the JWT for admin endpoints
      safeSetLocalStorage('token', data.token);
      safeSetLocalStorage('userId', data.id);

      // existing state writes
      safeSetLocalStorage('email', data.email);
      safeSetLocalStorage('expectedSecurityKey', data.encryptedKey);
      setIsLoggedIn(true);
      setError('Encrypted security key sent to your email');

    } catch (error) {
      console.error('Google login error:', error);
      setError(error.message || 'Failed to login with Google');
    }
  };

  const handleGoogleError = () => {
    setError('Google login failed. Please try again.');
  };

  const handleTwitterLogin = () => {
    // Clear any previous errors
    setError('');
    
    try {
      // This will redirect to your backend's Twitter auth endpoint
      window.location.href = 'http://localhost:5000/api/twitter/auth';
    } catch (error) {
      console.error('Twitter login error:', error);
      setError('Failed to initiate Twitter login');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const twitterError   = params.get('error');
    const twitterSuccess = params.get('twitterLoginSuccess');
    const encryptedKey   = params.get('encryptedKey');
    const emailParam     = params.get('email');

    if (twitterError) {
      setError(`Twitter login failed: ${twitterError}`);
    }
    if (twitterSuccess && encryptedKey && emailParam) {
      safeSetLocalStorage('expectedSecurityKey', encryptedKey);
      safeSetLocalStorage('email', emailParam);
      setIsLoggedIn(true);
      // clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  return (
    <div className="login-page">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <meta 
          http-equiv="Content-Security-Policy" 
          content="default-src 'self'; 
                  connect-src 'self' http://localhost:5000 ws://localhost:5000; 
                  img-src 'self' data:;
                  script-src 'self' 'unsafe-inline';
                  style-src 'self' 'unsafe-inline';"
        />
      </Helmet>

      <div className="login-container">
        <div className="login-box">
          <span className="close-btn" onClick={closeLogin}>
            <span role="img" aria-label="Close">❌</span>
          </span>

          <h1>Login</h1>
          <p className="quote">"Repent some sin, join the movement!"</p>

          {!isLoggedIn ? (
            <>
              <form onSubmit={handleLoginSubmit}>
                <div className="control block-cube">
                  <div className="block-cube-hover">
                    <div className="block-input">
                      <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={handleEmailChange}
                        required
                      />
                    </div>
                    <div className="block-input">
                      <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={handlePasswordChange}
                        required
                      />
                    </div>
                  </div>
                </div>
                <div className="checkbox-wrapper">
                  <input
                    type="checkbox"
                    id="remember"
                    defaultChecked={email !== ''}
                  />
                  <label htmlFor="remember" className="label">Remember me!</label>
                </div>
                <button className="btn block-cube-hover" type="submit">Log In</button>
              </form>
            </>
          ) : (
            // Security key form for logged in users
            <div className="security-key-form">
              <h2>Enter Security Key</h2>
              {localStorage.getItem('email') && (
                <p>Security key sent to: {localStorage.getItem('email')}</p>
              )}
              <form onSubmit={handleSecuritySubmit}>
                <input
                  type="text"
                  placeholder="Security Key"
                  value={securityKey}
                  onChange={handleSecurityKeyChange}
                  required
                />
                <button type="submit" className='btn btn-cube-hover'>Submit</button>
              </form>
            </div>
          )}

          {error && (
            <div className="error-message">
              {error.includes('locked') ? (
                <>
                  
                </>
              ) : (
                error
              )}
            </div>
          )}
          
          {isLocked && (
            <div className="lockout-notification">
              <div className="lockout-header">
                <span role="img" aria-label="locked" className="lock-icon">🔒</span>
                <h3>Account Locked</h3>
              </div>
              <div className="countdown-display">
                <span className="countdown-label">You can try again in:</span>
                <span className="countdown-timer">
                  {countdown || 'Calculating...'}
                </span>
              </div>
              <p className="lockout-message">
                Please wait before trying again.<br />
                If you believe this is an error, contact support.
              </p>
              <p className="lockout-time">
                Lock expires at: {lockTime && new Date(lockTime).toLocaleTimeString()}
              </p>
            </div>
          )}

          <div className="social-login">
            <div className="google-login-wrapper">
              <GoogleLogin
                onSuccess={handleGoogleLogin}
                onError={handleGoogleError}
                useOneTap
                theme="filled_blue"
                size="large"
                text="signin_with"
                shape="rectangular"
                width="300"
              />
            </div>
            <button className="btn social-btn block-cube-hover" onClick={handlePhantomLogin}>
              <span role="img" aria-label="Cross">❌</span> Phantom Login
            </button>
            <button 
              onClick={handleTwitterLogin}
              className="twitter-login-btn"
            >
              <span role="img" aria-label="Twitter">🐦</span> Login with Twitter
            </button>
          </div>

          <p className="sign-up">Repent some Sins? <Link to="/signup">Sign up!</Link></p>

          {/* ===== ADMIN ACCESS SECTION ===== */}
          <div className="admin-login-section">
            {/* Show Logout button if admin is verified */}
            {adminVerified && (
              <button onClick={handleAdminLogout} className="btn">Logout Admin</button>
            )}
          </div>

          {/* Admin input panel (only shows if Admin button was clicked AND admin is not verified) */}
          {showAdminInput && !adminVerified && (
            <div className="admin-auth">
              <h3>🔒 Admin Portal</h3>
              {isLocked ? (
                <p className="error-message">
                  System locked until {lockTime && new Date(lockTime).toLocaleTimeString()}
                </p>
              ) : (
                <>
                  <input
                    type="email"
                    placeholder="Admin Email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    placeholder="Access Code"
                    value={adminAccessText}
                    onChange={(e) => setAdminAccessText(e.target.value)}
                    required
                  />
                  <button 
                    onClick={handleSendAdminCode} 
                    className='btn'
                    disabled={isLocked}
                  >
                    Request Verification
                  </button>
                  <input
                    type="text"
                    placeholder="Enter the code you received"
                    value={adminCodeInput}
                    onChange={(e) => setAdminCodeInput(e.target.value)}
                  />
                  <button onClick={handleVerifyAdminCode} className='btn'>Verify Code</button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
