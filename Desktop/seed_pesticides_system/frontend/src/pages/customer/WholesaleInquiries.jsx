// frontend/src/pages/customer/WholesaleInquiries.jsx
import { useState, useEffect } from 'react';
import { HiClock, HiCheckCircle, HiXCircle, HiDocumentText } from 'react-icons/hi';
import useToast from '../../hooks/useToast';
import api from '../../services/api';

const WholesaleInquiries = () => {
  const { showSuccess, showError } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInquiries();
  }, []);

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      const response = await api.get('/wholesale/my-inquiries');
      setInquiries(response.data.data);
    } catch {
      showError('Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptQuote = async (inquiryId) => {
    try {
      await api.patch(`/wholesale/${inquiryId}/respond`, {
        accepted: true,
        message: 'I accept this quote',
      });
      showSuccess('Quote accepted! Supplier will contact you.');
      fetchInquiries();
    } catch {
      showError('Failed to accept quote');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { icon: HiClock, text: 'Pending', class: 'bg-yellow-100 text-yellow-700' },
      quoted: { icon: HiDocumentText, text: 'Quote Received', class: 'bg-blue-100 text-blue-700' },
      accepted: { icon: HiCheckCircle, text: 'Accepted', class: 'bg-green-100 text-green-700' },
      rejected: { icon: HiXCircle, text: 'Rejected', class: 'bg-red-100 text-red-700' },
    };
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${badge.class}`}>
        <Icon className="w-4 h-4" />
        {badge.text}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading inquiries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Wholesale Inquiries</h1>

        {inquiries.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No inquiries yet</h3>
            <p className="text-gray-600">When you request bulk orders, they'll appear here</p>
          </div>
        ) : (
          <div className="space-y-6">
            {inquiries.map((inquiry) => (
              <div key={inquiry._id} className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-start gap-4">
                  <img
                    src={inquiry.product?.images?.[0]?.url || '/placeholder.png'}
                    alt={inquiry.product?.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-bold text-gray-900">{inquiry.product?.name}</h3>
                        <p className="text-sm text-gray-600">
                          Supplier: {inquiry.supplier?.businessDetails?.businessName || inquiry.supplier?.name}
                        </p>
                      </div>
                      {getStatusBadge(inquiry.status)}
                    </div>

                    <div className="grid grid-cols-2 gap-4 my-4">
                      <div>
                        <p className="text-xs text-gray-600">Quantity</p>
                        <p className="font-semibold">{inquiry.quantity} {inquiry.product?.unit}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Inquiry Date</p>
                        <p className="font-semibold">{new Date(inquiry.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 mb-4">
                      <p className="text-xs text-gray-600 mb-1">Your Message:</p>
                      <p className="text-sm text-gray-900">{inquiry.message}</p>
                    </div>

                    {inquiry.status === 'quoted' && inquiry.supplierResponse && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                        <p className="font-semibold text-blue-900 mb-2">
                          💰 Quote: ₹{inquiry.supplierResponse.quotedPrice?.toLocaleString()}
                        </p>
                        <p className="text-sm text-blue-700 mb-3">{inquiry.supplierResponse.message}</p>
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleAcceptQuote(inquiry._id)}
                            className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-lg"
                          >
                            Accept Quote
                          </button>
                          <button className="bg-gray-300 hover:bg-gray-400 text-gray-700 font-semibold px-6 py-2 rounded-lg">
                            Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {inquiry.status === 'accepted' && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <p className="text-sm text-green-700">
                          ✅ Quote accepted! The supplier will contact you to finalize the order.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WholesaleInquiries;