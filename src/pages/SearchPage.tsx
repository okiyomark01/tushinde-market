
import React, { useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useData } from '../hooks/useData';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/Spinner';

const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { products, loading, getVendorById } = useData();
  const query = searchParams.get('q') || '';

  const searchedProducts = useMemo(() => {
    if (!query.trim()) {
      return [];
    }

    const lowerCaseQuery = query.toLowerCase().trim();
    const queryTokens = lowerCaseQuery.split(/\s+/).filter(Boolean);

    const scoredProducts = products.map(product => {
      let score = 0;
      const vendor = getVendorById(product.vendorId);

      const title = product.title.toLowerCase();
      const description = product.description.toLowerCase();
      const category = product.category.toLowerCase();
      const vendorName = vendor ? vendor.businessName.toLowerCase() : '';

      // Exact phrase match bonus (highest weight)
      if (title.includes(lowerCaseQuery)) score += 50;
      if (category.includes(lowerCaseQuery)) score += 20;
      if (vendorName.includes(lowerCaseQuery)) score += 20;
      if (description.includes(lowerCaseQuery)) score += 5;
      
      // Individual token matching
      queryTokens.forEach(token => {
        if (title.includes(token)) score += 10;
        if (category.includes(token)) score += 5;
        if (vendorName.includes(token)) score += 5;
        if (description.includes(token)) score += 1;
      });
      
      // Bonus if all tokens are found in the title
      const allTokensInTitle = queryTokens.every(token => title.includes(token));
      if (allTokensInTitle) {
          score += 30;
      }

      return { product, score };
    });

    // Filter out products with no score and sort by score
    return scoredProducts
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.product);

  }, [query, products, getVendorById]);

  if (loading) {
      return (
          <div className="flex justify-center items-center h-96">
              <Spinner size="lg" />
          </div>
      );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-dark-gray dark:text-white mb-2">
          Search Results for "{query}"
        </h1>
        <p className="text-medium-gray dark:text-gray-300">
          Found {searchedProducts.length} product(s).
        </p>
      </div>

      {searchedProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {searchedProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <p className="text-xl text-gray-500 dark:text-gray-400 mb-4">
            No products found matching your search.
          </p>
          <Link to="/" className="bg-primary text-white font-bold py-2 px-4 rounded hover:bg-primary-hover transition-colors">
            Back to Home
          </Link>
        </div>
      )}
    </div>
  );
};

export default SearchPage;
