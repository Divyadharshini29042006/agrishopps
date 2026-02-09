// backend/src/controllers/supplier/supplierOrderController.js
import Order from '../../models/Order.js';
import Product from '../../models/Product.js';
import Notification from '../../models/Notification.js';
import User from '../../models/User.js';

/**
 * @desc    Get all orders for supplier (where supplier is seller)
 * @route   GET /api/supplier/orders
 * @access  Private (Supplier only)
 */
export const getSupplierOrders = async (req, res) => {
  try {
    const supplierId = req.user._id;
    const { status, search } = req.query;

    // Build query
    let query = { seller: supplierId };

    // Add status filter if provided
    if (status && status !== 'all') {
      query.status = status;
    }

    // Fetch orders
    let orders = await Order.find(query)
      .populate('customer', 'name email phone role')
      .populate('seller', 'name email')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 });

    // Apply search filter if provided
    if (search) {
      const searchLower = search.toLowerCase();
      orders = orders.filter(
        (order) =>
          order.orderNumber?.toLowerCase().includes(searchLower) ||
          order.customer?.name?.toLowerCase().includes(searchLower) ||
          order.customer?.email?.toLowerCase().includes(searchLower)
      );
    }

    // Calculate status counts
    const allOrders = await Order.find({ seller: supplierId });
    const counts = {
      all: allOrders.length,
      pending: allOrders.filter((o) => o.status === 'pending').length,
      confirmed: allOrders.filter((o) => o.status === 'confirmed').length,
      processing: allOrders.filter((o) => o.status === 'processing').length,
      shipped: allOrders.filter((o) => o.status === 'shipped').length,
      delivered: allOrders.filter((o) => o.status === 'delivered').length,
      cancelled: allOrders.filter((o) => o.status === 'cancelled').length,
    };

    res.status(200).json({
      success: true,
      data: orders,
      counts,
    });
  } catch (error) {
    console.error('Error fetching supplier orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single order details by ID
 * @route   GET /api/supplier/orders/:id
 * @access  Private (Supplier only)
 */
export const getSupplierOrderById = async (req, res) => {
  try {
    const supplierId = req.user._id;
    const { id } = req.params;

    // Find order and verify supplier is the seller
    const order = await Order.findOne({
      _id: id,
      seller: supplierId,
    })
      .populate('customer', 'name email phone role')
      .populate('seller', 'name email businessName')
      .populate('items.product', 'name images price');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found or you are not authorized to view it',
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order details',
      error: error.message,
    });
  }
};

/**
 * @desc    Update order status
 * @route   PATCH /api/supplier/orders/:id/status
 * @access  Private (Supplier only)
 */
export const updateSupplierOrderStatus = async (req, res) => {
  try {
    const supplierId = req.user._id;
    const { id } = req.params;
    const { status } = req.body;

    // Validate status
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value',
      });
    }

    // Find order and verify supplier is the seller
    const order = await Order.findOne({
      _id: id,
      seller: supplierId,
    }).populate('customer', 'name email');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found or you are not authorized to update it',
      });
    }

    // Check if order can be updated
    if (order.status === 'delivered' || order.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: `Cannot update order status. Order is already ${order.status}`,
      });
    }

    // Validate status progression
    const statusProgression = {
      pending: ['confirmed', 'processing', 'cancelled'],
      confirmed: ['processing', 'shipped', 'cancelled'],
      processing: ['shipped', 'delivered', 'cancelled'],
      shipped: ['delivered', 'cancelled'],
    };

    if (!statusProgression[order.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${order.status} to ${status}`,
      });
    }

    // Update order status
    order.status = status;
    
    // Update payment status for COD orders when delivered
    if (status === 'delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'completed';
    }

    await order.save();

    // Create notification for customer
    try {
      await Notification.create({
        user: order.customer._id,
        type: `order_${status}`,
        title: 'Order Status Updated',
        message: `Your order #${order.orderNumber} status has been updated to: ${status}`,
        relatedOrder: order._id,
        actionUrl: `/orders/${order._id}`,
        actionText: 'View Order',
      });
    } catch (notifError) {
      console.error('Error creating notification:', notifError);
      // Don't fail the request if notification creation fails
    }

    // Populate for response
    await order.populate('customer', 'name email phone role');
    await order.populate('seller', 'name email businessName');
    await order.populate('items.product', 'name images price');

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: order,
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message,
    });
  }
};