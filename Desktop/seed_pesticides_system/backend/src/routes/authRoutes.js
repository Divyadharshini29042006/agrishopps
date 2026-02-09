// backend/src/routes/authRoutes.js
import express from 'express';
import {
  register,
  login,
  getMe,
  logout,
  updateLanguage,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);
router.put('/language', protect, updateLanguage);

export default router;