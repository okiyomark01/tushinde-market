

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useData } from '../hooks/useData';
import {type Product, OrderStatus } from '../types';
import { ICONS } from '../constants';
import Spinner from '../components/Spinner';
import MarqueeBanner from '../components/MarqueeBanner';

const HomePage: React.FC = () => {
    const { products, orders, loading } = useData();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedPriceRange, setSelectedPriceRange] = useState('All');
    const [activeTab, setActiveTab] = useState('all'); // 'all' or 'featured'
    const [suggestions, setSuggestions] = useState<Product[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [inStockOnly, setInStockOnly] = useState(false);
    const [sortBy, setSortBy] = useState('default');
    const searchContainerRef = useRef<HTMLDivElement>(null);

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

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (searchTerm.trim().length === 0) {
            setSuggestions([]);
            return;
        }

        const handler = setTimeout(() => {
            const newSuggestions = products
                .filter(p => p.title.toLowerCase().includes(searchTerm.toLowerCase()))
                .slice(0, 5);
            setSuggestions(newSuggestions);
        }, 300); // 300ms debounce delay

        return () => {
            clearTimeout(handler);
        };
    }, [searchTerm, products]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const term = e.target.value;
        setSearchTerm(term);
        setShowSuggestions(term.length > 0);
    };

    const handleSuggestionClick = () => {
        setSearchTerm('');
        setShowSuggestions(false);
    };

    const getHighlightedText = (text: string, highlight: string) => {
        if (!highlight.trim()) {
            return <span>{text}</span>;
        }
        const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
        return (
            <span>
            {parts.map((part, i) =>
                part.toLowerCase() === highlight.toLowerCase() ? (
                    <span key={i} className="bg-yellow-200 rounded">{part}</span>
                ) : (
                    part
                )
            )}
        </span>
        );
    };

    const filteredProducts = useMemo(() => {
        let productsToShow = products;

        if (activeTab === 'featured') {
            productsToShow = products.filter(p => p.isFeatured);
        }

        const filtered = productsToShow.filter(product => {
            const matchesSearch = product.title.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
            const matchesStock = !inStockOnly || product.stock > 0;

            const matchesPrice = (() => {
                if (selectedPriceRange === 'All') return true;
                const [min, max] = selectedPriceRange.split('-').map(Number);
                return product.price >= min && product.price <= max;
            })();

            return matchesSearch && matchesCategory && matchesStock && matchesPrice;
        });

        if (sortBy === 'price-asc') {
            return filtered.sort((a, b) => a.price - b.price);
        }
        if (sortBy === 'price-desc') {
            return filtered.sort((a, b) => b.price - a.price);
        }

        return filtered;
    }, [products, searchTerm, selectedCategory, selectedPriceRange, activeTab, inStockOnly, sortBy]);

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
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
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
                    : 'text-medium-gray hover:text-dark-gray'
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
            <div className="bg-white p-4 rounded-lg shadow-md text-center">
                <h1 className="text-4xl font-bold text-dark-gray mb-2">Welcome to Tushinde Market</h1>
                <p className="text-lg text-medium-gray max-w-3xl mx-auto mb-4">
                    Your one-stop marketplace to discover unique products or start selling with your own online store. Join our community of shoppers and vendors today!
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <button
                        onClick={() => {
                            document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="bg-primary hover:bg-primary-hover text-white font-bold py-3 px-6 rounded-lg transition-colors text-base"
                    >
                        Start Shopping
                    </button>
                    <Link
                        to="/register"
                        className="bg-secondary hover:bg-secondary-hover text-white font-bold py-3 px-6 rounded-lg transition-colors text-base"
                    >
                        Become a Vendor
                    </Link>
                </div>
            </div>

            <MarqueeBanner />

            <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
                    <h2 className="text-2xl font-bold text-dark-gray">Today's Picks</h2>
                    <div className="flex space-x-2 mt-2 sm:mt-0">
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
                            <button onClick={() => handleScroll('left')} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 backdrop-blur-sm rounded-full p-2 shadow-md opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Scroll left">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-dark-gray" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                            </button>
                        )}
                        {canScroll.right && (
                            <button onClick={() => handleScroll('right')} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 backdrop-blur-sm rounded-full p-2 shadow-md opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Scroll right">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-dark-gray" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-8">
                        <p className="text-gray-500">No products to display in this category right now.</p>
                    </div>
                )}
            </div>

            {/* Product Filters and Tabs Section */}
            <div id="products-section" className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex border-b border-gray-200">
                    <TabButton tab="all" label="All Products" />
                    <TabButton tab="featured" label="Featured Products" />
                </div>
                <div className="mt-6 space-y-4">
                    <div ref={searchContainerRef} className="relative w-full">
                        <input
                            type="text"
                            placeholder={`Search in ${activeTab === 'all' ? 'All Products' : 'Featured Products'}...`}
                            value={searchTerm}
                            onChange={handleSearchChange}
                            onFocus={() => {
                                if (searchTerm.length > 0) {
                                    setShowSuggestions(true);
                                }
                            }}
                            className="w-full p-3 pl-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900"
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              {ICONS.search}
            </span>
                        {showSuggestions && suggestions.length > 0 && (
                            <ul className="absolute top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-b-lg shadow-lg z-10 max-h-80 overflow-y-auto">
                                {suggestions.map(suggestion => (
                                    <li key={suggestion.id} className="border-b last:border-b-0">
                                        <Link
                                            to={`/product/${suggestion.id}`}
                                            onClick={handleSuggestionClick}
                                            className="flex items-center p-3 hover:bg-light-gray transition-colors duration-150"
                                        >
                                            <img src={suggestion.images?.[0] || `https://picsum.photos/seed/${suggestion.id}/100/100`} alt={suggestion.title} className="w-12 h-12 object-cover rounded-md mr-4 flex-shrink-0 bg-gray-200" />
                                            <div className="overflow-hidden">
                                                <p className="font-semibold text-sm text-dark-gray truncate">{getHighlightedText(suggestion.title, searchTerm)}</p>
                                                <p className="text-xs text-gray-500">{suggestion.category}</p>
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <select
                            value={selectedCategory}
                            onChange={e => setSelectedCategory(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900"
                        >
                            {categories.map(category => (
                                <option key={category} value={category}>{category}</option>
                            ))}
                        </select>

                        <select
                            value={selectedPriceRange}
                            onChange={e => setSelectedPriceRange(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900"
                        >
                            {priceRanges.map(range => (
                                <option key={range.value} value={range.value}>{range.label}</option>
                            ))}
                        </select>

                        <select
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900"
                        >
                            <option value="default">Default Sorting</option>
                            <option value="price-asc">Price: Low to High</option>
                            <option value="price-desc">Price: High to Low</option>
                        </select>
                        <div className="flex items-center justify-center sm:justify-start lg:justify-center border rounded-lg p-3">
                            <input
                                type="checkbox"
                                id="inStock"
                                checked={inStockOnly}
                                onChange={e => setInStockOnly(e.target.checked)}
                                className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                            />
                            <label htmlFor="inStock" className="ml-2 block text-sm font-medium text-gray-700">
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
                <div className="text-center py-16 bg-white rounded-lg shadow-md">
                    <p className="text-xl text-gray-500">No products found. Try adjusting your search or filters.</p>
                </div>
            )}
        </div>
    );
};

export default HomePage;