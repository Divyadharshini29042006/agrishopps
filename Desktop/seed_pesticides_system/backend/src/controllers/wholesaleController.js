// backend/src/controllers/wholesaleController.js
import WholesaleInquiry from '../models/WholesaleInquiry.js';
import Product from '../models/Product.js';
import Notification from '../models/Notification.js';

// Create wholesale inquiry
export const createWholesaleInquiry = async (req, res) => {
  try {
    const { productId, quantity, message } = req.body;

    const product = await Product.findById(productId).populate('seller');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.seller.role !== 'supplier') {
      return res.status(400).json({ success: false, message: 'Product seller is not a supplier' });
    }

    // Use new + save instead of create to ensure pre-save hook runs
    const inquiry = new WholesaleInquiry({
      customer: req.user._id,
      supplier: product.seller._id,
      product: productId,
      quantity,
      message,
    });

    await inquiry.save();

    await Notification.create({
      user: product.seller._id,
      type: 'wholesale_inquiry',
      title: 'New Bulk Order Inquiry',
      message: `${req.user.name} wants to order ${quantity} ${product.unit} of ${product.name}`,
      relatedInquiry: inquiry._id,
      priority: 'high',
    });

    res.status(201).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get customer inquiries
export const getMyInquiries = async (req, res) => {
  try {
    const inquiries = await WholesaleInquiry.find({ customer: req.user._id })
      .populate('product', 'name images unit')
      .populate('supplier', 'name businessDetails')
      .sort('-createdAt');

    res.status(200).json({ success: true, data: inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get supplier inquiries
export const getSupplierInquiries = async (req, res) => {
  try {
    const inquiries = await WholesaleInquiry.find({ supplier: req.user._id })
      .populate('product', 'name images unit')
      .populate('customer', 'name email phone')
      .sort('-createdAt');

    res.status(200).json({ success: true, data: inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Supplier responds with quote
export const respondToInquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const { quotedPrice, message } = req.body;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, supplier: req.user._id });
    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    inquiry.status = 'quoted';
    inquiry.supplierResponse = {
      quotedPrice,
      message,
      respondedAt: new Date(),
    };
    await inquiry.save();

    await Notification.create({
      user: inquiry.customer,
      type: 'wholesale_quote',
      title: 'Quote Received',
      message: `Supplier quoted ₹${quotedPrice} for your bulk order`,
      relatedInquiry: inquiry._id,
    });

    res.status(200).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Customer accepts/rejects quote
export const respondToQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const { accepted, message } = req.body;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, customer: req.user._id });
    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    inquiry.status = accepted ? 'accepted' : 'rejected';
    inquiry.customerResponse = {
      accepted,
      message,
      respondedAt: new Date(),
    };
    await inquiry.save();

    res.status(200).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export default {
  createWholesaleInquiry,
  getMyInquiries,
  getSupplierInquiries,
  respondToInquiry,
  respondToQuote,
};