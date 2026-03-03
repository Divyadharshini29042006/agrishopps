// frontend/src/pages/supplier/SupplierDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HiCube, HiClipboardList, HiEye, HiClock, HiChatAlt2, HiPlusCircle, HiCheckCircle, HiTruck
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

  const [recentProducts, setRecentProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch supplier dashboard stats
      const statsRes = await api.get('supplier/dashboard/stats');
      const dashboardStats = statsRes.data.data;

      setStats({
        totalProducts: dashboardStats.products.total,
        approvedProducts: dashboardStats.products.approved,
        pendingProducts: dashboardStats.products.pending,
        rejectedProducts: dashboardStats.products.rejected,
        totalOrders: dashboardStats.orders.total,
        totalRevenue: dashboardStats.revenue,
        pendingOrders: dashboardStats.orders.pending,
      });

      // ✅ OPTIMIZED: Fetch only the first 5 products
      const productsRes = await api.get('products/my/products?limit=5');
      const products = productsRes.data.data || productsRes.data || [];
      setRecentProducts(products);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      showError('Failed to load dashboard data');
    } finally {
      setLoading(false);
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

        {/* Pending Orders Alert */}
        {stats.pendingOrders > 0 && (
          <div className="mb-8 bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-sm animate-pulse">
            <div className="flex items-start">
              <HiClock className="w-6 h-6 text-red-600 mt-0.5" />
              <div className="ml-3 flex-1">
                <h3 className="text-sm font-semibold text-red-800">
                  {stats.pendingOrders} New Order{stats.pendingOrders !== 1 ? 's' : ''} Pending!
                </h3>
                <p className="text-sm text-red-700 mt-1">
                  You have new orders that need to be processed. Please check your orders page.
                </p>
                <Link
                  to="/supplier/orders?status=pending"
                  className="text-sm font-bold text-red-800 underline mt-2 inline-block hover:text-red-900"
                >
                  Process Orders Now →
                </Link>
              </div>
            </div>
          </div>
        )}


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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

            <Link
              to="/supplier/wholesale-inquiries"
              className="flex items-center gap-3 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiChatAlt2 className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">Wholesale Inquiries</p>
                <p className="text-sm text-orange-100">Bulk order requests</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Activity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Recent Orders */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Recent Orders</h2>
              <Link
                to="/supplier/orders"
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                View All →
              </Link>
            </div>

            {stats.recentOrders?.length > 0 ? (
              <div className="space-y-4">
                {stats.recentOrders.map((order) => (
                  <Link
                    key={order._id}
                    to={`/supplier/orders/${order._id}`}
                    className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className={`p-2 rounded-lg ${order.status === 'pending' ? 'bg-yellow-100' :
                      order.status === 'delivered' ? 'bg-green-100' :
                        'bg-blue-100'
                      }`}>
                      {order.status === 'pending' ? (
                        <HiClock className="w-5 h-5 text-yellow-600" />
                      ) : order.status === 'delivered' ? (
                        <HiCheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <HiTruck className="w-5 h-5 text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-gray-900 truncate">
                          {order.orderNumber}
                        </p>
                        <p className="text-sm font-bold text-gray-900">
                          ₹{order.totalAmount}
                        </p>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {order.customer?.name} • {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <HiClipboardList className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No orders received yet</p>
              </div>
            )}
          </div>

          {/* Recent Products */}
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

            {recentProducts.length > 0 ? (
              <div className="space-y-4">
                {recentProducts.map((product) => (
                  <div
                    key={product._id}
                    className="flex items-center gap-4 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <img
                      src={product.images?.[0]?.url || '/placeholder-product.png'}
                      alt={product.name}
                      className="w-12 h-12 object-cover rounded-lg"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-sm truncate">{product.name}</h3>
                      <p className="text-xs text-gray-600 truncate">
                        ₹{product.price} / {product.unit} • Stock: {product.stock}
                      </p>
                    </div>
                    <div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${product.approvalStatus === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : product.approvalStatus === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                          }`}
                      >
                        {product.approvalStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <HiCube className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No products added yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupplierDashboard;