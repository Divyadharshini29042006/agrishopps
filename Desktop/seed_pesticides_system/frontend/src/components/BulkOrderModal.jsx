// frontend/src/components/BulkOrderModal.jsx - UPDATED: Supports variant pricing
import { useState } from 'react';
import { HiX, HiCheckCircle } from 'react-icons/hi';
import useToast from '../hooks/useToast';
import api from '../services/api';

const BulkOrderModal = ({ product, selectedVariant, quantity, onClose }) => {
  const { showSuccess, showError } = useToast();
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!message.trim()) {
      showError('Please enter a message');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/wholesale', {
        productId: product._id,
        variantId: selectedVariant?._id, // Include variant if selected
        quantity,
        message,
      });

      showSuccess('Bulk order inquiry sent to supplier!');
      onClose();
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to send inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ Use selected variant price or base product price
  const pricePerUnit = selectedVariant 
    ? selectedVariant.finalPrice 
    : product.pricing.finalPrice;

  const estimatedDiscount = product.bulkOrder?.bulkDiscount || 10;
  const normalPrice = pricePerUnit * quantity;
  const discountedPrice = normalPrice * (1 - estimatedDiscount / 100);
  const savings = normalPrice - discountedPrice;

  // ✅ Display size info
  const sizeInfo = selectedVariant 
    ? `${selectedVariant.size}` 
    : product.unit;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-gray-900">🏭 Contact Supplier for Bulk Order</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <HiX className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Product Info */}
          <div className="flex gap-4 bg-gray-50 rounded-lg p-4">
            <img
              src={product.images?.[0]?.url || '/placeholder.png'}
              alt={product.name}
              className="w-20 h-20 object-cover rounded-lg"
            />
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">{product.name}</h4>
              {selectedVariant && (
                <p className="text-sm text-green-600 font-semibold">
                  Size: {selectedVariant.size}
                </p>
              )}
              <p className="text-sm text-gray-600">
                Supplier: {product.seller?.businessDetails?.businessName || product.seller?.name}
              </p>
              <p className="text-lg font-bold text-green-600 mt-1">
                Quantity: {quantity} × {sizeInfo}
              </p>
            </div>
          </div>

          {/* Pricing Estimate */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h5 className="font-semibold text-blue-900 mb-3">💰 Estimated Bulk Pricing</h5>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Price per unit:</span>
                <span className="font-semibold text-gray-900">
                  ₹{pricePerUnit.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Normal Total:</span>
                <span className="font-semibold text-gray-900 line-through">
                  ₹{normalPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Bulk Discount (~{estimatedDiscount}%):</span>
                <span className="font-semibold text-green-600">
                  -₹{savings.toLocaleString()}
                </span>
              </div>
              <div className="border-t border-blue-300 pt-2 flex justify-between">
                <span className="font-semibold text-blue-900">Estimated Total:</span>
                <span className="text-xl font-bold text-blue-600">
                  ₹{discountedPrice.toLocaleString()}
                </span>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-3">
              * Final price will be confirmed by supplier
            </p>
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Message to Supplier *
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Example: I need this product for my farm. Please provide your best bulk pricing and delivery timeline."
              rows="4"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
            />
          </div>

          {/* Info */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h5 className="font-semibold text-yellow-900 mb-2">📋 How It Works:</h5>
            <ol className="list-decimal list-inside space-y-1 text-sm text-yellow-800">
              <li>You submit this bulk order inquiry</li>
              <li>Supplier receives notification and reviews your request</li>
              <li>Supplier sends you a quote with final pricing</li>
              <li>You can accept/reject the quote</li>
              <li>If accepted, complete the order offline or through provided payment method</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-6 flex gap-3">
          <button
            onClick={onClose}
            disabled={submitting}
            className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 font-semibold py-3 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !message.trim()}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Sending...
              </>
            ) : (
              <>
                <HiCheckCircle className="w-5 h-5" />
                Send Inquiry
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkOrderModal;