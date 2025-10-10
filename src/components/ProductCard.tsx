
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type {Product} from '../types';
import { useCart } from '../hooks/useCart';
import { useData } from '../hooks/useData';
import Spinner from './Spinner';
import { useWishlist } from '../hooks/useWishlist';
import { useAuth } from '../hooks/useAuth';
import { ICONS } from '../constants';

interface ProductCardProps {
    product: Product;
    badgeText?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, badgeText }) => {
    const { addToCart, cartItems, updateQuantity } = useCart();
    const { getVendorById } = useData();
    const { currentUser } = useAuth();
    const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
    const [isAdding, setIsAdding] = useState(false);

    const vendor = getVendorById(product.vendorId);
    const isWishlisted = isInWishlist(product.id);

    const hasVariants = product.variants && product.variants.length > 0;

    // Find all cart items for this product ID
    const cartItemsForProduct = cartItems.filter(item => item.product.id === product.id);
    // Determine if exactly one unique item (simple or single variant) is in the cart
    const singleItemInCart = cartItemsForProduct.length === 1 ? cartItemsForProduct[0] : undefined;

    const handleToggleWishlist = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isWishlisted) {
            removeFromWishlist(product.id);
        } else {
            addToWishlist(product.id);
        }
    };

    const handleAddToCart = () => {
        setIsAdding(true);
        setTimeout(() => {
            if (hasVariants) {
                // For products with variants, add the first available variant by default
                const defaultVariant = product.variants?.[0];
                if (defaultVariant && defaultVariant.stock > 0) {
                    addToCart(product, 1, defaultVariant.id);
                }
            } else {
                // For simple products
                addToCart(product, 1);
            }
            setIsAdding(false);
        }, 750);
    };

    const getCartItemId = (productId: string, variantId?: string) => {
        return variantId ? `${productId}-${variantId}` : productId;
    };

    // Determine stock for the item in cart, if it exists, for disabling the '+' button
    let availableStock = product.stock;
    if (singleItemInCart) {
        const variant = singleItemInCart.product.variants?.find(v => v.id === singleItemInCart.variantId);
        availableStock = variant ? variant.stock : singleItemInCart.product.stock;
    }

    // Determine if the product/default variant is out of stock for the Add to Cart button
    const isOutOfStock = hasVariants
        ? !product.variants || product.variants.length === 0 || product.variants[0].stock <= 0
        : product.stock <= 0;

    const displayBadgeText = badgeText || (product.isFeatured ? 'Featured' : undefined);

    const badgeStyles: { [key: string]: string } = {
        'Featured': 'bg-secondary',
        'Top Selling': 'bg-red-500',
        'New Arrival': 'bg-blue-500',
    };

    const badgeClass = displayBadgeText ? badgeStyles[displayBadgeText] || 'bg-secondary' : '';


    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden transform hover:-translate-y-1 transition-all duration-300 flex flex-col animate-slide-in-up">
            <div className="relative">
                <Link to={`/product/${product.id}`} className="block">
                    <img className="aspect-square w-full object-cover bg-gray-200 dark:bg-gray-700" src={product.images?.[0] || `https://picsum.photos/seed/${product.id}/600/400`} alt={product.title} />
                </Link>
                {displayBadgeText && (
                    <div className={`absolute top-2 left-2 ${badgeClass} text-white text-xs font-semibold px-2 py-1 rounded-md`}>
                        {displayBadgeText}
                    </div>
                )}
                {currentUser && (
                    <button
                        onClick={handleToggleWishlist}
                        className="absolute top-2 right-2 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm rounded-full p-2 text-red-500 hover:bg-white dark:hover:bg-gray-900 hover:scale-110 transition-all duration-200"
                        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                        title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    >
                        {isWishlisted ? ICONS.heart : ICONS.heartOutline}
                    </button>
                )}
            </div>
            <div className="p-2 flex flex-col flex-grow">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{product.category}</p>
                <h3 className="text-sm font-semibold text-dark-gray dark:text-white mb-1 h-10 overflow-hidden">
                    <Link to={`/product/${product.id}`} className="hover:text-primary transition-colors">
                        {product.title}
                    </Link>
                </h3>
                <p className="text-xs text-medium-gray dark:text-gray-400 mb-1.5">Sold by: <span className="font-medium text-primary-hover">{vendor?.businessName}</span></p>
                <div className="mt-auto pt-1.5">
                    <div className="flex items-center justify-between mb-1.5">
                        <p className="text-sm sm:text-base font-bold text-dark-gray dark:text-white">
                            {hasVariants ? `From Ksh ${product.price.toFixed(2)}` : `Ksh ${product.price.toFixed(2)}`}
                        </p>
                        <p className={`text-xs font-medium ${product.stock > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                        </p>
                    </div>
                    <div className="h-8">
                        {singleItemInCart ? (
                            <div className="flex items-center justify-between border dark:border-gray-600 rounded-md h-full">
                                <button
                                    onClick={() => updateQuantity(getCartItemId(product.id, singleItemInCart.variantId), singleItemInCart.quantity - 1)}
                                    className="px-2 py-1 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-l-md transition-colors"
                                    aria-label="Decrease quantity"
                                >
                                    {singleItemInCart.quantity === 1 ? React.cloneElement(ICONS.trash, {className: "h-4 w-4"}) : React.cloneElement(ICONS.minus, {className: "h-4 w-4"})}
                                </button>
                                <span className="font-semibold text-xs px-1 dark:text-gray-200">{singleItemInCart.quantity} in cart</span>
                                <button
                                    onClick={() => updateQuantity(getCartItemId(product.id, singleItemInCart.variantId), singleItemInCart.quantity + 1)}
                                    disabled={singleItemInCart.quantity >= availableStock}
                                    className="px-2 py-1 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-r-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    aria-label="Increase quantity"
                                >
                                    {React.cloneElement(ICONS.plus, {className: "h-4 w-4"})}
                                </button>
                            </div>
                        ) : cartItemsForProduct.length > 1 ? (
                            <Link
                                to={`/product/${product.id}`}
                                className="w-full bg-secondary text-white rounded-md hover:bg-secondary-hover transition-colors flex justify-center items-center h-full text-center text-sm"
                            >
                                View Options
                            </Link>
                        ) : (
                            <button
                                onClick={handleAddToCart}
                                disabled={isOutOfStock || isAdding}
                                className="w-full bg-primary text-white rounded-md hover:bg-primary-hover transition-colors disabled:bg-gray-400 dark:disabled:bg-gray-500 disabled:cursor-not-allowed flex justify-center items-center h-full text-sm"
                            >
                                {isAdding ? <Spinner size="sm" color="border-white" /> : 'Add to Cart'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
