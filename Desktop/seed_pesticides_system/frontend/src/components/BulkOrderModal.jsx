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
    if (quantity < 100) {
      showError('Minimum bulk order quantity is 100 units');
      return;
    }

    if (!message.trim()) {
      showError('Please enter a message');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/wholesale', {
        productId: product._id,
        variantId: selectedVariant?._id,
        quantity,
        message,
      });

      showSuccess('Bulk order inquiry sent to supplier!');
      onClose();
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to send inquiry';

      // Check if it's a duplicate inquiry error
      if (errorMessage.includes('already have a pending inquiry')) {
        showError('You already have a pending inquiry for this product. Please check "My Wholesale Inquiries" page.');
      } else {
        showError(errorMessage);
      }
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
          <div className="flex gap-4 bg-gray-100 rounded-lg p-4 border border-gray-200">
            <img
              src={product.images?.[0]?.url || '/placeholder.png'}
              alt={product.name}
              className="w-24 h-24 object-cover rounded-lg border border-gray-300"
            />
            <div className="flex-1">
              <h4 className="font-bold text-gray-900 text-lg">{product.name}</h4>
              {selectedVariant && (
                <p className="text-sm text-green-700 font-semibold">
                  Size: {selectedVariant.size}
                </p>
              )}
              <p className="text-sm text-gray-600">
                Supplier: {product.seller?.businessDetails?.businessName || product.seller?.name}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-bold text-sm">
                  Quantity: {quantity} {sizeInfo}
                </span>
                {quantity < 100 && (
                  <span className="text-xs text-red-600 font-bold">
                    ⚠️ Minimum 100 required
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Pricing Estimate */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h5 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
              💰 Estimated Bulk Pricing
            </h5>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Standard Price per unit:</span>
                <span className="font-semibold text-gray-900">
                  ₹{pricePerUnit.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Normal Total:</span>
                <span className="font-semibold text-gray-500 line-through">
                  ₹{normalPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center bg-green-100 px-2 py-1 rounded">
                <span className="text-green-800 font-semibold">Estimated Bulk Discount ({estimatedDiscount}%):</span>
                <span className="font-bold text-green-700">
                  -₹{Math.round(savings).toLocaleString()}
                </span>
              </div>
              <div className="border-t border-blue-300 pt-3 mt-1 flex justify-between items-center">
                <span className="font-bold text-blue-900">Estimated Total:</span>
                <span className="text-2xl font-black text-blue-600">
                  ₹{Math.round(discountedPrice).toLocaleString()}
                </span>
              </div>
            </div>
            <p className="text-[10px] text-gray-500 mt-4 uppercase tracking-wider font-bold">
              * This is an estimate. The supplier will provide a final quoted price.
            </p>
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              Your Message to Supplier *
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell the supplier about your requirements, destination, or any specific requests..."
              rows="4"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none transition-all"
            />
          </div>

          {/* Policy Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
              <h5 className="font-bold text-orange-900 mb-2 flex items-center gap-2 text-sm">
                ⏱️ 48-Hour Acceptance
              </h5>
              <p className="text-xs text-orange-800 leading-relaxed">
                Once the supplier sends a quote, you have **48 hours** to accept it. After this, the quote expires and you must re-apply.
              </p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
              <h5 className="font-bold text-purple-900 mb-2 flex items-center gap-2 text-sm">
                📦 Stock Reservation
              </h5>
              <p className="text-xs text-purple-800 leading-relaxed">
                When a supplier provides a quote, the stock is **temporarily reserved** for you until the quote expires or is accepted.
              </p>
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h5 className="font-bold text-gray-900 mb-2 text-sm">📋 Process Flow:</h5>
            <div className="space-y-3 mt-3">
              {[
                { step: '1', text: 'Submit this inquiry to the supplier.' },
                { step: '2', text: 'Supplier reviews and sends a formal quote.' },
                { step: '3', text: 'You accept the quote within 48 hours.' },
                { step: '4', text: 'Proceed to checkout and complete payment.' }
              ].map((item) => (
                <div key={item.step} className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-5 h-5 bg-gray-800 text-white rounded-full flex items-center justify-center text-[10px] font-bold">
                    {item.step}
                  </span>
                  <p className="text-xs text-gray-700">{item.text}</p>
                </div>
              ))}
            </div>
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