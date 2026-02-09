// frontend/src/components/retailer/StockAlert.jsx
import { HiExclamation } from 'react-icons/hi';
import { Link } from 'react-router-dom';

const StockAlert = ({ products }) => {
  if (!products || products.length === 0) return null;

  return (
    <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-lg">
      <div className="flex items-start">
        <HiExclamation className="w-6 h-6 text-yellow-600 mt-0.5 flex-shrink-0" />
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-semibold text-yellow-800">
            {products.length} Product{products.length !== 1 ? 's' : ''} Low on Stock
          </h3>
          <div className="mt-2 space-y-2">
            {products.map((product) => (
              <div
                key={product.id}
                className="text-sm text-yellow-700 flex items-center justify-between bg-yellow-100 p-2 rounded"
              >
                <span className="font-medium">{product.name}</span>
                <span className="text-xs bg-yellow-200 px-2 py-1 rounded-full">
                  Only {product.stock} left (threshold: {product.threshold})
                </span>
              </div>
            ))}
          </div>
          <Link
            to="/retailer/inventory?status=low_stock"
            className="text-sm font-medium text-yellow-800 underline mt-3 inline-block"
          >
            Restock These Products →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default StockAlert;