
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWishlist } from '../hooks/useWishlist';
import { useData } from '../hooks/useData';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/Spinner';

const WishlistPage: React.FC = () => {
    const { currentUser } = useAuth();
    const { wishlist } = useWishlist();
    const { products, loading } = useData();

    if (!currentUser) {
        return (
            <div className="text-center py-16 bg-white rounded-lg shadow-md animate-fade-in">
                <p className="text-xl text-gray-500 mb-4">
                    Please log in to view your wishlist.
                </p>
                <p className="text-medium-gray">
                    You can save your favorite items and view them here later.
                </p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Spinner size="lg" />
            </div>
        );
    }

    const wishlistProducts = products.filter(product => wishlist.includes(product.id));

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-dark-gray mb-2">
                            My Wishlist
                        </h1>
                        <p className="text-medium-gray">
                            Your collection of saved items. Click the heart on any product to add it here.
                        </p>
                    </div>
                    {wishlistProducts.length > 0 && (
                        <Link to="/" className="bg-white hover:bg-gray-100 text-dark-gray font-bold py-2 px-4 rounded border border-gray-300 transition-colors whitespace-nowrap self-start sm:self-center">
                            Continue Shopping
                        </Link>
                    )}
                </div>
            </div>

            {wishlistProducts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                    {wishlistProducts.map(product => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-white rounded-lg shadow-md">
                    <p className="text-xl text-gray-500 mb-4">
                        Your wishlist is empty.
                    </p>
                    <p className="text-medium-gray mb-6">
                        Click the heart icon on any product to save it for later.
                    </p>
                    <Link to="/" className="bg-primary text-white font-bold py-2 px-4 rounded hover:bg-primary-hover transition-colors">
                        Discover Products
                    </Link>
                </div>
            )}
        </div>
    );
};

export default WishlistPage;
