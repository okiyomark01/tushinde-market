import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../hooks/useData';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import { useAuth } from '../hooks/useAuth';
import { ICONS } from '../constants';
import Spinner from '../components/Spinner';
import StarRating from '../components/StarRating';
import { useToaster } from '../hooks/useToaster';
import ContactVendorModal from '../components/ContactVendorModal';


const ProductDetailPage: React.FC = () => {
    const { productId } = useParams<{ productId: string }>();
    const { products, getVendorById, loading, getReviewsByProductId, addReview } = useData();
    const { addToCart } = useCart();
    const { currentUser, isAuthenticated } = useAuth();
    const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
    const { addToast } = useToaster();

    const [quantity, setQuantity] = useState(1);
    const [mainImage, setMainImage] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [selectedOptions, setSelectedOptions] = useState<{ [key: string]: string }>({});
    const [isContactModalOpen, setIsContactModalOpen] = useState(false);

    const [newRating, setNewRating] = useState(0);
    const [newComment, setNewComment] = useState('');

    const product = products.find(p => p.id === productId);

    useEffect(() => {
        if (product) {
            setMainImage(product.images[0] || `https://picsum.photos/seed/${product.id}/600/400`);
            if (product.options) {
                const initialSelections: { [key: string]: string } = {};
                product.options.forEach(opt => {
                    initialSelections[opt.name] = opt.values[0];
                });
                setSelectedOptions(initialSelections);
            }
        }
    }, [product]);

    const reviews = useMemo(() => {
        if (!product) return [];
        return getReviewsByProductId(product.id);
    }, [product, getReviewsByProductId]);

    const averageRating = useMemo(() => {
        if (reviews.length === 0) return 0;
        const total = reviews.reduce((acc, review) => acc + review.rating, 0);
        return total / reviews.length;
    }, [reviews]);

    const userHasReviewed = useMemo(() => {
        if (!currentUser) return false;
        return reviews.some(review => review.userId === currentUser.id);
    }, [reviews, currentUser]);

    const selectedVariant = useMemo(() => {
        if (!product || !product.variants) return null;
        return product.variants.find(variant =>
            Object.entries(selectedOptions).every(
                ([key, value]) => variant.options[key] === value
            )
        ) || null;
    }, [product, selectedOptions]);

    useEffect(() => {
        if (selectedVariant?.image) {
            setMainImage(selectedVariant.image);
        } else if (product) {
            setMainImage(product.images[0] || `https://picsum.photos/seed/${product.id}/600/400`);
        }
        setQuantity(1);
    }, [selectedVariant, product]);

    const calculateMembership = (startDate: Date): string => {
        const now = new Date();
        const diffInMs = now.getTime() - startDate.getTime();
        const diffInMonths = diffInMs / (1000 * 60 * 60 * 24 * 30.44); // Average days in month

        if (diffInMonths < 1) {
            const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
            return `${diffInDays} d`;
        }
        if (diffInMonths < 12) {
            return `${Math.floor(diffInMonths)} m`;
        }
        const diffInYears = Math.floor(diffInMonths / 12);
        const remainingMonths = Math.floor(diffInMonths % 12);
        if (remainingMonths > 0) {
            return `${diffInYears} y ${remainingMonths} m`;
        }
        return `${diffInYears} y`;
    };

    if (loading) {
        return <div className="flex justify-center items-center h-96"><Spinner size="lg" /></div>;
    }

    if (!product) {
        return <div className="text-center py-10"><h2>Product not found</h2><Link to="/" className="text-primary hover:underline">Go back to Home</Link></div>;
    }

    const vendor = getVendorById(product.vendorId);
    const isWishlisted = isInWishlist(product.id);
    const hasVariants = product.options && product.options.length > 0;

    const displayPrice = selectedVariant ? selectedVariant.price : product.price;
    const displayStock = selectedVariant ? selectedVariant.stock : product.stock;

    const handleToggleWishlist = () => {
        if (isWishlisted) {
            removeFromWishlist(product.id);
        } else {
            addToWishlist(product.id);
        }
    }

    const handleAddToCart = () => {
        if (quantity > 0) {
            if (hasVariants && !selectedVariant) {
                addToast("Please select all options.", 'warning');
                return;
            }
            setIsAdding(true);
            setTimeout(() => {
                addToCart(product, quantity, selectedVariant?.id);
                setIsAdding(false);
            }, 750);
        }
    };

    const handleOptionChange = (optionName: string, value: string) => {
        setSelectedOptions(prev => ({...prev, [optionName]: value}));
    };

    const handleQuantityChange = (amount: number) => {
        const newQuantity = quantity + amount;
        if (newQuantity > 0 && newQuantity <= displayStock) {
            setQuantity(newQuantity);
        }
    }

    const handleQuantityInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (value === '') {
            setQuantity(1);
            return;
        }
        const newQuantity = parseInt(value, 10);
        if (!isNaN(newQuantity)) {
            if (newQuantity <= 0) {
                setQuantity(1);
            } else if (newQuantity > displayStock) {
                setQuantity(displayStock);
                addToast(`Only ${displayStock} items are available.`, 'warning');
            } else {
                setQuantity(newQuantity);
            }
        }
    };

    const handleSubmitReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (newRating === 0) {
            addToast('Please select a rating.', 'warning');
            return;
        }
        if (!newComment.trim()) {
            addToast('Please enter a comment.', 'warning');
            return;
        }
        if (currentUser) {
            addReview({
                productId: product.id,
                userId: currentUser.id,
                userName: currentUser.name,
                rating: newRating,
                comment: newComment,
            });
            addToast('Thank you for your review!', 'success');
            setNewRating(0);
            setNewComment('');
        }
    }

    const handleStartChat = () => {
        if (!isAuthenticated) {
            addToast('Please log in to contact a vendor.', 'info');
            return;
        }
        setIsContactModalOpen(true);
    };

    const allOptionsSelected = hasVariants ? product.options?.every(opt => selectedOptions[opt.name]) : true;
    const productImages = product.images?.length > 0 ? product.images : [`https://picsum.photos/seed/${product.id}/600/400`];
    const currentImage = mainImage || productImages[0];

    return (
        <>
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg animate-fade-in">
                <div className="mb-6">
                    <Link to="/" className="text-primary hover:text-primary-hover font-medium flex items-center transition-colors group">
                        <span className="mr-2 transform group-hover:-translate-x-1 transition-transform duration-200">{ICONS.arrowLeft}</span>
                        Continue Shopping
                    </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    <div>
                        <img src={currentImage} alt={product.title} className="w-full h-auto max-h-96 object-contain rounded-lg mb-4 bg-gray-100 dark:bg-gray-700" />
                        <div className="flex space-x-2 overflow-x-auto pb-2">
                            {productImages.map((img, index) => (
                                <img
                                    key={index}
                                    src={img}
                                    alt={`${product.title} thumbnail ${index + 1}`}
                                    onClick={() => setMainImage(img)}
                                    className={`w-20 h-20 object-cover rounded-md cursor-pointer border-2 flex-shrink-0 ${mainImage === img ? 'border-primary' : 'border-transparent'}`}
                                />
                            ))}
                        </div>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{product.category}</p>
                        <div className="flex items-start justify-between mb-2">
                            <h1 className="text-4xl font-bold text-dark-gray dark:text-white flex-grow pr-4">{product.title}</h1>
                            {currentUser && (
                                <button
                                    onClick={handleToggleWishlist}
                                    className="text-red-500 p-2 rounded-full hover:bg-red-50 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
                                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                                    title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                                >
                                    {isWishlisted ? ICONS.heart : ICONS.heartOutline}
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2 mb-4 text-sm text-gray-600 dark:text-gray-400">
                            {reviews.length > 0 ? (
                                <>
                                    <StarRating rating={averageRating} />
                                    <span>{averageRating.toFixed(1)} out of 5</span>
                                    <span>({reviews.length} reviews)</span>
                                </>
                            ) : (
                                <span>No reviews yet.</span>
                            )}
                        </div>
                        <p className="text-3xl font-light text-dark-gray dark:text-white mb-4">Ksh {displayPrice.toFixed(2)}</p>
                        <p className="text-gray-700 dark:text-gray-300 mb-6 leading-relaxed">{product.description}</p>

                        {vendor && (
                            <div className="bg-light-gray dark:bg-gray-700 p-4 rounded-lg my-6 border dark:border-gray-600">
                                <div className="flex items-center mb-3">
                                    <img src={vendor.logo} alt={vendor.businessName} className="w-12 h-12 rounded-full mr-4 object-cover" />
                                    <div>
                                        <h3 className="font-bold text-lg text-dark-gray dark:text-white">{vendor.businessName}</h3>
                                        {vendor.isVerified && (
                                            <div className="flex items-center text-xs text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 rounded-full px-2 py-0.5 mt-1 w-fit">
                                                {React.cloneElement(ICONS.check, { className: 'h-3 w-3 mr-1' })}
                                                Verified ID
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1.5 mb-4 pl-1">
                                    <div className="flex items-center">
                                        {React.cloneElement(ICONS.mail, { className: 'h-4 w-4 mr-2 text-gray-500' })}
                                        Typically replies within minutes
                                    </div>
                                    <div className="flex items-center">
                                        {React.cloneElement(ICONS.user, { className: 'h-4 w-4 mr-2 text-gray-500' })}
                                        {calculateMembership(vendor.memberSince)} on Tushinde
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <a
                                        href={`tel:${vendor.mobileNumber}`}
                                        className={`w-full block text-center bg-primary text-white font-bold py-3 rounded-lg text-lg ${
                                            vendor.mobileNumber
                                                ? 'hover:bg-primary-hover transition-colors'
                                                : 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed opacity-70'
                                        }`}
                                        onClick={(e) => {
                                            if (!vendor.mobileNumber) e.preventDefault();
                                        }}
                                        aria-disabled={!vendor.mobileNumber}
                                    >
                                        {vendor.mobileNumber || 'Contact not available'}
                                    </a>
                                    <button
                                        onClick={handleStartChat}
                                        className="w-full border border-primary text-primary font-bold py-3 rounded-lg hover:bg-primary/10 transition-colors flex items-center justify-center gap-2">
                                        {React.cloneElement(ICONS.chat, { className: 'h-5 w-5' })}
                                        Start chat
                                    </button>
                                </div>
                            </div>
                        )}

                        {hasVariants && (
                            <div className="space-y-4 mb-6">
                                {product.options?.map(option => (
                                    <div key={option.name}>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-1">{option.name}</label>
                                        <select
                                            value={selectedOptions[option.name] || ''}
                                            onChange={(e) => handleOptionChange(option.name, e.target.value)}
                                            className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white dark:bg-gray-700 dark:border-gray-600 text-gray-900 dark:text-white"
                                        >
                                            {option.values.map(value => (
                                                <option key={value} value={value}>{value}</option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                        )}

                        <p className={`text-lg font-semibold mb-4 ${displayStock > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {displayStock > 10 ? 'In Stock' : displayStock > 0 ? `Low Stock (${displayStock} left)` : 'Out of Stock'}
                        </p>

                        <div className="flex items-center space-x-4 mb-6">
                            <div className="flex items-center border rounded-lg dark:border-gray-600">
                                <button onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1} className="px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-l-lg disabled:opacity-50 disabled:cursor-not-allowed">{ICONS.minus}</button>
                                <input
                                    type="number"
                                    value={quantity}
                                    onChange={handleQuantityInputChange}
                                    onBlur={(e) => { if (e.target.value === '') { setQuantity(1); } }}
                                    min="1"
                                    max={displayStock}
                                    className="w-12 text-center border-l border-r dark:border-gray-600 py-2 focus:outline-none focus:ring-2 focus:ring-primary bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                                <button onClick={() => handleQuantityChange(1)} disabled={quantity >= displayStock} className="px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-r-lg disabled:opacity-50 disabled:cursor-not-allowed">{ICONS.plus}</button>
                            </div>
                            <button
                                onClick={handleAddToCart}
                                disabled={displayStock === 0 || isAdding || !allOptionsSelected}
                                className="flex-grow bg-primary text-white font-bold py-3 px-6 rounded-lg hover:bg-primary-hover transition-colors disabled:bg-gray-400 dark:disabled:bg-gray-500 disabled:cursor-not-allowed flex justify-center items-center"
                            >
                                {isAdding ? (
                                    <>
                                        <Spinner size="sm" color="border-white"/>
                                        <span className="ml-2">Adding...</span>
                                    </>
                                ) : displayStock === 0 ? 'Out of Stock' : 'Add to Cart' }
                            </button>
                        </div>
                    </div>
                </div>

                <hr className="my-8 dark:border-gray-700"/>

                {/* Reviews Section */}
                <div className="space-y-8">
                    <h2 className="text-2xl font-bold text-dark-gray dark:text-white">Customer Reviews</h2>

                    {isAuthenticated ? (
                        userHasReviewed ? (
                            <div className="bg-light-gray dark:bg-gray-700 p-4 rounded-lg text-center text-gray-700 dark:text-gray-300">
                                <p>You've already reviewed this product. Thank you for your feedback!</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmitReview} className="bg-light-gray dark:bg-gray-700 p-6 rounded-lg space-y-4">
                                <h3 className="text-lg font-semibold dark:text-white">Write a review</h3>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Your Rating</label>
                                    <StarRating rating={newRating} setRating={setNewRating} size="h-7 w-7"/>
                                </div>
                                <div>
                                    <label htmlFor="comment" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Your Review</label>
                                    <textarea
                                        id="comment"
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        rows={4}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-600 dark:border-gray-500 text-gray-900 dark:text-white dark:placeholder-gray-400"
                                        placeholder="Share your thoughts on the product..."
                                    ></textarea>
                                </div>
                                <div className="text-right">
                                    <button type="submit" className="bg-secondary text-white font-bold py-2 px-4 rounded-lg hover:bg-secondary-hover transition-colors">
                                        Submit Review
                                    </button>
                                </div>
                            </form>
                        )
                    ) : (
                        <div className="bg-light-gray dark:bg-gray-700 p-4 rounded-lg text-center text-gray-700 dark:text-gray-300">
                            <p>Please <strong className="text-primary">log in</strong> to write a review.</p>
                        </div>
                    )}

                    <div className="space-y-6">
                        {reviews.length > 0 ? (
                            reviews.map(review => (
                                <div key={review.id} className="border-b dark:border-gray-700 pb-6 last:border-b-0">
                                    <div className="flex items-center mb-2">
                                        <StarRating rating={review.rating} />
                                        <p className="ml-2 font-bold text-dark-gray dark:text-white">{review.userName}</p>
                                        <p className="ml-auto text-sm text-gray-500 dark:text-gray-400">{review.createdAt.toLocaleDateString()}</p>
                                    </div>
                                    <p className="text-dark-gray dark:text-gray-300">{review.comment}</p>
                                </div>
                            ))
                        ) : (
                            !userHasReviewed && (
                                <p className="text-gray-500 dark:text-gray-400">Be the first to review this product!</p>
                            )
                        )}
                    </div>
                </div>
            </div>
            {vendor && (
                <ContactVendorModal
                    isOpen={isContactModalOpen}
                    onClose={() => setIsContactModalOpen(false)}
                    vendorName={vendor.businessName}
                    defaultSubject={`Question about: ${product.title}`}
                />
            )}
        </>
    );
};

export default ProductDetailPage;