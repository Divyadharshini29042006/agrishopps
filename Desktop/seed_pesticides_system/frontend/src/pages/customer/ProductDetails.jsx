// frontend/src/pages/customer/ProductDetails.jsx - FIXED: Price updates with variant + No supplier message
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  HiShoppingCart, HiStar, HiTruck, HiShieldCheck, HiUsers,
  HiChevronLeft, HiChevronRight, HiX, HiInformationCircle,
  HiExclamationCircle, HiCheckCircle, HiLightningBolt
} from 'react-icons/hi';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import api from '../../services/api';
import ProductCard from '../../components/ProductCard';
import BulkOrderModal from '../../components/BulkOrderModal';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [adding, setAdding] = useState(false);

  // ✅ Quantity and Seller State
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [allSellers, setAllSellers] = useState([]); // Store ALL sellers
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);

  // ✅ BULK ORDER THRESHOLD
  const BULK_THRESHOLD = 100;

  useEffect(() => {
    fetchProductDetails();
  }, [id]);

  // ✅ Auto-select seller when quantity changes
  useEffect(() => {
    if (allSellers.length > 0) {
      if (selectedQuantity >= BULK_THRESHOLD) {
        // Bulk order - auto-select first supplier
        const firstSupplier = allSellers.find(o => o.role === 'supplier');
        if (firstSupplier) {
          setSelectedSeller(firstSupplier.seller._id);
        } else {
          setSelectedSeller(allSellers[0].seller._id);
        }
      } else {
        // Small order - auto-select first retailer
        const firstRetailer = allSellers.find(o => o.role === 'retailer');
        if (firstRetailer) {
          setSelectedSeller(firstRetailer.seller._id);
        } else {
          setSelectedSeller(allSellers[0].seller._id);
        }
      }
    }
  }, [selectedQuantity, allSellers]);

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/products/${id}`);
      const productData = response.data.data;
      setProduct(productData);

      // ✅ Set default variant
      if (productData.variants && productData.variants.length > 0) {
        const defaultVar = productData.variants.find(v => v.isDefault) || productData.variants[0];
        setSelectedVariant(defaultVar);
      }

      // ✅ Fetch seller options (suppliers + retailers with same product type)
      if (productData.category?.type?._id || productData.category?.variety?._id || productData.category?.main?._id) {
        await fetchSellerOptions(productData);
      } else {
        // No variety, only this seller
        const sellerOption = {
          seller: productData.seller,
          product: productData,
          role: productData.seller.role,
          pricing: productData.pricing,
          variants: productData.variants || [],
          stock: productData.stock
        };
        setAllSellers([sellerOption]);
        setSelectedSeller(productData.seller._id);
      }

      // Fetch similar products
      if (productData.category?.main) {
        const similarResponse = await api.get('/products', {
          params: {
            mainCategory: productData.category.main._id,
            limit: 6,
          },
        });
        setSimilarProducts(
          similarResponse.data.data?.filter(p => p._id !== id) || []
        );
      }
    } catch (error) {
      console.error('Error fetching product:', error);
      showError('Failed to load product details');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch all sellers offering similar products (by product type for broader matching)
  const fetchSellerOptions = async (productData) => {
    try {
      // Try to match by product type first (broader matching for bulk orders)
      const matchParam = productData.category?.type?._id
        ? { type: productData.category.type._id }
        : productData.category?.variety?._id
          ? { variety: productData.category.variety._id }
          : { mainCategory: productData.category?.main?._id };

      console.log('🔍 Fetching seller options with params:', matchParam);
      console.log('📦 Product category structure:', productData.category);

      const response = await api.get('/products', {
        params: {
          ...matchParam,
          approvalStatus: 'approved',
          isActive: true,
        }
      });

      const products = response.data.data || [];
      console.log(`✅ Found ${products.length} products from API`);

      const options = products.map(p => ({
        seller: p.seller,
        product: p,
        role: p.seller.role,
        pricing: p.pricing,
        variants: p.variants || [],
        stock: p.stock,
      }));

      // Remove duplicates by seller ID
      const uniqueOptions = options.filter((option, index, self) =>
        index === self.findIndex(o => o.seller._id === option.seller._id)
      );

      console.log(`👥 Found ${uniqueOptions.length} unique sellers`);
      console.log('Seller roles:', uniqueOptions.map(o => `${o.seller.businessDetails?.businessName || o.seller.name} (${o.role})`));

      // Sort: Suppliers with stock first, then by role
      uniqueOptions.sort((a, b) => {
        // Prioritize suppliers with stock
        if (a.role === 'supplier' && a.stock > 0 && (b.role !== 'supplier' || b.stock === 0)) return -1;
        if (b.role === 'supplier' && b.stock > 0 && (a.role !== 'supplier' || a.stock === 0)) return 1;
        // Then sort by role
        if (a.role === 'supplier' && b.role !== 'supplier') return -1;
        if (a.role !== 'supplier' && b.role === 'supplier') return 1;
        return 0;
      });

      setAllSellers(uniqueOptions);

      // Auto-select first retailer initially (for small orders)
      const firstRetailer = uniqueOptions.find(o => o.role === 'retailer');
      if (firstRetailer) {
        setSelectedSeller(firstRetailer.seller._id);
      } else if (uniqueOptions.length > 0) {
        setSelectedSeller(uniqueOptions[0].seller._id);
      }
    } catch (error) {
      console.error('❌ Error fetching seller options:', error);
      const fallback = {
        seller: productData.seller,
        product: productData,
        role: productData.seller.role,
        pricing: productData.pricing,
        variants: productData.variants || [],
        stock: productData.stock
      };
      setAllSellers([fallback]);
      setSelectedSeller(productData.seller._id);
    }
  };

  // ✅ Get currently selected seller's product
  const getSelectedSellerProduct = () => {
    return allSellers.find(o => o.seller._id === selectedSeller);
  };

  // ✅ NEW: Get current price based on selected variant
  const getCurrentPrice = () => {
    if (selectedVariant) {
      return {
        basePrice: selectedVariant.basePrice,
        finalPrice: selectedVariant.finalPrice,
        discount: selectedVariant.discountPercentage || 0
      };
    }

    return {
      basePrice: product.pricing.basePrice,
      finalPrice: product.pricing.finalPrice,
      discount: product.pricing.discount || 0
    };
  };

  // ✅ Calculate bulk savings
  const calculateBulkSavings = () => {
    if (allSellers.length < 2 || selectedQuantity < BULK_THRESHOLD) return null;

    const supplier = allSellers.find(o => o.role === 'supplier');
    const retailer = allSellers.find(o => o.role === 'retailer');

    if (!supplier || !retailer) return null;

    const supplierPrice = supplier.pricing.finalPrice * selectedQuantity;
    const retailerPrice = retailer.pricing.finalPrice * selectedQuantity;
    const savings = retailerPrice - supplierPrice;

    return {
      supplier,
      retailer,
      supplierPrice,
      retailerPrice,
      savings: savings > 0 ? savings : 0,
    };
  };

  // ✅ Check if suppliers are available
  const hasSuppliersAvailable = () => {
    return allSellers.some(o => o.role === 'supplier');
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const selectedProduct = getSelectedSellerProduct();
    if (!selectedProduct) {
      showError('Please select a seller');
      return;
    }

    if (selectedProduct.stock < selectedQuantity) {
      showError('Not enough stock available');
      return;
    }

    setAdding(true);
    const result = await addToCart(selectedProduct.product._id, selectedQuantity);
    setAdding(false);

    if (result.success) {
      showSuccess(`Added ${selectedQuantity} item(s) to cart!`);
    }
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    await handleAddToCart();
    navigate(user?.role === 'retailer' ? '/retailer/cart' : '/cart');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Product Not Found</h2>
          <Link to="/products" className="text-green-600 hover:text-green-700 font-medium">
            ← Back to Products
          </Link>
        </div>
      </div>
    );
  }

  // ✅ Get current pricing (variant or base)
  const currentPricing = getCurrentPrice();
  const discountPercentage = currentPricing.discount
    ? Math.round(currentPricing.discount)
    : 0;

  const selectedSellerProduct = getSelectedSellerProduct();
  const bulkSavings = calculateBulkSavings();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link to="/" className="hover:text-green-600">Home</Link>
          <span>›</span>
          <Link to="/products" className="hover:text-green-600">
            {product.category?.main?.name}
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium line-clamp-1">
            {product.name}
          </span>
        </nav>

        {/* Product Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Left: Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square bg-white rounded-xl border-2 border-gray-200 overflow-hidden">
              {discountPercentage > 0 && (
                <div className="absolute top-4 left-4 z-10">
                  <span className="bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded">
                    {discountPercentage}% OFF
                  </span>
                </div>
              )}
              <img
                src={product.images?.[selectedImage]?.url || '/placeholder-product.png'}
                alt={product.name}
                className="w-full h-full object-contain p-8"
              />

              {product.images?.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImage(prev =>
                      prev === 0 ? product.images.length - 1 : prev - 1
                    )}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg"
                  >
                    <HiChevronLeft className="w-6 h-6 text-gray-800" />
                  </button>
                  <button
                    onClick={() => setSelectedImage(prev =>
                      prev === product.images.length - 1 ? 0 : prev + 1
                    )}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg"
                  >
                    <HiChevronRight className="w-6 h-6 text-gray-800" />
                  </button>
                </>
              )}
            </div>

            {product.images?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg border-2 overflow-hidden ${selectedImage === index
                      ? 'border-green-600'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <img
                      src={img.url}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Info */}
          <div className="space-y-6">
            {/* Title & Brand */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {product.name}
              </h1>
              <p className="text-gray-600">
                Brand: <span className="font-semibold">{product.seller?.businessDetails?.businessName || 'Generic'}</span>
              </p>
            </div>

            {/* Rating */}
            {product.rating?.average > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <HiStar
                      key={i}
                      className={`w-5 h-5 ${i < Math.round(product.rating.average)
                        ? 'text-yellow-400 fill-current'
                        : 'text-gray-300'
                        }`}
                    />
                  ))}
                </div>
                <span className="font-bold text-gray-900">
                  {product.rating.average.toFixed(1)}
                </span>
                <span className="text-gray-600">
                  ({product.rating.count} reviews)
                </span>
              </div>
            )}

            {/* ✅ Price Display - UPDATES WITH VARIANT SELECTION */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-6">
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-4xl font-bold text-green-700">
                  ₹{currentPricing.finalPrice.toFixed(0)}
                </span>
                {currentPricing.basePrice > currentPricing.finalPrice && (
                  <span className="text-xl text-gray-500 line-through">
                    ₹{currentPricing.basePrice.toFixed(0)}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 mb-1">Inclusive of all taxes</p>
              {currentPricing.basePrice > currentPricing.finalPrice && (
                <p className="text-sm text-green-700 font-semibold flex items-center gap-1">
                  <HiLightningBolt className="w-4 h-4" />
                  You save ₹{(currentPricing.basePrice - currentPricing.finalPrice).toFixed(0)}!
                </p>
              )}
            </div>

            {/* ✅ VARIANTS - 2x2 GRID */}
            {product.variants && product.variants.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-900 mb-3">Available Sizes</h3>
                <div className="grid grid-cols-2 gap-3">
                  {product.variants.map((variant, index) => {
                    const variantDiscount = variant.basePrice > variant.finalPrice
                      ? Math.round(((variant.basePrice - variant.finalPrice) / variant.basePrice) * 100)
                      : 0;

                    return (
                      <button
                        key={variant._id || index}
                        onClick={() => setSelectedVariant(variant)}
                        className={`relative p-4 rounded-xl border-2 text-left transition-all ${selectedVariant?._id === variant._id
                          ? 'bg-green-600 border-green-600 text-white shadow-lg scale-105'
                          : 'bg-white border-gray-200 hover:border-green-400 hover:shadow-md'
                          }`}
                      >
                        {variantDiscount > 0 && (
                          <span className={`absolute -top-2 -right-2 text-xs font-bold px-2 py-0.5 rounded ${selectedVariant?._id === variant._id
                            ? 'bg-yellow-400 text-gray-900'
                            : 'bg-orange-500 text-white'
                            }`}>
                            {variantDiscount}% OFF
                          </span>
                        )}
                        <p className={`font-bold text-base mb-1 ${selectedVariant?._id === variant._id ? 'text-white' : 'text-gray-900'
                          }`}>
                          {variant.size}
                        </p>
                        <p className={`text-lg font-bold ${selectedVariant?._id === variant._id ? 'text-white' : 'text-green-700'
                          }`}>
                          ₹{variant.finalPrice}
                        </p>
                        {variant.basePrice > variant.finalPrice && (
                          <p className={`text-sm line-through ${selectedVariant?._id === variant._id ? 'text-green-100' : 'text-gray-400'
                            }`}>
                            ₹{variant.basePrice}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ✅ QUANTITY INPUT WITH CALCULATION */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantity
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max={selectedSellerProduct?.stock || 999}
                  value={selectedQuantity}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '') {
                      setSelectedQuantity('');
                      return;
                    }
                    const num = Number(value);
                    if (!isNaN(num) && num >= 1) {
                      setSelectedQuantity(num);
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value === '' || Number(e.target.value) < 1) {
                      setSelectedQuantity(1);
                    }
                  }}
                  className="w-full px-4 py-3 border-2 border-green-500 rounded-lg text-lg font-semibold focus:border-green-600 focus:ring-2 focus:ring-green-200 transition-all"
                  placeholder="Enter quantity"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity(prev => Math.min((prev || 1) + 1, selectedSellerProduct?.stock || 999))}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity(prev => Math.max((prev || 1) - 1, 1))}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* ✅ PRICE CALCULATION - USES SELECTED VARIANT PRICE */}
              {selectedSellerProduct && selectedQuantity > 0 && (
                <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      {selectedQuantity} × ₹{currentPricing.finalPrice.toFixed(0)}
                    </span>
                    <span className="text-xl font-bold text-green-700">
                      = ₹{(currentPricing.finalPrice * selectedQuantity).toFixed(0)}
                    </span>
                  </div>
                  {currentPricing.basePrice > currentPricing.finalPrice && (
                    <>
                      <div className="flex items-center justify-between mt-1 pt-1 border-t border-green-200">
                        <span className="text-xs text-gray-500">Original price:</span>
                        <span className="text-sm text-gray-500 line-through">
                          ₹{(currentPricing.basePrice * selectedQuantity).toFixed(0)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs font-semibold text-green-700 flex items-center gap-1">
                          <HiLightningBolt className="w-3 h-3" />
                          Total savings:
                        </span>
                        <span className="text-sm font-bold text-green-700">
                          ₹{((currentPricing.basePrice - currentPricing.finalPrice) * selectedQuantity).toFixed(0)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {selectedSellerProduct && selectedQuantity > selectedSellerProduct.stock && (
                <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                  <HiExclamationCircle className="w-4 h-4" />
                  Only {selectedSellerProduct.stock} units available
                </p>
              )}
            </div>

            {/* ✅ BULK ORDER SECTION - ONLY SHOW WHEN BULK THRESHOLD REACHED */}
            {selectedQuantity >= BULK_THRESHOLD && (
              <div>
                {hasSuppliersAvailable() ? (
                  <div className="border-2 rounded-xl p-4 bg-blue-50 border-blue-300">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-gray-900 flex items-center gap-2">
                        <span className="text-2xl">📦</span>
                        Bulk Order Detected!
                      </h3>
                    </div>

                    {/* ✅ BULK SAVINGS WARNING */}
                    {bulkSavings && bulkSavings.savings > 0 && (
                      <div className="mb-4 bg-yellow-50 border border-yellow-300 rounded-lg p-3">
                        <p className="text-sm text-yellow-900 font-semibold flex items-center gap-2">
                          <HiLightningBolt className="w-5 h-5" />
                          Save ₹{bulkSavings.savings.toFixed(0)} by buying from supplier instead of retailer!
                        </p>
                      </div>
                    )}

                    <p className="text-sm text-blue-900 mb-4">
                      For orders of {BULK_THRESHOLD}+ units, you can buy directly from suppliers at wholesale prices.
                    </p>

                    <div className="space-y-3">
                      {/* Show ONLY suppliers for bulk orders */}
                      {allSellers.filter(o => o.role === 'supplier').map((option) => {
                        const totalPrice = option.pricing.finalPrice * selectedQuantity;

                        return (
                          <button
                            key={option.seller._id}
                            onClick={() => setSelectedSeller(option.seller._id)}
                            className={`w-full text-left p-4 rounded-lg border-2 transition-all ${selectedSeller === option.seller._id
                              ? 'border-green-600 bg-green-50 shadow-md'
                              : 'border-gray-200 bg-white hover:border-green-300'
                              }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-600 text-white">
                                    🏭 SUPPLIER
                                  </span>
                                  <span className="font-semibold text-gray-900">
                                    {option.seller.businessDetails?.businessName || option.seller.name}
                                  </span>
                                </div>
                                <div className="flex items-baseline gap-2 mb-1">
                                  <span className="text-2xl font-bold text-gray-900">
                                    ₹{option.pricing.finalPrice.toFixed(0)}
                                  </span>
                                  <span className="text-sm text-gray-500">per unit</span>
                                </div>
                                <p className="text-sm text-gray-600">
                                  Total: <span className="font-bold text-green-700">₹{totalPrice.toFixed(0)}</span>
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Stock: {option.stock} units available
                                </p>
                              </div>
                              {selectedSeller === option.seller._id && (
                                <HiCheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => setShowBulkModal(true)}
                        className="flex-1 text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg transition-all"
                      >
                        Request Quote from Supplier
                      </button>
                      <button
                        onClick={() => {
                          // Switch back to retailer
                          const firstRetailer = allSellers.find(o => o.role === 'retailer');
                          if (firstRetailer) {
                            setSelectedSeller(firstRetailer.seller._id);
                          }
                        }}
                        className="text-sm text-blue-700 hover:text-blue-800 font-semibold px-4 py-2.5 rounded-lg border border-blue-300 hover:bg-white transition-all"
                      >
                        Buy from Retailer
                      </button>
                    </div>
                  </div>
                ) : (
                  // ✅ NO SUPPLIERS AVAILABLE MESSAGE
                  <div className="border-2 rounded-xl p-4 bg-orange-50 border-orange-300">
                    <div className="flex items-start gap-3">
                      <HiExclamationCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-orange-900 mb-2">
                          No Suppliers Available for Bulk Orders
                        </h3>
                        <p className="text-sm text-orange-800 mb-3">
                          Currently, no suppliers are offering this type of product for wholesale. This product is only available from retailers.
                        </p>
                        <p className="text-sm text-orange-700 font-semibold">
                          💡 You can still purchase from retailers in any quantity, or check back later for supplier availability.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ✅ INFO: Bulk pricing available */}
            {selectedQuantity < BULK_THRESHOLD && hasSuppliersAvailable() && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-900 flex items-center gap-2">
                  <HiInformationCircle className="w-5 h-5 flex-shrink-0" />
                  <span>
                    💡 Order {BULK_THRESHOLD}+ units to unlock wholesale pricing from suppliers
                  </span>
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleAddToCart}
                disabled={adding || !selectedSellerProduct || selectedSellerProduct.stock === 0 || selectedQuantity > selectedSellerProduct.stock}
                className="flex-1 flex items-center justify-center gap-2 bg-white hover:bg-gray-50 border-2 border-green-600 text-green-600 font-bold py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                <HiShoppingCart className="w-6 h-6" />
                {adding ? 'Adding...' : selectedSellerProduct?.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={!selectedSellerProduct || selectedSellerProduct.stock === 0 || selectedQuantity > selectedSellerProduct.stock}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-gray-900 font-bold py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                ⚡ Buy Now
              </button>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-200">
              <div className="flex items-center gap-2">
                <HiTruck className="w-6 h-6 text-green-600" />
                <div>
                  <p className="text-xs text-gray-500">Fast & Reliable</p>
                  <p className="text-sm font-semibold text-gray-900">Delivery</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <HiShieldCheck className="w-6 h-6 text-green-600" />
                <div>
                  <p className="text-xs text-gray-500">Safe Payment</p>
                  <p className="text-sm font-semibold text-gray-900">COD / UPI</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <HiUsers className="w-6 h-6 text-green-600" />
                <div>
                  <p className="text-xs text-gray-500">10 Lakh+</p>
                  <p className="text-sm font-semibold text-gray-900">Farmers</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Product Description */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Product Description</h2>
          <div className="prose max-w-none">
            <p className="text-gray-700 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>
        </div>

        {/* Similar Products */}
        {similarProducts.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Similar Products</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {similarProducts.map((similarProduct) => (
                <ProductCard key={similarProduct._id} product={similarProduct} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bulk Order Modal */}
      {showBulkModal && selectedSellerProduct && (
        <BulkOrderModal
          product={selectedSellerProduct.product}
          selectedVariant={selectedVariant}
          quantity={selectedQuantity}
          onClose={() => setShowBulkModal(false)}
        />
      )}
    </div>
  );
};

export default ProductDetails;