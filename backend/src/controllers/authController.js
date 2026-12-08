const authService = require('../services/authService');
const { config } = require('../config/env');

async function login(req, res, next) {
  try {
    const { email, password, role } = req.body;
    const { token, user } = await authService.login({ email, password, role });

    res.cookie(config.jwt.cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      maxAge: 8 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

function logout(req, res) {
  res.clearCookie(config.jwt.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

module.exports = {
  login,
  logout,
  getCurrentUser,
};
