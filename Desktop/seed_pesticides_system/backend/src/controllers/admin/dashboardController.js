// backend/src/controllers/admin/dashboardController.js
import User from '../../models/User.js';
import Product from '../../models/Product.js';
import Order from '../../models/Order.js';
import WholesaleInquiry from '../../models/WholesaleInquiry.js';

/**
 * @desc    Get admin dashboard statistics
 * @route   GET /api/admin/dashboard/stats
 * @access  Private (Admin only)
 */
export const getDashboardStats = async (req, res) => {
  try {
    // User statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const pendingApprovals = await User.countDocuments({
      role: { $in: ['retailer', 'supplier'] },
      isApproved: false,
      isActive: true
    });

    const usersByRole = {
      customers: await User.countDocuments({ role: 'customer' }),
      retailers: await User.countDocuments({ role: 'retailer', isApproved: true }),
      suppliers: await User.countDocuments({ role: 'supplier', isApproved: true }),
      admins: await User.countDocuments({ role: 'admin' })
    };

    // Product statistics
    const totalProducts = await Product.countDocuments();
    const activeProducts = await Product.countDocuments({ 
      isActive: true, 
      approvalStatus: 'approved' 
    });
    const pendingProducts = await Product.countDocuments({ 
      approvalStatus: 'pending',
      isActive: true 
    });
    const lowStockProducts = await Product.countDocuments({
      isActive: true,
      approvalStatus: 'approved',
      $expr: { $lte: ['$stock', '$lowStockThreshold'] }
    });

    // Order statistics
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const completedOrders = await Order.countDocuments({ status: 'delivered' });
    const totalRevenue = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    // Wholesale inquiry statistics
    const totalInquiries = await WholesaleInquiry.countDocuments();
    const pendingInquiries = await WholesaleInquiry.countDocuments({ status: 'pending' });
    const completedInquiries = await WholesaleInquiry.countDocuments({ status: 'completed' });

    // Recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    const newProductsThisMonth = await Product.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    const ordersThisMonth = await Order.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    const revenueThisMonth = await Order.aggregate([
      { 
        $match: { 
          createdAt: { $gte: thirtyDaysAgo },
          status: { $ne: 'cancelled' }
        } 
      },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          pendingApprovals,
          byRole: usersByRole,
          newThisMonth: newUsersThisMonth
        },
        products: {
          total: totalProducts,
          active: activeProducts,
          pending: pendingProducts,
          lowStock: lowStockProducts,
          newThisMonth: newProductsThisMonth
        },
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          completed: completedOrders,
          thisMonth: ordersThisMonth
        },
        revenue: {
          total: totalRevenue[0]?.total || 0,
          thisMonth: revenueThisMonth[0]?.total || 0
        },
        wholesale: {
          total: totalInquiries,
          pending: pendingInquiries,
          completed: completedInquiries
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard statistics',
      error: error.message
    });
  }
};

/**
 * @desc    Get recent activity
 * @route   GET /api/admin/dashboard/activity
 * @access  Private (Admin only)
 */
export const getRecentActivity = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    // Recent user registrations
    const recentUsers = await User.find()
      .select('name email role createdAt isApproved')
      .sort('-createdAt')
      .limit(Number(limit));

    // Recent products
    const recentProducts = await Product.find()
      .select('name seller category approvalStatus createdAt')
      .populate('seller', 'name')
      .populate('category', 'name')
      .sort('-createdAt')
      .limit(Number(limit));

    // Recent orders
    const recentOrders = await Order.find()
      .select('orderNumber customer totalAmount status createdAt')
      .populate('customer', 'name email')
      .sort('-createdAt')
      .limit(Number(limit));

    // Recent wholesale inquiries
    const recentInquiries = await WholesaleInquiry.find()
      .select('inquiryNumber customer product status createdAt')
      .populate('customer', 'name')
      .populate('product', 'name')
      .sort('-createdAt')
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      data: {
        recentUsers,
        recentProducts,
        recentOrders,
        recentInquiries
      }
    });
  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recent activity',
      error: error.message
    });
  }
};

/**
 * @desc    Get sales analytics
 * @route   GET /api/admin/dashboard/analytics
 * @access  Private (Admin only)
 */
export const getSalesAnalytics = async (req, res) => {
  try {
    const { period = '30' } = req.query; // days

    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - Number(period));

    // Daily revenue
    const dailyRevenue = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: daysAgo },
          status: { $ne: 'cancelled' }
        }
      },
      {
        $group: {
          _id: { 
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } 
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Top selling products
    const topProducts = await Order.aggregate([
      { $match: { createdAt: { $gte: daysAgo } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.total' }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: 10 }
    ]);

    // Populate product names
    await Product.populate(topProducts, { path: '_id', select: 'name images' });

    // Orders by status
    const ordersByStatus = await Order.aggregate([
      { $match: { createdAt: { $gte: daysAgo } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      period: `Last ${period} days`,
      data: {
        dailyRevenue,
        topProducts,
        ordersByStatus
      }
    });
  } catch (error) {
    console.error('Get sales analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sales analytics',
      error: error.message
    });
  }
};

export default {
  getDashboardStats,
  getRecentActivity,
  getSalesAnalytics
};