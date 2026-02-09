
// backend/src/controllers/authController.js
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getAdminUserId } from '../utils/helpers.js';
import {
  sendSellerRegistrationEmail,
  sendAdminNewSellerNotification
} from '../services/emailService.js';

/**
 * Generate JWT Token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

/**
 * @desc    Register new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      usageType,
      location,
      businessDetails,
    } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, password, and role',
      });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    // Validate role
    const validRoles = ['customer', 'retailer', 'supplier'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
      });
    }

    // For retailers/suppliers, require business details
    if ((role === 'retailer' || role === 'supplier') && !businessDetails?.businessName) {
      return res.status(400).json({
        success: false,
        message: 'Business details are required for retailers and suppliers',
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password, // Will be hashed by pre-save hook
      role,
      phone,
      usageType,
      location,
      businessDetails: (role === 'retailer' || role === 'supplier') ? businessDetails : undefined,
      preferences: {
        language: req.body.language || 'en',
      },
    });

    // ✅ Send emails for retailers/suppliers
    if (role === 'retailer' || role === 'supplier') {
      try {
        // Send registration email to seller
        await sendSellerRegistrationEmail(email, name, role);
        console.log(`✅ Registration email sent to ${email}`);
      } catch (emailError) {
        console.error('❌ Failed to send registration email:', emailError);
        // Don't fail registration if email fails
      }

      try {
        // Notify admin
        await sendAdminNewSellerNotification(name, email, role);
        console.log('✅ Admin notification email sent');
      } catch (emailError) {
        console.error('❌ Failed to send admin notification:', emailError);
      }

      // Create in-app notification for admin
      try {
        const adminId = await getAdminUserId();
        await Notification.create({
          user: adminId,
          type: 'user_approval_needed',
          title: 'New Seller Registration',
          message: `${name} registered as ${role} and needs approval`,
          priority: 'high',
        });
      } catch (notifError) {
        console.error('❌ Failed to create notification:', notifError);
      }
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: role === 'customer' 
        ? 'Registration successful!' 
        : 'Registration successful! Check your email for further instructions.',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
        token,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error registering user',
      error: error.message,
    });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Check password
    const isPasswordValid = await user.matchPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact admin.',
      });
    }

    // Check if seller is approved
    if ((user.role === 'retailer' || user.role === 'supplier') && !user.isApproved) {
      return res.status(403).json({
        success: false,
        message: 'Your account is pending admin approval. You will be notified once approved.',
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        location: user.location,
        usageType: user.usageType,
        businessDetails: user.businessDetails,
        preferences: user.preferences,
        isApproved: user.isApproved,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging in',
      error: error.message,
    });
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching profile',
      error: error.message,
    });
  }
};

/**
 * @desc    Logout user (client-side token deletion)
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = async (req, res) => {
  try {
    // Update last active
    req.user.lastActive = new Date();
    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging out',
      error: error.message,
    });
  }
};

/**
 * @desc    Update user language preference
 * @route   PUT /api/auth/language
 * @access  Private
 */
export const updateLanguage = async (req, res) => {
  try {
    const { language } = req.body;

    const validLanguages = ['en', 'hi', 'ta', 'te', 'kn', 'ml'];
    if (!validLanguages.includes(language)) {
      return res.status(400).json({
        success: false,
        message: `Invalid language. Must be one of: ${validLanguages.join(', ')}`,
      });
    }

    req.user.preferences.language = language;
    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Language updated successfully',
      data: {
        language: req.user.preferences.language,
      },
    });
  } catch (error) {
    console.error('Update language error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating language',
      error: error.message,
    });
  }
};

export default {
  register,
  login,
  getMe,
  logout,
  updateLanguage,
};