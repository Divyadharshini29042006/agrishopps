// backend/src/controllers/wholesaleController.js - ENHANCED
import WholesaleInquiry from '../models/WholesaleInquiry.js';
import Product from '../models/Product.js';
import Notification from '../models/Notification.js';
import sendEmail from '../services/emailService.js';
import {
  wholesaleInquiryReceivedTemplate,
  wholesaleQuoteReceivedTemplate,
  wholesaleQuoteAcceptedTemplate,
  wholesaleQuoteRejectedTemplate,
  wholesaleInquiryRejectedTemplate,
} from '../utils/emailTemplates.js';



// Create wholesale inquiry - ENHANCED
export const createWholesaleInquiry = async (req, res) => {
  try {
    const { productId, quantity, message } = req.body;
    console.log('📝 Creating inquiry:', { productId, quantity, customerId: req.user._id });

    // Validate minimum bulk quantity
    if (quantity < 100) {
      console.log('❌ Quantity too low:', quantity);
      return res.status(400).json({
        success: false,
        message: 'Minimum bulk order quantity is 100 units'
      });
    }

    const product = await Product.findById(productId).populate('seller');
    if (!product) {
      console.log('❌ Product not found:', productId);
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.seller.role !== 'supplier') {
      console.log('❌ Seller is not supplier:', product.seller.role);
      return res.status(400).json({ success: false, message: 'Product seller is not a supplier' });
    }

    // Check for existing pending inquiry for same product
    console.log('🔍 Checking for existing inquiry...');
    const existingInquiry = await WholesaleInquiry.findOne({
      customer: req.user._id,
      product: productId,
      status: { $in: ['pending', 'quoted'] }
    });

    console.log('🔍 Existing inquiry result:', existingInquiry ? 'FOUND' : 'NOT FOUND');

    if (existingInquiry) {
      console.log('❌ Duplicate inquiry detected:', existingInquiry._id);
      return res.status(400).json({
        success: false,
        message: 'You already have a pending inquiry for this product'
      });
    }


    // Create inquiry
    const inquiry = new WholesaleInquiry({
      customer: req.user._id,
      supplier: product.seller._id,
      product: productId,
      quantity,
      message,
      minimumBulkQuantity: 100,
    });

    await inquiry.save();

    // Create notification
    await Notification.create({
      user: product.seller._id,
      type: 'wholesale_inquiry_received',
      title: 'New Bulk Order Inquiry',
      message: `${req.user.name} wants to order ${quantity} ${product.unit} of ${product.name}`,
      relatedInquiry: inquiry._id,
      priority: 'high',
    });

    // Send email to supplier
    try {
      const emailTemplate = wholesaleInquiryReceivedTemplate(
        product.seller.name,
        req.user.name,
        product.name,
        quantity,
        product.unit,
        message,
        inquiry.inquiryNumber
      );
      await sendEmail(product.seller.email, emailTemplate.subject, emailTemplate.html);
    } catch (emailError) {
      console.error('Failed to send inquiry email:', emailError);
    }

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

// Supplier responds with quote - ENHANCED
export const respondToInquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const { quotedPrice, message, minimumBulkQuantity } = req.body;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, supplier: req.user._id })
      .populate('product')
      .populate('customer');

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    if (inquiry.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Inquiry already responded to' });
    }

    // Validate minimum bulk quantity
    const minQty = minimumBulkQuantity || 100;
    if (inquiry.quantity < minQty) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity is below minimum bulk quantity of ${minQty}`
      });
    }

    // Check stock availability
    if (inquiry.product.stock < inquiry.quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock to fulfill this order'
      });
    }

    // Update inquiry
    inquiry.status = 'quoted';
    inquiry.supplierResponse = {
      quotedPrice,
      message,
      respondedAt: new Date(),
      minimumBulkQuantity: minQty,
    };
    inquiry.minimumBulkQuantity = minQty;
    inquiry.stockReserved = true;
    inquiry.reservedQuantity = inquiry.quantity;

    await inquiry.save(); // Pre-save hook will set acceptanceExpiresAt

    // Reserve stock in product
    inquiry.product.stock -= inquiry.quantity;
    await inquiry.product.save();

    // Create notification
    await Notification.create({
      user: inquiry.customer._id,
      type: 'wholesale_inquiry_response',
      title: 'Quote Received',
      message: `Supplier quoted ₹${quotedPrice} for your bulk order`,
      relatedInquiry: inquiry._id,
    });

    // Send email to customer
    try {
      const emailTemplate = wholesaleQuoteReceivedTemplate(
        inquiry.customer.name,
        req.user.name,
        inquiry.product.name,
        inquiry.quantity,
        inquiry.product.unit,
        quotedPrice,
        message,
        inquiry.inquiryNumber,
        inquiry.acceptanceExpiresAt
      );
      await sendEmail(inquiry.customer.email, emailTemplate.subject, emailTemplate.html);
    } catch (emailError) {
      console.error('Failed to send quote email:', emailError);
    }

    res.status(200).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Supplier rejects inquiry - NEW
export const rejectInquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, supplier: req.user._id })
      .populate('product')
      .populate('customer');

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    if (inquiry.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Inquiry already responded to' });
    }

    inquiry.status = 'rejected';
    inquiry.rejectionReason = rejectionReason || 'Supplier declined the inquiry';
    await inquiry.save();

    // Create notification
    await Notification.create({
      user: inquiry.customer._id,
      type: 'wholesale_inquiry_rejected',
      title: 'Bulk Order Inquiry Declined',
      message: `Supplier declined your bulk order inquiry`,
      relatedInquiry: inquiry._id,
    });

    // Send email to customer
    try {
      const emailTemplate = wholesaleInquiryRejectedTemplate(
        inquiry.customer.name,
        req.user.name,
        inquiry.product.name,
        inquiry.quantity,
        inquiry.product.unit,
        inquiry.rejectionReason,
        inquiry.inquiryNumber
      );
      await sendEmail(inquiry.customer.email, emailTemplate.subject, emailTemplate.html);
    } catch (emailError) {
      console.error('Failed to send rejection email:', emailError);
    }

    res.status(200).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Customer accepts/rejects quote - ENHANCED
export const respondToQuote = async (req, res) => {
  try {
    const { id } = req.params;
    const { accepted, message } = req.body;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, customer: req.user._id })
      .populate('product')
      .populate('supplier');

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    if (inquiry.status !== 'quoted') {
      return res.status(400).json({ success: false, message: 'No quote available to respond to' });
    }

    // Check if acceptance has expired
    if (inquiry.isExpired) {
      return res.status(400).json({
        success: false,
        message: 'Quote has expired. Please submit a new inquiry.'
      });
    }

    inquiry.status = accepted ? 'accepted' : 'rejected';
    inquiry.customerResponse = {
      accepted,
      message: message || (accepted ? 'I accept this quote' : 'I decline this quote'),
      respondedAt: new Date(),
    };

    // If rejected, release reserved stock
    if (!accepted && inquiry.stockReserved) {
      inquiry.product.stock += inquiry.reservedQuantity;
      await inquiry.product.save();
      inquiry.stockReserved = false;
      inquiry.reservedQuantity = 0;
    }

    await inquiry.save();

    // Send appropriate email
    try {
      if (accepted) {
        const emailTemplate = wholesaleQuoteAcceptedTemplate(
          inquiry.supplier.name,
          req.user.name,
          req.user.email,
          req.user.phone,
          inquiry.product.name,
          inquiry.quantity,
          inquiry.product.unit,
          inquiry.supplierResponse.quotedPrice,
          inquiry.inquiryNumber
        );
        await sendEmail(inquiry.supplier.email, emailTemplate.subject, emailTemplate.html);
      } else {
        const emailTemplate = wholesaleQuoteRejectedTemplate(
          inquiry.supplier.name,
          req.user.name,
          inquiry.product.name,
          inquiry.quantity,
          inquiry.product.unit,
          inquiry.inquiryNumber
        );
        await sendEmail(inquiry.supplier.email, emailTemplate.subject, emailTemplate.html);
      }
    } catch (emailError) {
      console.error('Failed to send response email:', emailError);
    }

    res.status(200).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Validate acceptance before payment - NEW
export const validateAcceptance = async (req, res) => {
  try {
    const { id } = req.params;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, customer: req.user._id })
      .populate('product')
      .populate('supplier');

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    const validationErrors = [];

    // Check status
    if (inquiry.status !== 'accepted') {
      validationErrors.push('Inquiry is not in accepted status');
    }

    // Check expiry
    if (inquiry.isExpired) {
      validationErrors.push('Acceptance has expired');
    }

    // Check product availability
    if (!inquiry.product || !inquiry.product.isActive) {
      validationErrors.push('Product is no longer available');
    }

    // Check supplier availability
    if (!inquiry.supplier || inquiry.supplier.status !== 'active') {
      validationErrors.push('Supplier is no longer available');
    }

    // Check stock
    if (inquiry.stockReserved && inquiry.product.stock < 0) {
      validationErrors.push('Stock is no longer available');
    }

    // Check quantity rules
    if (inquiry.quantity < inquiry.minimumBulkQuantity) {
      validationErrors.push(`Quantity is below minimum bulk quantity of ${inquiry.minimumBulkQuantity}`);
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        valid: false,
        errors: validationErrors
      });
    }

    res.status(200).json({
      success: true,
      valid: true,
      data: inquiry
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Complete order from accepted inquiry - NEW
export const completeOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const inquiry = await WholesaleInquiry.findOne({ _id: id, customer: req.user._id })
      .populate('product')
      .populate('supplier');

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    if (inquiry.status !== 'accepted') {
      return res.status(400).json({ success: false, message: 'Inquiry must be accepted first' });
    }

    // Validate before completing
    if (inquiry.isExpired) {
      return res.status(400).json({ success: false, message: 'Acceptance has expired' });
    }

    // Update inquiry status
    inquiry.status = 'completed';
    await inquiry.save();

    // TODO: Create actual order in Order model (future implementation)

    res.status(200).json({
      success: true,
      message: 'Order completed successfully',
      data: inquiry
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export default {
  createWholesaleInquiry,
  getMyInquiries,
  getSupplierInquiries,
  respondToInquiry,
  rejectInquiry,
  respondToQuote,
  validateAcceptance,
  completeOrder,
};
