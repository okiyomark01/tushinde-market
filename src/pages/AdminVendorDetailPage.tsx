import React, { useMemo } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { VendorStatus } from '../types';
import Spinner from '../components/Spinner';
import StarRating from '../components/StarRating';
import { ICONS } from '../constants';

const AdminVendorDetailPage: React.FC = () => {
    const { vendorId } = useParams<{ vendorId: string }>();
    const { isAdmin, isAuthenticated } = useAuth();
    const { getVendorById, getProductsByVendorId, getReviewsByProductId, loading, updateVendorStatus } = useData();

    const vendor = useMemo(() => vendorId ? getVendorById(vendorId) : undefined, [vendorId, getVendorById]);
    const vendorProducts = useMemo(() => vendorId ? getProductsByVendorId(vendorId) : [], [vendorId, getProductsByVendorId]);

    const productsWithReviews = useMemo(() => {
        return vendorProducts.map(product => {
            const reviews = getReviewsByProductId(product.id);
            const averageRating = reviews.length > 0
                ? reviews.reduce((acc, review) => acc + review.rating, 0) / reviews.length
                : 0;
            return { ...product, reviews, averageRating, reviewCount: reviews.length };
        });
    }, [vendorProducts, getReviewsByProductId]);

    if (!isAuthenticated || !isAdmin) {
        return <Navigate to="/" />;
    }

    if (loading) {
        return <div className="flex justify-center items-center h-96"><Spinner size="lg" /></div>;
    }

    if (!vendor) {
        return <div className="text-center py-10"><h2>Vendor not found</h2><Link to="/admin" className="text-primary hover:underline">Go back to Admin Dashboard</Link></div>;
    }

    const handleUpdateStatus = (status: VendorStatus) => {
        updateVendorStatus(vendor.id, status);
    };

    const getStatusChipClass = (status: VendorStatus) => {
        switch (status) {
            case VendorStatus.APPROVED: return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
            case VendorStatus.PENDING: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
            case VendorStatus.SUSPENDED: return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200';
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="mb-6">
                <Link to="/admin" className="text-primary hover:text-primary-hover font-medium flex items-center transition-colors group">
                    <span className="mr-2 transform group-hover:-translate-x-1 transition-transform duration-200">{ICONS.arrowLeft}</span>
                    Back to Admin Dashboard
                </Link>
            </div>
            {/* Vendor Details Card */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center">
                        <img src={vendor.logo} alt={`${vendor.businessName} logo`} className="w-20 h-20 object-cover rounded-full mr-6 mb-4 sm:mb-0 flex-shrink-0" />
                        <div>
                            <h1 className="text-3xl font-bold text-dark-gray dark:text-white">{vendor.businessName}</h1>
                            <p className="text-medium-gray dark:text-gray-400">{vendor.email}</p>
                            {vendor.mobileNumber && (
                                <p className="text-medium-gray dark:text-gray-400 mt-1">
                                    Phone: <a href={`tel:${vendor.mobileNumber}`} className="text-primary hover:underline">{vendor.mobileNumber}</a>
                                </p>
                            )}
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 max-w-lg">{vendor.description}</p>
                        </div>
                    </div>
                    <div className="flex-shrink-0 space-y-2 text-left sm:text-right w-full sm:w-auto">
                        <div className="flex items-center justify-start sm:justify-end gap-2">
                            <span className="font-semibold dark:text-gray-300">Status:</span>
                            <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full capitalize ${getStatusChipClass(vendor.status)}`}>
                                {vendor.status}
                            </span>
                        </div>
                        <div className="flex gap-2 justify-start sm:justify-end">
                            {vendor.status !== VendorStatus.APPROVED && (
                                <button onClick={() => handleUpdateStatus(VendorStatus.APPROVED)} className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-3 rounded text-sm transition-colors">
                                    Approve
                                </button>
                            )}
                            {vendor.status !== VendorStatus.SUSPENDED && (
                                <button onClick={() => handleUpdateStatus(VendorStatus.SUSPENDED)} className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-3 rounded text-sm transition-colors">
                                    Suspend
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Vendor Products & Reviews */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <h2 className="text-2xl font-bold text-dark-gray dark:text-white mb-4 border-b dark:border-gray-700 pb-2 p-6">Products & Reviews</h2>
                {productsWithReviews.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 responsive-table">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Avg. Rating</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Stock</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Price</th>
                            </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700 md:divide-y-0">
                            {productsWithReviews.map(product => (
                                <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                    <td data-label="Product" className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-10 w-10">
                                                <img className="h-10 w-10 rounded-md object-cover" src={product.images[0]} alt={product.title} />
                                            </div>
                                            <div className="ml-4">
                                                <Link to={`/product/${product.id}`} className="text-sm font-medium text-primary hover:underline">{product.title}</Link>
                                                <div className="text-sm text-gray-500 dark:text-gray-400">{product.category}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Avg. Rating" className="px-6 py-4 whitespace-nowrap">
                                        {product.reviewCount > 0 ? (
                                            <div className="flex items-center">
                                                <StarRating rating={product.averageRating} />
                                                <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">({product.reviewCount})</span>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-gray-500 dark:text-gray-400">No reviews</span>
                                        )}
                                    </td>
                                    <td data-label="Stock" className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{product.stock}</td>
                                    <td data-label="Price" className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">Ksh {product.price.toFixed(2)}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 px-6 pb-6">This vendor has not listed any products yet.</p>
                )}
            </div>
        </div>
    );
};

export default AdminVendorDetailPage;