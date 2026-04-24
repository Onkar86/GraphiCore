const jwt = require('jsonwebtoken');

/**
 * Generate a short-lived access token (15 min by default).
 */
const generateAccessToken = (payload) =>
  jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m',
  });

/**
 * Generate a long-lived refresh token (7 days by default).
 */
const generateRefreshToken = (payload) =>
  jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d',
  });

/**
 * Set the refresh token as an HttpOnly secure cookie.
 */
const setRefreshCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days in ms
  });
};

module.exports = { generateAccessToken, generateRefreshToken, setRefreshCookie };
