// frontend/src/components/Navbar.jsx - FIXED: Clean mega menu like KisanShop
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HiShoppingCart, HiUser, HiMenu, HiX, HiSearch, HiLogout,
  HiUserCircle, HiShoppingBag, HiGlobeAlt, HiChevronDown,
  HiCube, HiClipboardList, HiOfficeBuilding, HiViewGrid, HiDocumentText
} from 'react-icons/hi';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useCart } from '../hooks/useCart';
import api from '../services/api';
import TranslatedText from './TranslatedText';

const Navbar = () => {
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMegaMenu, setActiveMegaMenu] = useState(null);

  // ✅ Dynamic category state
  const [categoryTree, setCategoryTree] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const { t, currentLanguage, changeLanguage, availableLanguages } = useLanguage();
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const { cartCount } = useCart();

  // Check user roles
  const isSupplier = user?.role === 'supplier';
  const isRetailer = user?.role === 'retailer';
  const isCustomer = user?.role === 'customer';

  // ✅ FETCH CATEGORIES ON MOUNT
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories/tree');
      if (response.data.success) {
        setCategoryTree(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ BUILD CLEAN MEGA MENU DATA (LIMIT ITEMS LIKE KISANSHOP)
  const megaMenuData = useMemo(() => {
    if (!categoryTree || categoryTree.length === 0) return {};

    const data = {};

    categoryTree.forEach(mainCategory => {
      const menuKey = mainCategory.categoryType;

      if (!menuKey || !mainCategory.children || mainCategory.children.length === 0) return;

      // ✅ LIMIT TO 3 COLUMNS MAX
      const limitedColumns = mainCategory.children.slice(0, 3);

      data[menuKey] = {
        title: mainCategory.name,
        columns: limitedColumns.map(subCategory => {
          // ✅ LIMIT ITEMS TO 8 PER COLUMN
          const items = (subCategory.children || []).slice(0, 8).map(typeCategory => ({
            name: typeCategory.name,
            path: `/products?category=${typeCategory.slug}`
          }));

          // ✅ ADD "VIEW ALL" AT BOTTOM
          items.push({
            name: 'View All',
            path: `/products?category=${subCategory.slug}`,
            bold: true
          });

          return {
            heading: subCategory.name.toUpperCase(),
            items
          };
        })
      };
    });

    return data;
  }, [categoryTree]);

  // ✅ DYNAMIC MAIN CATEGORIES FOR NAVBAR
  const mainCategories = useMemo(() => {
    if (!categoryTree) return [];

    return categoryTree
      .filter(cat => cat.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(cat => ({
        name: cat.name,
        categoryType: cat.categoryType,
        hasDropdown: cat.children && cat.children.length > 0,
        path: `/products?category=${cat.slug}`
      }));
  }, [categoryTree]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${searchQuery}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLanguageChange = (langCode) => {
    changeLanguage(langCode);
    setShowLanguageMenu(false);
  };

  const currentLang = availableLanguages.find(lang => lang.code === currentLanguage) || availableLanguages[0];

  // Close mega menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveMegaMenu(null);
    if (activeMegaMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [activeMegaMenu]);

  // Admin Navigation
  const adminNavItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: HiUserCircle },
    { name: 'User Approval', path: '/admin/user-approval', icon: HiUser },
    { name: 'Product Moderation', path: '/admin/product-moderation', icon: HiShoppingBag },
    { name: 'Manage Users', path: '/admin/users', icon: HiUserCircle },
    { name: 'Stock Monitor', path: '/admin/stock-monitor', icon: HiShoppingCart },
  ];

  // Supplier Navigation
  const supplierNavItems = [
    { name: 'Dashboard', path: '/supplier/dashboard', icon: HiUserCircle },
    { name: 'My Products', path: '/supplier/products', icon: HiCube },
    { name: 'Orders', path: '/supplier/orders', icon: HiClipboardList },
    { name: 'Profile', path: '/supplier/profile', icon: HiOfficeBuilding },
  ];

  // Retailer Navigation
  const retailerNavItems = [
    { name: 'Dashboard', path: '/retailer/dashboard', icon: HiViewGrid },
    { name: 'My Products', path: '/retailer/products', icon: HiCube },
    { name: 'Inventory', path: '/retailer/inventory', icon: HiShoppingCart },
    { name: 'Browse Suppliers', path: '/retailer/suppliers', icon: HiShoppingBag },
    { name: 'Orders', path: '/retailer/orders', icon: HiClipboardList },
    { name: 'Profile', path: '/retailer/profile', icon: HiOfficeBuilding },
  ];

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      {/* Main Navbar */}
      <div className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            {/* Logo */}
            <Link
              to={
                isAdmin ? "/admin/dashboard" :
                  isSupplier ? "/supplier/dashboard" :
                    isRetailer ? "/retailer/dashboard" :
                      "/"
              }
              className="flex items-center group"
            >
              <div className={`${isAdmin ? 'bg-red-600' :
                isSupplier ? 'bg-blue-600' :
                  isRetailer ? 'bg-purple-600' :
                    'bg-green-600'
                } p-2 rounded-lg transition-all`}>
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <span className="ml-2 text-2xl font-bold text-gray-800">AgriShop</span>
              {isAdmin && <span className="ml-2 text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded">Admin</span>}
              {isSupplier && <span className="ml-2 text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Supplier</span>}
              {isRetailer && <span className="ml-2 text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded">Retailer</span>}
            </Link>

            {/* Search Bar (Hide for Admin, Supplier, Retailer) */}
            {!isAdmin && !isSupplier && !isRetailer && (
              <div className="hidden md:flex flex-1 max-w-xl mx-8">
                <form onSubmit={handleSearch} className="w-full">
                  <div className="relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('common.searchFor')}
                      className="w-full px-4 py-2 pl-10 pr-20 border border-gray-300 rounded-lg focus:ring-1 focus:ring-green-500 focus:border-green-500 focus:outline-none transition-all text-sm"
                    />
                    <HiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
                    <button
                      type="submit"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 bg-green-600 hover:bg-green-700 text-white px-5 py-1.5 rounded-md transition-colors text-sm font-medium"
                    >
                      {t('common.search') || 'Search'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Right Actions */}
            <div className="flex items-center gap-3">
              {/* Language Selector */}
              <div className="relative">
                <button
                  onClick={() => setShowLanguageMenu(!showLanguageMenu)}
                  className="flex items-center gap-1.5 hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors"
                >
                  <HiGlobeAlt className="text-xl text-gray-700" />
                  <span className="hidden md:inline text-sm font-medium text-gray-700">
                    {currentLang.flag} {currentLang.name}
                  </span>
                  <HiChevronDown className={`text-gray-500 transition-transform ${showLanguageMenu ? 'rotate-180' : ''}`} />
                </button>

                {showLanguageMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                    <div className="px-3 py-2 border-b border-gray-100">
                      <p className="text-xs font-semibold text-gray-500 uppercase">Select Language</p>
                    </div>
                    {availableLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageChange(lang.code)}
                        className={`w-full flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors ${currentLanguage === lang.code ? 'bg-green-50' : ''
                          }`}
                      >
                        <span className="text-xl">{lang.flag}</span>
                        <span className={`text-sm ${currentLanguage === lang.code ? 'text-green-600 font-semibold' : 'text-gray-700'}`}>
                          {lang.name}
                        </span>
                        {currentLanguage === lang.code && <span className="ml-auto text-green-600">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Become Seller Button */}
              {(!isAuthenticated || isCustomer) && (
                <Link
                  to="/register"
                  className="hidden lg:flex items-center gap-1 text-gray-700 hover:text-green-600 font-medium text-sm transition-colors"
                >
                  <HiShoppingBag className="w-4 h-4" />
                  <span>{t('nav.becomeSeller')}</span>
                </Link>
              )}

              {/* Login/User Menu */}
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    <HiUser className="text-xl text-gray-700" />
                    <span className="hidden md:inline text-sm font-medium text-gray-800">
                      {user?.name || 'Account'}
                    </span>
                  </button>

                  {/* User Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      {/* Admin Menu */}
                      {isAdmin && (
                        <>
                          <div className="px-4 py-2 border-b border-gray-100">
                            <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                            <p className="text-xs text-red-600">Administrator</p>
                          </div>
                          {adminNavItems.map((item, index) => {
                            const IconComponent = item.icon;
                            return (
                              <Link
                                key={index}
                                to={item.path}
                                onClick={() => setShowUserMenu(false)}
                                className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                              >
                                <IconComponent className="w-4 h-4 text-gray-600" />
                                <span className="text-sm text-gray-700">{item.name}</span>
                              </Link>
                            );
                          })}
                          <hr className="my-1" />
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-2 hover:bg-red-50 transition-colors text-left"
                          >
                            <HiLogout className="w-4 h-4 text-red-600" />
                            <span className="text-sm text-red-600">{t('nav.logout')}</span>
                          </button>
                        </>
                      )}

                      {/* Supplier Menu */}
                      {isSupplier && (
                        <>
                          <div className="px-4 py-2 border-b border-gray-100">
                            <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                            <p className="text-xs text-blue-600">Supplier Account</p>
                          </div>
                          {supplierNavItems.map((item, index) => {
                            const IconComponent = item.icon;
                            return (
                              <Link
                                key={index}
                                to={item.path}
                                onClick={() => setShowUserMenu(false)}
                                className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                              >
                                <IconComponent className="w-4 h-4 text-gray-600" />
                                <span className="text-sm text-gray-700">{item.name}</span>
                              </Link>
                            );
                          })}
                          <hr className="my-1" />
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-2 hover:bg-red-50 transition-colors text-left"
                          >
                            <HiLogout className="w-4 h-4 text-red-600" />
                            <span className="text-sm text-red-600">{t('nav.logout')}</span>
                          </button>
                        </>
                      )}

                      {/* Retailer Menu */}
                      {isRetailer && (
                        <>
                          <div className="px-4 py-2 border-b border-gray-100">
                            <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                            <p className="text-xs text-purple-600">Retailer Account</p>
                          </div>
                          {retailerNavItems.map((item, index) => {
                            const IconComponent = item.icon;
                            return (
                              <Link
                                key={index}
                                to={item.path}
                                onClick={() => setShowUserMenu(false)}
                                className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                              >
                                <IconComponent className="w-4 h-4 text-gray-600" />
                                <span className="text-sm text-gray-700">{item.name}</span>
                              </Link>
                            );
                          })}
                          <hr className="my-1" />
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-2 hover:bg-red-50 transition-colors text-left"
                          >
                            <HiLogout className="w-4 h-4 text-red-600" />
                            <span className="text-sm text-red-600">{t('nav.logout')}</span>
                          </button>
                        </>
                      )}

                      {/* Customer Menu */}
                      {isCustomer && (
                        <>
                          <div className="px-4 py-2 border-b border-gray-100">
                            <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
                          </div>
                          <Link
                            to="/profile"
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                          >
                            <HiUserCircle className="w-4 h-4 text-gray-600" />
                            <span className="text-sm text-gray-700">{t('nav.profile')}</span>
                          </Link>
                          <Link
                            to="/orders"
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                          >
                            <HiShoppingCart className="w-4 h-4 text-gray-600" />
                            <span className="text-sm text-gray-700">My Orders</span>
                          </Link>
                          <Link
                            to="/wholesale-inquiries"
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 transition-colors"
                          >
                            <HiDocumentText className="w-4 h-4 text-gray-600" />
                            <span className="text-sm text-gray-700">Wholesale Inquiries</span>
                          </Link>
                          <hr className="my-1" />
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-2 hover:bg-red-50 transition-colors text-left"
                          >
                            <HiLogout className="w-4 h-4 text-red-600" />
                            <span className="text-sm text-red-600">{t('nav.logout')}</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-1 text-gray-700 hover:text-green-600 font-medium text-sm transition-colors"
                >
                  <HiUser className="text-xl" />
                  <span className="hidden md:inline">{t('nav.login')}</span>
                </Link>
              )}

              {/* Cart Icon - Show for Customers AND Retailers */}
              {!isAdmin && !isSupplier && (
                <Link
                  to={isRetailer ? "/retailer/cart" : "/cart"}
                  className="relative flex items-center gap-1 text-gray-700 hover:text-green-600 transition-colors"
                >
                  <HiShoppingCart className="text-2xl" />
                  <span className="hidden md:inline font-medium text-sm">{t('nav.cart')}</span>
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden text-gray-700 hover:text-green-600 transition-colors"
              >
                {isMenuOpen ? <HiX className="text-2xl" /> : <HiMenu className="text-2xl" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ CLEAN MEGA MENU CATEGORIES BAR (Only for customers/public) */}
      {!isAdmin && !isSupplier && !isRetailer && (
        <div className="bg-white border-b border-gray-100 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="hidden md:flex items-center justify-center gap-12 py-3">
              {loading ? (
                <div className="flex items-center gap-2 text-gray-400">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                  <span className="text-sm">Loading...</span>
                </div>
              ) : (
                mainCategories.map((category, index) => (
                  <div
                    key={index}
                    className="relative"
                    onMouseEnter={(e) => {
                      e.stopPropagation();
                      if (category.hasDropdown) {
                        setActiveMegaMenu(category.categoryType);
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {category.hasDropdown ? (
                      <button className="flex items-center gap-1 text-gray-700 hover:text-green-600 font-medium text-sm transition-colors whitespace-nowrap">
                        <TranslatedText text={category.name} />
                        <HiChevronDown className={`text-gray-500 transition-transform ${activeMegaMenu === category.categoryType ? 'rotate-180' : ''}`} />
                      </button>
                    ) : (
                      <Link
                        to={category.path}
                        className="text-gray-700 hover:text-green-600 font-medium text-sm transition-colors whitespace-nowrap"
                      >
                        <TranslatedText text={category.name} />
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* ✅ CLEAN MEGA MENU DROPDOWN - 3 COLUMNS MAX, LIMITED ITEMS */}
          {activeMegaMenu && megaMenuData[activeMegaMenu] && (
            <div
              className="absolute left-0 right-0 bg-white shadow-lg border-t border-gray-200 z-40"
              onMouseLeave={() => setActiveMegaMenu(null)}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div
                  className="grid gap-12"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(megaMenuData[activeMegaMenu].columns.length, 3)}, minmax(0, 1fr))`
                  }}
                >
                  {megaMenuData[activeMegaMenu].columns.map((column, colIndex) => (
                    <div key={colIndex}>
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">
                        <TranslatedText text={column.heading} />
                      </h3>
                      <ul className="space-y-2.5">
                        {column.items.map((item, itemIndex) => (
                          <li key={itemIndex}>
                            <Link
                              to={item.path}
                              onClick={() => setActiveMegaMenu(null)}
                              className={`text-sm transition-colors block ${item.bold
                                ? 'text-green-600 hover:text-green-700 font-semibold mt-3'
                                : 'text-gray-700 hover:text-green-600'
                                }`}
                            >
                              <TranslatedText text={item.name} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Admin Navigation Bar */}
      {isAdmin && (
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="hidden md:flex items-center gap-6 py-3">
              {adminNavItems.map((item, index) => {
                const IconComponent = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={index}
                    to={item.path}
                    className={`flex items-center gap-2 font-medium text-sm transition-colors border-b-2 py-1 ${isActive
                        ? 'text-red-600 border-red-600'
                        : 'text-gray-700 border-transparent hover:text-red-600'
                      }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Supplier Navigation Bar */}
      {isSupplier && (
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="hidden md:flex items-center gap-6 py-3">
              {supplierNavItems.map((item, index) => {
                const IconComponent = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={index}
                    to={item.path}
                    className={`flex items-center gap-2 font-medium text-sm transition-colors border-b-2 py-1 ${isActive
                        ? 'text-blue-600 border-blue-600'
                        : 'text-gray-700 border-transparent hover:text-blue-600'
                      }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Retailer Navigation Bar */}
      {isRetailer && (
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="hidden md:flex items-center gap-6 py-3">
              {retailerNavItems.map((item, index) => {
                const IconComponent = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={index}
                    to={item.path}
                    className={`flex items-center gap-2 font-medium text-sm transition-colors border-b-2 py-1 ${isActive
                        ? 'text-purple-600 border-purple-600'
                        : 'text-gray-700 border-transparent hover:text-purple-600'
                      }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200">
          <div className="px-4 py-4 space-y-3">
            {/* Mobile Language Selector */}
            <div className="pb-3 border-b border-gray-200">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Language</p>
              <div className="grid grid-cols-2 gap-2">
                {availableLanguages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => handleLanguageChange(lang.code)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${currentLanguage === lang.code
                      ? 'bg-green-50 border-2 border-green-600'
                      : 'bg-gray-50 border-2 border-gray-200'
                      }`}
                  >
                    <span className="text-lg">{lang.flag}</span>
                    <span className={`text-sm ${currentLanguage === lang.code ? 'text-green-600 font-semibold' : 'text-gray-700'}`}>
                      {lang.name}
                    </span>
                    {currentLanguage === lang.code && <span className="ml-auto text-green-600">✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Menu Content */}
            {isAdmin ? (
              <>
                <div className="pb-3 border-b border-gray-200">
                  <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                  <p className="text-xs text-red-600">Administrator</p>
                </div>
                {adminNavItems.map((item, index) => {
                  const IconComponent = item.icon;
                  return (
                    <Link
                      key={index}
                      to={item.path}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 py-2 text-gray-700 hover:text-red-600 hover:bg-red-50 px-3 rounded transition-colors"
                    >
                      <IconComponent className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="w-full bg-red-600 hover:bg-red-700 text-white text-center py-2.5 rounded-lg font-semibold transition-colors mt-4"
                >
                  Logout
                </button>
              </>
            ) : isSupplier ? (
              <>
                <div className="pb-3 border-b border-gray-200">
                  <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                  <p className="text-xs text-blue-600">Supplier Account</p>
                </div>
                {supplierNavItems.map((item, index) => {
                  const IconComponent = item.icon;
                  return (
                    <Link
                      key={index}
                      to={item.path}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 py-2 text-gray-700 hover:text-blue-600 hover:bg-blue-50 px-3 rounded transition-colors"
                    >
                      <IconComponent className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2.5 rounded-lg font-semibold transition-colors mt-4"
                >
                  Logout
                </button>
              </>
            ) : isRetailer ? (
              <>
                <div className="pb-3 border-b border-gray-200">
                  <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                  <p className="text-xs text-purple-600">Retailer Account</p>
                </div>
                {retailerNavItems.map((item, index) => {
                  const IconComponent = item.icon;
                  return (
                    <Link
                      key={index}
                      to={item.path}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 py-2 text-gray-700 hover:text-purple-600 hover:bg-purple-50 px-3 rounded transition-colors"
                    >
                      <IconComponent className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white text-center py-2.5 rounded-lg font-semibold transition-colors mt-4"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                {/* Mobile Search */}
                <form onSubmit={handleSearch}>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('common.searchFor')}
                      className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-1 focus:ring-green-500 focus:outline-none text-sm"
                    />
                    <HiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </form>

                {/* Mobile Categories */}
                <div className="space-y-1 pt-2">
                  {mainCategories.map((category, index) => (
                    <Link
                      key={index}
                      to={category.path}
                      onClick={() => setIsMenuOpen(false)}
                      className="block py-2 text-gray-700 hover:text-green-600 hover:bg-green-50 px-3 rounded transition-colors text-sm"
                    >
                      <TranslatedText text={category.name} />
                    </Link>
                  ))}
                </div>

                {isAuthenticated && isCustomer && (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setIsMenuOpen(false)}
                      className="block py-2 text-gray-700 hover:text-green-600 hover:bg-green-50 px-3 rounded transition-colors text-sm"
                    >
                      {t('nav.profile')}
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setIsMenuOpen(false)}
                      className="block py-2 text-gray-700 hover:text-green-600 hover:bg-green-50 px-3 rounded transition-colors text-sm"
                    >
                      My Orders
                    </Link>
                    <Link
                      to="/wholesale-inquiries"
                      onClick={() => setIsMenuOpen(false)}
                      className="block py-2 text-gray-700 hover:text-green-600 hover:bg-green-50 px-3 rounded transition-colors text-sm"
                    >
                      Wholesale Inquiries
                    </Link>
                  </>
                )}

                {!isAuthenticated && (
                  <Link
                    to="/login"
                    onClick={() => setIsMenuOpen(false)}
                    className="block w-full bg-green-600 hover:bg-green-700 text-white text-center py-2.5 rounded-lg font-semibold transition-colors mt-4"
                  >
                    {t('nav.login')}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;