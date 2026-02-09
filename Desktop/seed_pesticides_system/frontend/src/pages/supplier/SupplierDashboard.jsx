// frontend/src/pages/supplier/SupplierDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HiUpload, HiCheckCircle, HiShoppingBag, HiCurrencyRupee,
  HiTrendingUp, HiExclamationCircle, HiTrash, HiPlusCircle,
  HiCube, HiClipboardList, HiEye, HiClock
} from 'react-icons/hi';
import { useAuth } from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import api from '../../services/api';

const SupplierDashboard = () => {
  const { user, updateProfile } = useAuth();
  const { showSuccess, showError, showInfo } = useToast();
  
  const [stats, setStats] = useState({
    totalProducts: 0,
    approvedProducts: 0,
    pendingProducts: 0,
    rejectedProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  
  const [brandLogo, setBrandLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState(user?.businessDetails?.brandLogo?.url || '');
  const [isUploading, setIsUploading] = useState(false);
  const [recentProducts, setRecentProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch supplier products
      const productsRes = await api.get('products/my/products');
      const products = productsRes.data.data || productsRes.data || [];
      
      // Calculate stats
      const approved = products.filter(p => p.approvalStatus === 'approved').length;
      const pending = products.filter(p => p.approvalStatus === 'pending').length;
      const rejected = products.filter(p => p.approvalStatus === 'rejected').length;
      
      setStats({
        totalProducts: products.length,
        approvedProducts: approved,
        pendingProducts: pending,
        rejectedProducts: rejected,
        totalOrders: 0, // TODO: Add orders API
        totalRevenue: 0, // TODO: Calculate from orders
      });
      
      // Get recent products (last 5)
      setRecentProducts(products.slice(0, 5));
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      showError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showError('Logo must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        showError('Please upload an image file');
        return;
      }
      
      setBrandLogo(file);
      setLogoPreview(URL.createObjectURL(file));
      showInfo('Logo ready to upload. Click "Upload Logo" to save.');
    }
  };

  const handleLogoUpload = async () => {
    if (!brandLogo) {
      showError('Please select a logo first');
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('image', brandLogo);

      const response = await api.post('brands/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Update user profile with new brandLogo
      await updateProfile({
        businessDetails: {
          ...user.businessDetails,
          brandLogo: response.data.data.brandLogo,
          brandLogoStatus: 'approved',
          showOnHomepage: true
        }
      });
      showSuccess('Brand logo uploaded successfully!');
      setBrandLogo(null);
      
    } catch (error) {
      console.error('Logo upload error:', error);
      showError(error.response?.data?.message || 'Failed to upload logo');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteLogo = async () => {
    if (!confirm('Are you sure you want to delete your brand logo?')) return;

    try {
      setIsUploading(true);
      await api.delete('brands/my-logo');
      
      await updateProfile({ businessDetails: { ...user.businessDetails, brandLogo: null } });
      setLogoPreview('');
      setBrandLogo(null);
      showSuccess('Brand logo deleted successfully');
      
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to delete logo');
    } finally {
      setIsUploading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: HiCube,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgLight: 'bg-blue-50',
    },
    {
      title: 'Approved Products',
      value: stats.approvedProducts,
      icon: HiCheckCircle,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgLight: 'bg-green-50',
    },
    {
      title: 'Pending Approval',
      value: stats.pendingProducts,
      icon: HiClock,
      color: 'bg-yellow-500',
      textColor: 'text-yellow-600',
      bgLight: 'bg-yellow-50',
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: HiClipboardList,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      bgLight: 'bg-purple-50',
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Supplier Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage your products and business</p>
        </div>

        {/* Brand Logo Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <HiShoppingBag className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">Brand Logo</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Logo Preview */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Current Logo</p>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                {logoPreview ? (
                  <div className="space-y-4">
                    <img
                      src={logoPreview}
                      alt="Brand Logo"
                      className="w-32 h-32 object-contain mx-auto rounded-lg border-2 border-blue-600 p-2"
                    />
                    {user?.businessDetails?.brandLogo && (
                      <button
                        onClick={handleDeleteLogo}
                        disabled={isUploading}
                        className="flex items-center gap-2 mx-auto text-red-600 hover:text-red-700 disabled:opacity-50 text-sm font-medium"
                      >
                        <HiTrash className="w-4 h-4" />
                        Delete Logo
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="py-8">
                    <HiShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">No logo uploaded yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Upload Section */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Upload New Logo</p>
              <div className="space-y-4">
                <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 bg-blue-50">
                  <input
                    type="file"
                    id="logo-upload"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                    disabled={isUploading}
                  />
                  <label
                    htmlFor="logo-upload"
                    className="flex flex-col items-center cursor-pointer"
                  >
                    <HiUpload className="w-12 h-12 text-blue-600 mb-3" />
                    <span className="text-sm font-medium text-blue-600 mb-1">
                      Click to upload logo
                    </span>
                    <span className="text-xs text-gray-500">PNG, JPG up to 5MB</span>
                  </label>
                </div>

                {brandLogo && (
                  <button
                    onClick={handleLogoUpload}
                    disabled={isUploading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-2"
                  >
                    {isUploading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <HiCheckCircle className="w-5 h-5" />
                        Upload Logo
                      </>
                    )}
                  </button>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-xs text-blue-700 font-medium mb-2">Tips:</p>
                  <ul className="text-xs text-blue-600 space-y-1">
                    <li>• Use a square image (1:1 ratio)</li>
                    <li>• Recommended size: 500x500px</li>
                    <li>• Transparent background works best</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.bgLight} p-3 rounded-lg`}>
                    <IconComponent className={`w-8 h-8 ${stat.textColor}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/supplier/products/add"
              className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiPlusCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">Add New Product</p>
                <p className="text-sm text-blue-100">Create product listing</p>
              </div>
            </Link>

            <Link
              to="/supplier/products"
              className="flex items-center gap-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiCube className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">View All Products</p>
                <p className="text-sm text-green-100">Manage inventory</p>
              </div>
            </Link>

            <Link
              to="/supplier/orders"
              className="flex items-center gap-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiClipboardList className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">View Orders</p>
                <p className="text-sm text-purple-100">Track shipments</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Products */}
        {recentProducts.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Recent Products</h2>
              <Link
                to="/supplier/products"
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                View All →
              </Link>
            </div>

            <div className="space-y-4">
              {recentProducts.map((product) => (
                <div
                  key={product._id}
                  className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <img
                    src={product.images?.[0]?.url || '/placeholder-product.png'}
                    alt={product.name}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{product.name}</h3>
                    <p className="text-sm text-gray-600">
                      ₹{product.price} / {product.unit} • Stock: {product.stock}
                    </p>
                  </div>
                  <div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        product.approvalStatus === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : product.approvalStatus === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {product.approvalStatus.charAt(0).toUpperCase() + product.approvalStatus.slice(1)}
                    </span>
                  </div>
                  <Link
                    to={`/supplier/products/edit/${product._id}`}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    Edit
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupplierDashboard;