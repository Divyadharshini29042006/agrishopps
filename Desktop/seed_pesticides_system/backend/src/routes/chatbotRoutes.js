// backend/src/routes/chatbotRoutes.js
import express from 'express';
import {
  handleQuery,
  getRecommendations,
  getChatHistory,
  getSupportedLanguages,
} from '../controllers/chatbotController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/query', handleQuery);
router.post('/recommendations', getRecommendations);
router.get('/languages', getSupportedLanguages);

// Protected routes
router.get('/history', protect, getChatHistory);

export default router;