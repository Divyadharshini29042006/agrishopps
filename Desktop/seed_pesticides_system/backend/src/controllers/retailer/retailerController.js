// backend/src/controllers/retailer/retailerController.js

import Product from '../../models/Product.js';
import Order from '../../models/Order.js';
import Notification from '../../models/Notification.js';
import User from '../../models/User.js';

/**
 * @desc    Get retailer dashboard stats
 * @route   GET /api/retailer/dashboard/stats
 * @access  Private (Retailer only)
 */
export const getRetailerDashboardStats = async (req, res) => {
  try {
    const retailerId = req.user._id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    // Get retailer's products (inventory)
    const inventory = await Product.find({
      seller: retailerId,
      isActive: true,
    });

    // Get orders from customers
    const allOrders = await Order.find({ seller: retailerId });
    const todayOrders = await Order.find({
      seller: retailerId,
      createdAt: { $gte: today },
    });
    const weekOrders = await Order.find({
      seller: retailerId,
      createdAt: { $gte: weekAgo },
    });
    const monthOrders = await Order.find({
      seller: retailerId,
      createdAt: { $gte: monthAgo },
    });

    // Calculate revenue
    const totalRevenue = allOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const todayRevenue = todayOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const weekRevenue = weekOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const monthRevenue = monthOrders.reduce((sum, order) => sum + order.totalAmount, 0);

    // Pending orders
    const pendingOrders = allOrders.filter(o => o.status === 'pending').length;

    // Low stock products
    const lowStockProducts = inventory.filter(p => p.stock <= p.lowStockThreshold);

    // Expiring soon products (within 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    
    const expiringProducts = inventory.filter(p => 
      p.hasExpiry && 
      p.expiryDate && 
      new Date(p.expiryDate) <= sevenDaysFromNow &&
      new Date(p.expiryDate) >= today
    );

    // Expired products
    const expiredProducts = inventory.filter(p =>
      p.hasExpiry &&
      p.expiryDate &&
      new Date(p.expiryDate) < today
    );

    // Top selling products
    const topProducts = await Product.find({
      seller: retailerId,
      isActive: true,
    })
      .sort({ soldQuantity: -1 })
      .limit(5)
      .select('name soldQuantity pricing.finalPrice images');

    // Recent activity
    const recentOrders = await Order.find({ seller: retailerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('customer', 'name email');

    res.status(200).json({
      success: true,
      data: {
        inventory: {
          total: inventory.length,
          lowStock: lowStockProducts.length,
          expiring: expiringProducts.length,
          expired: expiredProducts.length,
        },
        orders: {
          total: allOrders.length,
          pending: pendingOrders,
          today: todayOrders.length,
          week: weekOrders.length,
          month: monthOrders.length,
        },
        revenue: {
          total: totalRevenue,
          today: todayRevenue,
          week: weekRevenue,
          month: monthRevenue,
        },
        alerts: {
          lowStockProducts: lowStockProducts.slice(0, 5).map(p => ({
            id: p._id,
            name: p.name,
            stock: p.stock,
            threshold: p.lowStockThreshold,
          })),
          expiringProducts: expiringProducts.slice(0, 5).map(p => ({
            id: p._id,
            name: p.name,
            expiryDate: p.expiryDate,
            daysLeft: Math.ceil((new Date(p.expiryDate) - today) / (1000 * 60 * 60 * 24)),
          })),
          expiredProducts: expiredProducts.slice(0, 5).map(p => ({
            id: p._id,
            name: p.name,
            expiryDate: p.expiryDate,
          })),
        },
        topProducts,
        recentOrders,
      },
    });
  } catch (error) {
    console.error('Get retailer dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats',
      error: error.message,
    });
  }
};

/**
 * @desc    Get retailer's inventory
 * @route   GET /api/retailer/inventory
 * @access  Private (Retailer only)
 */
export const getRetailerInventory = async (req, res) => {
  try {
    const { status, search, sortBy } = req.query;
    const retailerId = req.user._id;

    let query = {
      seller: retailerId,
      isActive: true,
    };

    // Filter by status
    if (status === 'low_stock') {
      query = { ...query, $expr: { $lte: ['$stock', '$lowStockThreshold'] } };
    } else if (status === 'expiring') {
      const sevenDaysFromNow = new Date();
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
      query.hasExpiry = true;
      query.expiryDate = { $lte: sevenDaysFromNow, $gte: new Date() };
    } else if (status === 'expired') {
      query.hasExpiry = true;
      query.expiryDate = { $lt: new Date() };
    }

    // Search by name
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Sort options
    let sortOptions = {};
    if (sortBy === 'stock_asc') {
      sortOptions = { stock: 1 };
    } else if (sortBy === 'stock_desc') {
      sortOptions = { stock: -1 };
    } else if (sortBy === 'expiry_asc') {
      sortOptions = { expiryDate: 1 };
    } else {
      sortOptions = { createdAt: -1 };
    }

    const products = await Product.find(query)
      .sort(sortOptions)
      .populate('category.main category.sub category.type', 'name');

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.error('Get retailer inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch inventory',
      error: error.message,
    });
  }
};

/**
 * @desc    Update stock quantity
 * @route   PUT /api/retailer/inventory/:id/stock
 * @access  Private (Retailer only)
 */
export const updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation } = req.body; // operation: 'add' or 'set'

    const product = await Product.findOne({
      _id: id,
      seller: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (operation === 'add') {
      product.stock += quantity;
    } else {
      product.stock = quantity;
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: 'Stock updated successfully',
      data: product,
    });
  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update stock',
      error: error.message,
    });
  }
};

/**
 * @desc    Get products from suppliers (wholesale catalog)
 * @route   GET /api/retailer/suppliers/products
 * @access  Private (Retailer only)
 */
export const getSupplierProducts = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, page = 1, limit = 20 } = req.query;

    let query = {
      approvalStatus: 'approved',
      isActive: true,
    };

    // Only get products from suppliers (not other retailers)
    const suppliers = await User.find({ role: 'supplier', isApproved: true });
    const supplierIds = suppliers.map(s => s._id);
    query.seller = { $in: supplierIds };

    // Filter by category
    if (category) {
      query['category.main'] = category;
    }

    // Search
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Price range
    if (minPrice || maxPrice) {
      query['pricing.finalPrice'] = {};
      if (minPrice) query['pricing.finalPrice'].$gte = Number(minPrice);
      if (maxPrice) query['pricing.finalPrice'].$lte = Number(maxPrice);
    }

    const skip = (page - 1) * limit;

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('seller', 'name businessDetails')
      .populate('category.main category.sub category.type', 'name');

    const total = await Product.countDocuments(query);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get supplier products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch supplier products',
      error: error.message,
    });
  }
};

/**
 * @desc    Create bulk purchase order from supplier
 * @route   POST /api/retailer/purchase-from-supplier
 * @access  Private (Retailer only)
 */
export const purchaseFromSupplier = async (req, res) => {
  try {
    const { productId, quantity, notes } = req.body;
    const retailerId = req.user._id;

    // Get product
    const product = await Product.findById(productId).populate('seller');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Check if seller is a supplier
    if (product.seller.role !== 'supplier') {
      return res.status(400).json({
        success: false,
        message: 'Can only purchase from suppliers',
      });
    }

    // Check stock availability
    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${product.stock}`,
      });
    }

    // Generate order number
    const orderCount = await Order.countDocuments();
    const orderNumber = `ORD${Date.now()}${String(orderCount + 1).padStart(4, "0")}`;

    // Create order
    const order = await Order.create({
      orderNumber,
      customer: retailerId,
      seller: product.seller._id,
      items: [{
        product: product._id,
        productName: product.name,
        quantity,
        price: product.pricing.finalPrice,
        subtotal: product.pricing.finalPrice * quantity,
      }],
      deliveryAddress: req.user.businessDetails?.address || {
        fullName: req.user.name,
        phone: req.user.phone,
        addressLine1: 'Business Address',
        city: 'City',
        state: 'State',
        pincode: '000000',
      },
      orderType: 'wholesale',
      paymentMethod: 'cod',
      subtotal: product.pricing.finalPrice * quantity,
      totalAmount: product.pricing.finalPrice * quantity,
      customerNote: notes,
    });

    // Update supplier's product stock
    product.stock -= quantity;
    await product.save();

    // Notify supplier
    await Notification.create({
      user: product.seller._id,
      type: 'order_placed',
      title: 'New Bulk Order Received',
      message: `Retailer ${req.user.name} ordered ${quantity} ${product.unit} of ${product.name}`,
      relatedOrder: order._id,
      priority: 'high',
      actionUrl: `/supplier/orders/${order._id}`,
      actionText: 'View Order',
    });

    res.status(201).json({
      success: true,
      message: 'Purchase order created successfully',
      data: order,
    });
  } catch (error) {
    console.error('Purchase from supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create purchase order',
      error: error.message,
    });
  }
};

/**
 * @desc    Check for expiring products and create alerts
 * @route   POST /api/retailer/check-expiry-alerts
 * @access  Private (Retailer only)
 */
export const checkExpiryAlerts = async (req, res) => {
  try {
    const retailerId = req.user._id;
    const today = new Date();

    // Get products expiring in 7 days
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const expiringProducts = await Product.find({
      seller: retailerId,
      hasExpiry: true,
      expiryDate: {
        $gte: today,
        $lte: sevenDaysFromNow,
      },
      isActive: true,
    });

    // Create notifications for products expiring in 3 days or less
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    for (const product of expiringProducts) {
      const daysLeft = Math.ceil((new Date(product.expiryDate) - today) / (1000 * 60 * 60 * 24));

      if (daysLeft <= 3) {
        // Check if notification already exists
        const existingNotification = await Notification.findOne({
          user: retailerId,
          relatedProduct: product._id,
          type: 'product_expiring_soon',
          createdAt: { $gte: new Date(today.setHours(0, 0, 0, 0)) },
        });

        if (!existingNotification) {
          await Notification.create({
            user: retailerId,
            type: 'product_expiring_soon',
            title: 'Product Expiring Soon!',
            message: `${product.name} will expire in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`,
            relatedProduct: product._id,
            priority: daysLeft <= 1 ? 'urgent' : 'high',
            actionUrl: `/retailer/inventory`,
            actionText: 'View Inventory',
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      message: 'Expiry check completed',
      data: {
        expiringCount: expiringProducts.length,
      },
    });
  } catch (error) {
    console.error('Check expiry alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check expiry alerts',
      error: error.message,
    });
  }
};

export default {
  getRetailerDashboardStats,
  getRetailerInventory,
  updateStock,
  getSupplierProducts,
  purchaseFromSupplier,
  checkExpiryAlerts,
};