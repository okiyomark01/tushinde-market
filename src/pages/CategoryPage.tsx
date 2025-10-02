
import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../hooks/useData';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/Spinner';

const CategoryPage: React.FC = () => {
    const { categoryName } = useParams<{ categoryName: string }>();
    const { products, loading } = useData();

    const decodedCategoryName = categoryName ? decodeURIComponent(categoryName) : '';

    const filteredProducts = products.filter(
        product => product.category.toLowerCase() === decodedCategoryName.toLowerCase()
    );

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Spinner size="lg" />
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h1 className="text-3xl font-bold text-dark-gray mb-2">
                    Category: {decodedCategoryName}
                </h1>
                <p className="text-medium-gray">
                    Browsing all products in the {decodedCategoryName} category.
                </p>
            </div>

            {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredProducts.map(product => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-white rounded-lg shadow-md">
                    <p className="text-xl text-gray-500 mb-4">
                        No products found in this category yet.
                    </p>
                    <Link to="/" className="bg-primary text-white font-bold py-2 px-4 rounded hover:bg-primary-hover transition-colors">
                        Back to Home
                    </Link>
                </div>
            )}
        </div>
    );
};

export default CategoryPage;
