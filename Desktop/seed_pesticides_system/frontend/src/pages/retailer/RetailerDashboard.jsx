// frontend/src/pages/retailer/RetailerDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HiCube, HiShoppingCart, HiCurrencyRupee, HiTrendingUp,
  HiExclamationCircle, HiClock, HiCheckCircle, HiTruck,
  HiClipboardList, HiShoppingBag, HiChartBar, HiRefresh
} from 'react-icons/hi';
import { useAuth } from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import api from '../../services/api';
import ExpiryAlert from '../../components/retailer/ExpiryAlert';
import StockAlert from '../../components/retailer/StockAlert';

const RetailerDashboard = () => {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();

    // Check for expiry alerts every hour
    const interval = setInterval(() => {
      checkExpiryAlerts();
    }, 3600000); // 1 hour

    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/retailer/dashboard/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      showError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const checkExpiryAlerts = async () => {
    try {
      await api.post('/retailer/check-expiry-alerts');
    } catch (error) {
      console.error('Error checking expiry alerts:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    await checkExpiryAlerts();
    showSuccess('Dashboard refreshed');
    setRefreshing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Inventory',
      value: stats?.inventory?.total || 0,
      icon: HiCube,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgLight: 'bg-blue-50',
      link: '/retailer/inventory',
    },
    {
      title: 'Pending Orders',
      value: stats?.orders?.pending || 0,
      icon: HiClock,
      color: 'bg-yellow-500',
      textColor: 'text-yellow-600',
      bgLight: 'bg-yellow-50',
      link: '/retailer/orders?status=pending',
    },
    {
      title: 'Total Orders',
      value: stats?.orders?.total || 0,
      icon: HiClipboardList,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      bgLight: 'bg-purple-50',
      link: '/retailer/orders',
    },
    {
      title: 'Total Revenue',
      value: `₹${stats?.revenue?.total?.toLocaleString() || 0}`,
      icon: HiCurrencyRupee,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgLight: 'bg-green-50',
      link: '/retailer/orders',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Retailer Dashboard</h1>
            <p className="text-gray-600 mt-1">Welcome back, {user?.name}!</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 bg-white hover:bg-gray-50 border border-gray-300 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            <HiRefresh className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Alert Banners */}
        <div className="mb-8 space-y-4">
          {/* Pending Orders Alert */}
          {stats.orders?.pending > 0 && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-sm animate-pulse">
              <div className="flex items-start">
                <HiClock className="w-6 h-6 text-red-600 mt-0.5" />
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-semibold text-red-800">
                    {stats.orders.pending} New Order{stats.orders.pending !== 1 ? 's' : ''} Pending!
                  </h3>
                  <p className="text-sm text-red-700 mt-1">
                    Customers have placed new orders that require your attention.
                  </p>
                  <Link
                    to="/retailer/orders?status=pending"
                    className="text-sm font-bold text-red-800 underline mt-2 inline-block hover:text-red-900"
                  >
                    Process Pending Orders →
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Expired Products Alert */}
          {stats.alerts?.expiredProducts?.length > 0 && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
              <div className="flex items-start">
                <HiExclamationCircle className="w-6 h-6 text-red-600 mt-0.5" />
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-semibold text-red-800">
                    {stats.alerts.expiredProducts.length} Product{stats.alerts.expiredProducts.length !== 1 ? 's' : ''} Expired
                  </h3>
                  <p className="text-sm text-red-700 mt-1">
                    These products have passed their expiry date and should be removed from inventory.
                  </p>
                  <Link
                    to="/retailer/inventory?status=expired"
                    className="text-sm font-medium text-red-800 underline mt-2 inline-block"
                  >
                    View Expired Products →
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Expiring Soon Alert */}
          {stats.alerts?.expiringProducts?.length > 0 && (
            <ExpiryAlert products={stats.alerts.expiringProducts} />
          )}

          {/* Low Stock Alert */}
          {stats.alerts?.lowStockProducts?.length > 0 && (
            <StockAlert products={stats.alerts.lowStockProducts} />
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <Link
                key={index}
                to={stat.link}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.bgLight} p-3 rounded-lg group-hover:scale-110 transition-transform`}>
                    <IconComponent className={`w-8 h-8 ${stat.textColor}`} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Revenue Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-sm p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Today's Revenue</h3>
              <HiCurrencyRupee className="w-8 h-8 opacity-80" />
            </div>
            <p className="text-3xl font-bold">
              ₹{stats?.revenue?.today?.toLocaleString() || 0}
            </p>
            <p className="text-sm text-green-100 mt-2">
              {stats?.orders?.today || 0} orders today
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-sm p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">This Week</h3>
              <HiChartBar className="w-8 h-8 opacity-80" />
            </div>
            <p className="text-3xl font-bold">
              ₹{stats?.revenue?.week?.toLocaleString() || 0}
            </p>
            <p className="text-sm text-blue-100 mt-2">
              {stats?.orders?.week || 0} orders this week
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-sm p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">This Month</h3>
              <HiTrendingUp className="w-8 h-8 opacity-80" />
            </div>
            <p className="text-3xl font-bold">
              ₹{stats?.revenue?.month?.toLocaleString() || 0}
            </p>
            <p className="text-sm text-purple-100 mt-2">
              {stats?.orders?.month || 0} orders this month
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/retailer/suppliers/products"
              className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiShoppingCart className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">Buy from Suppliers</p>
                <p className="text-sm text-blue-100">Browse wholesale catalog</p>
              </div>
            </Link>

            <Link
              to="/retailer/inventory"
              className="flex items-center gap-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiCube className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">Manage Inventory</p>
                <p className="text-sm text-green-100">View & update stock</p>
              </div>
            </Link>

            <Link
              to="/retailer/orders"
              className="flex items-center gap-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white p-4 rounded-lg transition-all group"
            >
              <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <HiClipboardList className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold">View Orders</p>
                <p className="text-sm text-purple-100">Process customer orders</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Selling Products */}
          {stats?.topProducts?.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Top Selling Products</h2>
                <HiTrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div className="space-y-4">
                {stats.topProducts.map((product, index) => (
                  <div
                    key={product._id}
                    className="flex items-center gap-4 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="bg-blue-100 text-blue-600 font-bold w-8 h-8 rounded-full flex items-center justify-center text-sm">
                      #{index + 1}
                    </div>
                    <img
                      src={product.images?.[0]?.url || '/placeholder-product.png'}
                      alt={product.name}
                      className="w-12 h-12 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-sm">{product.name}</h3>
                      <p className="text-xs text-gray-600">
                        ₹{product.pricing?.finalPrice} • Sold: {product.soldQuantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Customer Orders */}
          {stats?.recentOrders?.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Recent Customer Orders</h2>
                <Link
                  to="/retailer/orders"
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  View All →
                </Link>
              </div>
              <div className="space-y-4">
                {stats.recentOrders.map((order) => (
                  <Link
                    key={order._id}
                    to={`/retailer/orders/${order._id}`}
                    className="flex items-center gap-4 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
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
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-gray-900 text-sm">
                          {order.orderNumber}
                        </p>
                        <p className="text-sm font-semibold text-gray-900">
                          ₹{order.totalAmount}
                        </p>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {order.customer?.name} • {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Purchases from Suppliers */}
        {stats?.recentPurchases?.length > 0 && (
          <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Recent Purchases from Suppliers</h2>
              <Link
                to="/retailer/inventory"
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Browse Inventory →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {stats.recentPurchases.map((purchase) => (
                <Link
                  key={purchase._id}
                  to={`/retailer/orders/${purchase._id}`}
                  className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className={`p-2 rounded-lg ${purchase.status === 'pending' ? 'bg-yellow-100' :
                    purchase.status === 'delivered' ? 'bg-green-100' :
                      'bg-blue-100'
                    }`}>
                    {purchase.status === 'pending' ? (
                      <HiClock className="w-5 h-5 text-yellow-600" />
                    ) : purchase.status === 'delivered' ? (
                      <HiCheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <HiTruck className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">
                      {purchase.orderNumber}
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5 truncate">
                      {purchase.seller?.businessName || purchase.seller?.name}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${purchase.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        purchase.status === 'delivered' ? 'bg-green-100 text-green-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                        {purchase.status}
                      </span>
                      <span className="text-xs font-bold text-gray-900">₹{purchase.totalAmount}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RetailerDashboard;
