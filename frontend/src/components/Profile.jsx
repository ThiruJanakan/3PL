import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { User, Mail, Lock, ShieldCheck, Save, Eye, EyeOff, Check } from 'lucide-react';

export default function Profile({ currentUser, onUserUpdate, showToast }) {
  // --- Email form state ---
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSaving, setEmailSaving] = useState(false);
  const [showEmailPw, setShowEmailPw] = useState(false);

  // --- Password form state ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Seed the email field from the loaded user
  useEffect(() => {
    if (currentUser?.email) setEmail(currentUser.email);
  }, [currentUser]);

  const initialEmail = currentUser?.email || '';
  const emailChanged = email.trim() !== initialEmail.trim();

  // --- Email submit ---
  const handleEmailSave = async (e) => {
    e.preventDefault();
    setEmailError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (!emailPassword) {
      setEmailError('Enter your current password to confirm this change.');
      return;
    }

    setEmailSaving(true);
    try {
      const res = await api.put('/api/auth/profile', {
        email: email.trim(),
        currentPassword: emailPassword,
      });
      if (onUserUpdate && res.data.user) onUserUpdate(res.data.user);
      setEmailPassword('');
      if (showToast) showToast('Email address updated successfully!', 'success');
    } catch (err) {
      console.error('Failed to update email:', err);
      setEmailError(err.response?.data?.error || 'Failed to update email. Please try again.');
    } finally {
      setEmailSaving(false);
    }
  };

  // --- Password rules (live checklist) ---
  const ruleLength = newPassword.length >= 6;
  const ruleMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const ruleDifferent = newPassword.length > 0 && newPassword !== currentPassword;

  // --- Password submit ---
  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwError('');

    if (!currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setPwError('New password must be different from your current password.');
      return;
    }

    setPwSaving(true);
    try {
      await api.put('/api/auth/password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (showToast) showToast('Password changed successfully!', 'success');
    } catch (err) {
      console.error('Failed to change password:', err);
      setPwError(err.response?.data?.error || 'Failed to change password. Please try again.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="profile-view">
      {/* Account summary header */}
      <div className="card">
        <div className="bd" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="profile-avatar" aria-hidden="true">
            <User size={26} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--display)', fontSize: '18px', fontWeight: 700, color: 'var(--ink)' }}>
              {currentUser?.username || 'Account'}
            </div>
            <div style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '2px' }}>
              {currentUser?.email || 'No email on file'}
            </div>
          </div>
        </div>
      </div>

      {/* 1. Account details / email */}
      <div className="card">
        <div className="hd">
          <h2><Mail size={18} style={{ verticalAlign: '-4px', marginRight: '8px', color: 'var(--accent-d)' }} />Account details</h2>
          <p className="hint">Update the email address used for password recovery.</p>
        </div>
        <div className="bd tight">
          <form onSubmit={handleEmailSave}>
            <div className="grid g2">
              <div className="form-group">
                <label className="f" htmlFor="pf-username">Username</label>
                <input id="pf-username" type="text" value={currentUser?.username || ''} disabled readOnly />
                <p className="field-hint">Your username cannot be changed.</p>
              </div>

              <div className="form-group">
                <label className="f" htmlFor="pf-email">Email address</label>
                <input
                  id="pf-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setEmailError(''); }}
                  disabled={emailSaving}
                />
              </div>
            </div>

            {emailChanged && (
              <div className="form-group" style={{ maxWidth: '360px' }}>
                <label className="f" htmlFor="pf-email-pw">Confirm with current password</label>
                <div className="pw-wrap">
                  <input
                    id="pf-email-pw"
                    type={showEmailPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    value={emailPassword}
                    onChange={(e) => { setEmailPassword(e.target.value); setEmailError(''); }}
                    disabled={emailSaving}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowEmailPw((v) => !v)}
                    aria-label={showEmailPw ? 'Hide password' : 'Show password'}
                  >
                    {showEmailPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {emailError && <div className="field-error" role="alert">{emailError}</div>}

            <div className="row-actions">
              <button type="submit" className="btn primary" disabled={emailSaving || !emailChanged}>
                <Save size={16} />
                {emailSaving ? 'Saving…' : 'Save email'}
              </button>
              {emailChanged && !emailSaving && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => { setEmail(initialEmail); setEmailPassword(''); setEmailError(''); }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* 2. Security / change password */}
      <div className="card">
        <div className="hd">
          <h2><ShieldCheck size={18} style={{ verticalAlign: '-4px', marginRight: '8px', color: 'var(--accent-d)' }} />Security</h2>
          <p className="hint">Change your password. You'll stay signed in on this device.</p>
        </div>
        <div className="bd tight">
          <form onSubmit={handlePasswordSave}>
            <div className="form-group" style={{ maxWidth: '360px' }}>
              <label className="f" htmlFor="pf-current">Current password</label>
              <input
                id="pf-current"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => { setCurrentPassword(e.target.value); setPwError(''); }}
                disabled={pwSaving}
              />
            </div>

            <div className="grid g2">
              <div className="form-group">
                <label className="f" htmlFor="pf-new">New password</label>
                <div className="pw-wrap">
                  <input
                    id="pf-new"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setPwError(''); }}
                    disabled={pwSaving}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="f" htmlFor="pf-confirm">Confirm new password</label>
                <input
                  id="pf-confirm"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setPwError(''); }}
                  disabled={pwSaving}
                />
              </div>
            </div>

            {(newPassword || confirmPassword) && (
              <ul className="pw-rules" aria-live="polite">
                <li className={ruleLength ? 'ok' : ''}>
                  <Check size={14} /> At least 6 characters
                </li>
                <li className={ruleMatch ? 'ok' : ''}>
                  <Check size={14} /> Both entries match
                </li>
                <li className={ruleDifferent ? 'ok' : ''}>
                  <Check size={14} /> Different from current password
                </li>
              </ul>
            )}

            {pwError && <div className="field-error" role="alert">{pwError}</div>}

            <div className="row-actions">
              <button type="submit" className="btn primary" disabled={pwSaving}>
                <Lock size={16} />
                {pwSaving ? 'Updating…' : 'Change password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
