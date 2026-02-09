// backend/src/controllers/chatbotController.js
import { processChatbotQuery, SUPPORTED_LANGUAGES } from '../utils/chatbotRules.js';
import { getCurrentSeason, getCropsForSeason } from '../utils/seasonalData.js';
import Product from '../models/Product.js';

/**
 * @desc    Handle chatbot query
 * @route   POST /api/chatbot/query
 * @access  Public
 */
export const handleQuery = async (req, res) => {
  try {
    const { query, language = 'en' } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Query is required',
      });
    }

    // Validate language
    if (!SUPPORTED_LANGUAGES.includes(language)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported language. Supported: ${SUPPORTED_LANGUAGES.join(', ')}`,
      });
    }

    // Process the query
    const response = processChatbotQuery(query, language);

    // If intent is seasonal_query, add context with current season crops
    if (response.intent === 'seasonal_query') {
      const currentSeason = getCurrentSeason();
      const crops = getCropsForSeason(currentSeason);
      
      response.context = {
        season: currentSeason,
        crops: crops.slice(0, 10),
      };
    }

    res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('Chatbot query error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing query',
      error: error.message,
    });
  }
};

/**
 * @desc    Get product recommendations based on query
 * @route   POST /api/chatbot/recommendations
 * @access  Public
 */
export const getRecommendations = async (req, res) => {
  try {
    const { intent, category, season, language = 'en' } = req.body;

    const query = {
      approvalStatus: 'approved',
      isActive: true,
    };

    // Add filters based on intent
    if (category) {
      const categoryDoc = await Category.findOne({ type: category });
      if (categoryDoc) {
        query.category = categoryDoc._id;
      }
    }

    if (season) {
      query.seasons = season;
    }

    // Get products
    const products = await Product.find(query)
      .populate('category', 'name type')
      .populate('seller', 'name businessDetails.businessName')
      .limit(10)
      .sort('-rating.average');

    res.status(200).json({
      success: true,
      data: products,
      filters: { category, season },
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting recommendations',
      error: error.message,
    });
  }
};

/**
 * @desc    Get chatbot conversation history (if user is logged in)
 * @route   GET /api/chatbot/history
 * @access  Private
 */
export const getChatHistory = async (req, res) => {
  try {
    // This would require a ChatHistory model if you want to persist conversations
    // For now, return empty array as chat is session-based
    res.status(200).json({
      success: true,
      message: 'Chat history is session-based and not persisted',
      data: [],
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chat history',
      error: error.message,
    });
  }
};

/**
 * @desc    Get supported languages
 * @route   GET /api/chatbot/languages
 * @access  Public
 */
export const getSupportedLanguages = async (req, res) => {
  try {
    const languages = [
      { code: 'en', name: 'English', nativeName: 'English' },
      { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
      { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
      { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
      { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
      { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
    ];

    res.status(200).json({
      success: true,
      data: languages,
    });
  } catch (error) {
    console.error('Get languages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching languages',
      error: error.message,
    });
  }
};

export default {
  handleQuery,
  getRecommendations,
  getChatHistory,
  getSupportedLanguages,
};