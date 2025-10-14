import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useData } from '../hooks/useData';
import { OrderStatus } from '../types';
import type { Product } from '../types';
import Spinner from '../components/Spinner';
import MarqueeBanner from '../components/MarqueeBanner';

const HomePage: React.FC = () => {
    const { products, orders, loading } = useData();
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedPriceRange, setSelectedPriceRange] = useState('All');
    const [activeTab, setActiveTab] = useState('all'); // 'all' or 'featured'
    const [inStockOnly, setInStockOnly] = useState(false);
    const [sortBy, setSortBy] = useState('default');

    const [activeDealTab, setActiveDealTab] = useState('new');
    const dealScrollRef = useRef<HTMLDivElement>(null);
    const [canScroll, setCanScroll] = useState({ left: false, right: false });

    const categories = [
        'All',
        'Electronics',
        "Men's Fashion",
        "Women's Fashion",
        'Home & Kitchen',
        'Books',
        'Health & Personal Care',
        'Groceries & Vegetables',
        'Sports & Outdoors',
        'Toys & Games',
        'Automotive',
        'Pet Supplies',
    ];

    const priceRanges = [
        { value: 'All', label: 'All Prices' },
        { value: '0-25', label: 'Ksh 0 - 25' },
        { value: '25-50', label: 'Ksh 25 - 50' },
        { value: '50-100', label: 'Ksh 50 - 100' },
        { value: '100-200', label: 'Ksh 100 - 200' },
        { value: '200-999999', label: 'Ksh 200+' },
    ];

    const filteredProducts = useMemo(() => {
        let productsToShow = products;

        if (activeTab === 'featured') {
            productsToShow = products.filter(p => p.isFeatured);
        }

        const filtered = productsToShow.filter(product => {
            const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
            const matchesStock = !inStockOnly || product.stock > 0;

            const matchesPrice = (() => {
                if (selectedPriceRange === 'All') return true;
                const [min, max] = selectedPriceRange.split('-').map(Number);
                return product.price >= min && product.price <= max;
            })();

            return matchesCategory && matchesStock && matchesPrice;
        });

        if (sortBy === 'price-asc') {
            return filtered.sort((a, b) => a.price - b.price);
        }
        if (sortBy === 'price-desc') {
            return filtered.sort((a, b) => b.price - a.price);
        }

        return filtered;
    }, [products, selectedCategory, selectedPriceRange, activeTab, inStockOnly, sortBy]);

    const topSellingProducts = useMemo(() => {
        if (!orders || !products) return [];
        const productCounts: { [key: string]: number } = {};
        orders
            .filter(order => order.status === OrderStatus.COMPLETED)
            .forEach(order => {
                order.items.forEach(item => {
                    productCounts[item.productId] = (productCounts[item.productId] || 0) + item.quantity;
                });
            });

        const sortedProductIds = Object.keys(productCounts).sort((a, b) => productCounts[b] - productCounts[a]);

        return sortedProductIds
            .slice(0, 10)
            .map(id => products.find(p => p.id === id))
            .filter((p): p is Product => p !== undefined);
    }, [orders, products]);

    const newArrivals = useMemo(() => {
        return [...products].slice(-10).reverse();
    }, [products]);

    const featuredDealProducts = useMemo(() => {
        return products.filter(p => p.isFeatured).slice(0, 10);
    }, [products]);

    const dealProducts = useMemo(() => {
        switch (activeDealTab) {
            case 'top': return topSellingProducts;
            case 'new': return newArrivals;
            case 'featured': return featuredDealProducts;
            default: return [];
        }
    }, [activeDealTab, topSellingProducts, newArrivals, featuredDealProducts]);

    const checkScrollability = useCallback(() => {
        if (dealScrollRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = dealScrollRef.current;
            setCanScroll({
                left: scrollLeft > 0,
                right: scrollLeft < scrollWidth - clientWidth - 1,
            });
        }
    }, []);

    useEffect(() => {
        const scrollContainer = dealScrollRef.current;
        if (scrollContainer) {
            checkScrollability();
            window.addEventListener('resize', checkScrollability);
            return () => {
                window.removeEventListener('resize', checkScrollability);
            };
        }
    }, [dealProducts, checkScrollability]);

    const handleScroll = (direction: 'left' | 'right') => {
        if (dealScrollRef.current) {
            const scrollAmount = dealScrollRef.current.clientWidth * 0.8;
            dealScrollRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth',
            });
        }
    };

    const DealTabButton = ({ tab, label }: { tab: string; label: string }) => (
        <button
            onClick={() => setActiveDealTab(tab)}
            className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors duration-200 ${
                activeDealTab === tab
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
        >
            {label}
        </button>
    );

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Spinner size="lg" />
            </div>
        );
    }

    const TabButton = ({ tab, label }: { tab: string; label: string }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`py-3 px-6 font-medium text-lg transition-colors duration-200 relative ${
                activeTab === tab
                    ? 'text-primary'
                    : 'text-medium-gray hover:text-dark-gray dark:hover:text-light-gray'
            }`}
        >
            {label}
            {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary animate-fade-in"></div>}
        </button>
    );

    const badgeTextMap: { [key: string]: string } = {
        top: 'Top Selling',
        new: 'New Arrival',
        featured: 'Featured',
    };
    const badgeText = badgeTextMap[activeDealTab];

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 p-4 md:p-6 rounded-lg shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="text-center md:text-left">
                    <h1 className="text-2xl md:text-3xl font-bold text-dark-gray dark:text-white mb-2">Welcome to Tushinde Market</h1>
                    <p className="text-medium-gray dark:text-gray-300">Discover unique products from trusted vendors around the world.</p>
                </div>
                <Link
                    to="/register"
                    className="block bg-secondary hover:bg-secondary-hover text-white font-bold rounded-full transition-colors w-full md:w-48 overflow-hidden flex-shrink-0"
                    aria-label="Become a vendor, animated link"
                >
                    <div className="flex whitespace-nowrap animate-marquee">
                        <div className="flex-shrink-0 flex items-center py-3">
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                        </div>
                        <div className="flex-shrink-0 flex items-center py-3" aria-hidden="true">
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                            <span className="px-4">Become a Vendor</span>
                            <span className="font-bold px-2">&bull;</span>
                        </div>
                    </div>
                </Link>
            </div>

            <MarqueeBanner />

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
                    <h2 className="text-2xl font-bold text-dark-gray dark:text-white">Today's Picks</h2>
                    <div className="w-full sm:w-auto flex justify-end space-x-2 mt-2 sm:mt-0">
                        <DealTabButton tab="top" label="Top Selling" />
                        <DealTabButton tab="new" label="New Arrivals" />
                        <DealTabButton tab="featured" label="Featured" />
                    </div>
                </div>
                {dealProducts.length > 0 ? (
                    <div className="relative group">
                        <div
                            ref={dealScrollRef}
                            onScroll={checkScrollability}
                            className="flex space-x-4 -mx-6 px-6 py-4 overflow-x-auto scroll-smooth snap-x snap-mandatory"
                            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                        >
                            {dealProducts.map(product => (
                                <div key={product.id} className="snap-start flex-shrink-0 w-[270px]">
                                    <ProductCard product={product} badgeText={badgeText} />
                                </div>
                            ))}
                        </div>
                        {canScroll.left && (
                            <button onClick={() => handleScroll('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-full p-2 shadow-md opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Scroll left">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-dark-gray dark:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                            </button>
                        )}
                        {canScroll.right && (
                            <button onClick={() => handleScroll('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-full p-2 shadow-md opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Scroll right">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-dark-gray dark:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-8">
                        <p className="text-gray-500 dark:text-gray-400">No products to display in this category right now.</p>
                    </div>
                )}
            </div>

            {/* Product Filters and Tabs Section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                    <TabButton tab="all" label="All Products" />
                    <TabButton tab="featured" label="Featured Products" />
                </div>
                <div className="mt-6 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <select
                            value={selectedCategory}
                            onChange={e => setSelectedCategory(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white bg-white dark:bg-gray-700 dark:border-gray-600"
                        >
                            {categories.map(category => (
                                <option key={category} value={category}>{category}</option>
                            ))}
                        </select>

                        <select
                            value={selectedPriceRange}
                            onChange={e => setSelectedPriceRange(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white bg-white dark:bg-gray-700 dark:border-gray-600"
                        >
                            {priceRanges.map(range => (
                                <option key={range.value} value={range.value}>{range.label}</option>
                            ))}
                        </select>

                        <select
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white bg-white dark:bg-gray-700 dark:border-gray-600"
                        >
                            <option value="default">Default Sorting</option>
                            <option value="price-asc">Price: Low to High</option>
                            <option value="price-desc">Price: High to Low</option>
                        </select>
                        <div className="flex items-center justify-center sm:justify-start lg:justify-center border dark:border-gray-600 rounded-lg p-3">
                            <input
                                type="checkbox"
                                id="inStock"
                                checked={inStockOnly}
                                onChange={e => setInStockOnly(e.target.checked)}
                                className="h-4 w-4 text-primary focus:ring-primary border-gray-300 dark:border-gray-500 rounded bg-gray-100 dark:bg-gray-600"
                            />
                            <label htmlFor="inStock" className="ml-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                In Stock Only
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            {/* Product Listing */}
            {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredProducts.map(product => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                    <p className="text-xl text-gray-500 dark:text-gray-400">No products found. Try adjusting your search or filters.</p>
                </div>
            )}
        </div>
    );
};

export default HomePage;