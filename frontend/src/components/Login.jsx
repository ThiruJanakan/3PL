import React, { useState } from 'react';
import api from '../utils/api';
import { Package } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [view, setView] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Custom modal dialog states
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [modalCode, setModalCode] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post('/api/auth/login', {
        username: username.trim(),
        password
      });

      const { token, user } = response.data;
      localStorage.setItem('tpl_space_token', token);
      localStorage.setItem('tpl_space_user', JSON.stringify(user));
      
      onLoginSuccess(user);
    } catch (err) {
      console.error('Login failed:', err);
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Connection failed. Please check if backend server is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const response = await api.post('/api/auth/forgot-password', { email: email.trim() });
      
      if (response.data && response.data.devOtp) {
        setModalCode(response.data.devOtp);
        setShowCodeModal(true);
      } else {
        setSuccessMessage('A 6-digit verification code has been dispatched!');
        setTimeout(() => {
          setView('reset');
          setSuccessMessage('');
        }, 1500);
      }
    } catch (err) {
      console.error('Request code failed:', err);
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Failed to send verification code. Try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!code.trim() || !newPassword || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/api/auth/reset-password', {
        email: email.trim(),
        code: code.trim(),
        newPassword
      });
      setSuccessMessage('Password reset successfully! You can now log in.');
      setView('login');
      setPassword('');
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error('Reset password failed:', err);
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Failed to reset password. Please check the code and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderModal = () => {
    if (!showCodeModal) return null;
    return (
      <div className="modal-overlay">
        <div className="modal-card">
          <div className="modal-icon">🔑</div>
          <div className="modal-header">
            <h3>Security Reset Code</h3>
            <p>Gmail SMTP is running in developer sandbox mode. Use the 6-digit recovery code below to reset your password:</p>
          </div>
          <div className="otp-display">
            {modalCode}
          </div>
          <button 
            type="button" 
            className="btn primary" 
            style={{ width: '100%', padding: '12px' }} 
            onClick={() => {
              navigator.clipboard.writeText(modalCode);
              setShowCodeModal(false);
              setView('reset');
            }}
          >
            Copy & Proceed
          </button>
        </div>
      </div>
    );
  };

  // 1. Forgot password request view
  if (view === 'forgot') {
    return (
      <div className="login-wrap">
        {renderModal()}
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">
              <Package size={26} color="#fff" />
            </div>
            <h2>Forgot Password</h2>
            <p>Request a 6-digit verification code to recover your account.</p>
          </div>
          
          {error && <div className="login-error">{error}</div>}
          {successMessage && (
            <div className="login-success" style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '10px', borderRadius: '6px', marginBottom: '16px', fontSize: '13px', textAlign: 'center' }}>
              {successMessage}
            </div>
          )}

          <form onSubmit={handleRequestCode}>
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="f" htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="thirujanakan@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="btn primary"
              style={{ width: '100%', padding: '12px', marginBottom: '12px' }}
              disabled={loading}
            >
              {loading ? 'Sending code...' : 'Send Verification Code'}
            </button>

            <button
              type="button"
              className="btn"
              style={{ width: '100%', padding: '12px' }}
              onClick={() => { setView('login'); setError(''); setSuccessMessage(''); }}
              disabled={loading}
            >
              Back to Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Reset password form with OTP code
  if (view === 'reset') {
    return (
      <div className="login-wrap">
        {renderModal()}
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">
              <Package size={26} color="#fff" />
            </div>
            <h2>Verify Reset</h2>
            <p>Enter the 6-digit code sent to your email to complete password reset.</p>
          </div>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleResetPassword}>
            <div className="form-group">
              <label className="f" htmlFor="code">Verification Code</label>
              <input
                id="code"
                type="text"
                maxLength="6"
                placeholder="e.g. 123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="f" htmlFor="newPassword">New Password</label>
              <input
                id="newPassword"
                type="password"
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label className="f" htmlFor="confirmPassword">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="btn primary"
              style={{ width: '100%', padding: '12px', marginBottom: '12px' }}
              disabled={loading}
            >
              {loading ? 'Resetting password...' : 'Reset Password'}
            </button>

            <button
              type="button"
              className="btn"
              style={{ width: '100%', padding: '12px' }}
              onClick={() => { setView('forgot'); setError(''); }}
              disabled={loading}
            >
              Request Code Again
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 3. Standard Login View
  return (
    <div className="login-wrap">
      {renderModal()}
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <Package size={26} color="#fff" />
          </div>
          <h2>3PL Space</h2>
          <p>Warehouse space management dashboard</p>
        </div>

        {successMessage && (
          <div className="login-success" style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '10px', borderRadius: '6px', marginBottom: '16px', fontSize: '13px', textAlign: 'center' }}>
            {successMessage}
          </div>
        )}
        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="f" htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              placeholder="e.g. admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label className="f" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
            <button 
              type="button" 
              className="link-btn" 
              style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '12.5px', fontWeight: '500', padding: 0 }}
              onClick={() => { setView('forgot'); setError(''); setSuccessMessage(''); }}
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            className="btn primary"
            style={{ width: '100%', padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  );
}
