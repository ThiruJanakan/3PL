const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const db = require('../db');
const authenticateToken = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_3pl_space_2026';

// Admin Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    // Find user in database
    const users = await db.query('SELECT * FROM users WHERE username = $1', [username.trim()]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const user = users[0];

    // Check password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '30d' } // Long-lived token for convenience, like standard apps
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'An error occurred during login.' });
  }
});

// GET /api/auth/me - Get Current User (fresh from DB, includes email)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const users = await db.query(
      'SELECT id, username, email, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user: users[0] });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'Failed to load user profile.' });
  }
});

// PUT /api/auth/profile - Update account email (requires current password)
router.put('/profile', authenticateToken, async (req, res) => {
  const { email, currentPassword } = req.body;

  if (!email || !currentPassword) {
    return res.status(400).json({ error: 'Email and current password are required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  try {
    const users = await db.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = users[0];

    // Confirm identity with the current password before changing account data
    const validPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    // Ensure the new email is not already used by another account
    const existing = await db.query(
      'SELECT id FROM users WHERE email = $1 AND id <> $2',
      [email.trim(), req.user.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'That email address is already in use.' });
    }

    const updated = await db.query(
      'UPDATE users SET email = $1 WHERE id = $2 RETURNING id, username, email',
      [email.trim(), req.user.id]
    );

    res.json({ message: 'Email address updated successfully.', user: updated[0] });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// PUT /api/auth/password - Change password while logged in (requires current password)
router.put('/password', authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  try {
    const users = await db.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = users[0];

    const validPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const samePassword = await bcrypt.compare(newPassword, user.password_hash);
    if (samePassword) {
      return res.status(400).json({ error: 'New password must be different from your current password.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await db.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [hashedPassword, req.user.id]
    );

    res.json({ message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password.' });
  }
});

// POST /api/auth/forgot-password - Request recovery code
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  try {
    const users = await db.query('SELECT * FROM users WHERE email = $1', [email.trim()]);
    if (users.length === 0) {
      // Security standard: do not reveal if email is unregistered
      return res.json({ message: 'If a matching account exists, a reset code has been sent.' });
    }

    const user = users[0];
    const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit code
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins expiry

    // Save recovery details to DB
    await db.query(
      'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE id = $3',
      [otp, expires, user.id]
    );

    console.log(`--------------------------------------------------`);
    console.log(`[PASSWORD RESET OTP] Code for ${email}: ${otp}`);
    console.log(`--------------------------------------------------`);

    // Gmail SMTP Sender Setup
    const userMail = process.env.EMAIL_USER;
    const passMail = process.env.EMAIL_PASS;

    if (userMail && passMail) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: userMail,
          pass: passMail
        }
      });

      const mailOptions = {
        from: `"3PL Space" <${userMail}>`,
        to: email.trim(),
        subject: 'Your 3PL Space Password Reset Verification Code',
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px;">
            <h2 style="color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">3PL Space Management</h2>
            <p>You requested to reset your password. Use the following 6-digit verification code to complete the recovery process:</p>
            <div style="font-size: 28px; font-weight: bold; background: #f1f5f9; padding: 12px 24px; display: inline-block; border-radius: 6px; letter-spacing: 4px; margin: 15px 0; color: #0891b2;">
              ${otp}
            </div>
            <p style="color: #64748b; font-size: 13px; margin-top: 20px;">This code will expire in 15 minutes. If you did not request a password reset, you can safely ignore this email.</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log(`Email successfully dispatched to ${email}`);
    } else {
      console.log('Gmail SMTP credentials not set in .env. Falling back to console OTP logging.');
    }

    res.json({ 
      message: 'If a matching account exists, a reset code has been sent.',
      devOtp: otp
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to request password reset.' });
  }
});

// POST /api/auth/reset-password - Verify code and change password
router.post('/reset-password', async (req, res) => {
  const { email, code, newPassword } = req.body;

  if (!email || !code || !newPassword) {
    return res.status(400).json({ error: 'Email, code, and new password are required.' });
  }

  try {
    const users = await db.query('SELECT * FROM users WHERE email = $1', [email.trim()]);
    if (users.length === 0) {
      return res.status(400).json({ error: 'Invalid email, code, or expired request.' });
    }

    const user = users[0];

    if (!user.reset_token || user.reset_token !== code.trim()) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    const expiryTime = new Date(user.reset_token_expires).getTime();
    if (Date.now() > expiryTime) {
      return res.status(400).json({ error: 'Verification code has expired.' });
    }

    // Hash and save new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await db.query(
      'UPDATE users SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL WHERE id = $2',
      [hashedPassword, user.id]
    );

    res.json({ message: 'Password reset successful. You can now log in with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

module.exports = router;
