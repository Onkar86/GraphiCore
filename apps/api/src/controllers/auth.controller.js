const { validationResult } = require('express-validator');
const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  setRefreshCookie,
} = require('../config/jwt');

// ── Register ─────────────────────────────────────────────────────────────────
const register = async (req, res) => {
  // Validate input
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, email, password, role } = req.body;

  // Only allow buyer/designer registration (admin created manually)
  const allowedRoles = ['buyer', 'designer'];
  const userRole = allowedRoles.includes(role) ? role : 'buyer';

  const user = await User.create({ name, email, password, role: userRole });

  const accessToken  = generateAccessToken({ id: user._id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user._id, role: user.role });

  // Save refresh token to DB (multi-device)
  user.refreshTokens.push(refreshToken);
  await user.save({ validateBeforeSave: false });

  setRefreshCookie(res, refreshToken);

  return res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data:    { user, accessToken },
  });
};

// ── Login ─────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Account is suspended. Contact support.' });
  }

  const accessToken  = generateAccessToken({ id: user._id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user._id, role: user.role });

  // Limit stored refresh tokens to last 5 (5 devices max)
  if (user.refreshTokens.length >= 5) user.refreshTokens.shift();
  user.refreshTokens.push(refreshToken);
  await user.save({ validateBeforeSave: false });

  setRefreshCookie(res, refreshToken);

  return res.json({
    success: true,
    message: 'Login successful.',
    data:    { user, accessToken },
  });
};

// ── Refresh Token ─────────────────────────────────────────────────────────────
const refresh = async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    return res.status(401).json({ success: false, message: 'No refresh token.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.refreshTokens.includes(token)) {
    return res.status(401).json({ success: false, message: 'Refresh token revoked.' });
  }

  // Rotate: replace old token with new one
  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  const newRefreshToken = generateRefreshToken({ id: user._id, role: user.role });
  const newAccessToken  = generateAccessToken({ id: user._id, role: user.role });

  user.refreshTokens.push(newRefreshToken);
  await user.save({ validateBeforeSave: false });

  setRefreshCookie(res, newRefreshToken);

  return res.json({ success: true, data: { accessToken: newAccessToken } });
};

// ── Logout ────────────────────────────────────────────────────────────────────
const logout = async (req, res) => {
  const token = req.cookies?.refreshToken;

  if (token) {
    // Remove this specific token from DB (logout current device only)
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { refreshTokens: token },
    });
  }

  res.clearCookie('refreshToken');
  return res.json({ success: true, message: 'Logged out successfully.' });
};

// ── Get Current User (me) ─────────────────────────────────────────────────────
const getMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  return res.json({ success: true, data: { user } });
};

// ── Update Profile ─────────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  const { name, bio, portfolio, avatar } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { name, bio, portfolio, avatar },
    { new: true, runValidators: true }
  );
  return res.json({ success: true, data: { user } });
};

module.exports = { register, login, refresh, logout, getMe, updateProfile };
