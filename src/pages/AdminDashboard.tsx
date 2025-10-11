import React, { useState, useMemo, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { VendorStatus, OrderStatus } from '../types';
import type { Vendor, Product, VendorPromoContent } from '../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { useToaster } from '../hooks/useToaster';
import StarRating from '../components/StarRating';
import { ICONS } from '../constants';
import { useTheme } from '../hooks/useTheme';
import Spinner from '../components/Spinner';

const AdminDashboard: React.FC = () => {
    const { isAdmin, isAuthenticated } = useAuth();
    const { vendors, users, products, orders, reviews, getVendorById,
        toggleProductFeaturedStatus, vendorPromoContent, updateVendorPromoContent } = useData();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [topSellingPeriod, setTopSellingPeriod] = useState<'today' | 'week' | 'month'>('week');
    const { addToast } = useToaster();
    const { theme } = useTheme();

    const [promoData, setPromoData] = useState<VendorPromoContent | null>(null);
    const [isSavingPromo, setIsSavingPromo] = useState(false);
    const [uploadType, setUploadType] = useState<'url' | 'file'>('url');


    useEffect(() => {
        if (activeTab === 'promo' && vendorPromoContent) {
            setPromoData(vendorPromoContent);
            setUploadType('url');
        }
    }, [activeTab, vendorPromoContent]);

    const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6'];
    const axisColor = theme === 'dark' ? '#9ca3af' : '#6b7280';
    const tooltipContentStyle = theme === 'dark' ? { backgroundColor: '#1f2937', color: '#f3f4f6', border: '1px solid #374151' } : { backgroundColor: '#ffffff' };
    const legendStyle = theme === 'dark' ? { color: '#d1d5db', fontSize: '12px' } : { fontSize: '12px' };

    const vendorStatusData = useMemo(() => {
        const counts = vendors.reduce((acc, vendor) => {
            const statusName = vendor.status.charAt(0).toUpperCase() + vendor.status.slice(1);
            acc[statusName] = (acc[statusName] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [vendors]);

    const ordersByMonthData = useMemo(() => {
        const months: { [key: string]: number } = {};
        const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        monthOrder.forEach(m => months[m] = 0); // Initialize all months
        orders.forEach(order => {
            const month = order.createdAt.toLocaleString('default', { month: 'short' });
            months[month] = (months[month] || 0) + 1;
        });
        return Object.entries(months).map(([name, orders]) => ({ name, orders }));
    }, [orders]);

    const vendorRatings = useMemo(() => {
        const ratings: { [vendorId: string]: { total: number, count: number } } = {};

        products.forEach(product => {
            const productReviews = reviews.filter(r => r.productId === product.id);
            if (productReviews.length > 0) {
                if (!ratings[product.vendorId]) {
                    ratings[product.vendorId] = { total: 0, count: 0 };
                }
                ratings[product.vendorId].total += productReviews.reduce((sum, r) => sum + r.rating, 0);
                ratings[product.vendorId].count += productReviews.length;
            }
        });

        return vendors.map(vendor => {
            const ratingInfo = ratings[vendor.id];
            const avgRating = ratingInfo ? ratingInfo.total / ratingInfo.count : 0;
            return { ...vendor, avgRating };
        }).sort((a,b) => b.avgRating - a.avgRating);
    }, [products, reviews, vendors]);

    const topSellingData = useMemo(() => {
        const now = new Date();
        let startDate: Date;

        switch (topSellingPeriod) {
            case 'today':
                startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                break;
            case 'week':
                startDate = new Date();
                startDate.setDate(now.getDate() - 7);
                break;
            case 'month':
            default:
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
        }

        const relevantOrders = orders.filter(
            order => order.createdAt >= startDate && order.status === OrderStatus.COMPLETED
        );

        const productCounts: { [productId: string]: number } = {};
        relevantOrders.forEach(order => {
            order.items.forEach(item => {
                productCounts[item.productId] = (productCounts[item.productId] || 0) + item.quantity;
            });
        });

        return Object.entries(productCounts)
            .map(([productId, quantity]) => {
                const product = products.find(p => p.id === productId);
                return {
                    name: product ? product.title.slice(0, 20) + (product.title.length > 20 ? '...' : '') : 'Unknown Product',
                    quantity,
                };
            })
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5)
            .reverse();
    }, [topSellingPeriod, orders, products]);

    if (!isAuthenticated || !isAdmin) {
        return <Navigate to="/" />;
    }

    const handleToggleFeatured = (productId: string, isFeatured?: boolean) => {
        toggleProductFeaturedStatus(productId);
        addToast(isFeatured ? 'Product unfeatured.' : 'Product featured.', 'success');
    }

    const handlePromoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (promoData) {
            setPromoData({ ...promoData, [name]: value });
        }
    };

    const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && promoData) {
            if (promoData.videoUrl.startsWith('blob:')) {
                URL.revokeObjectURL(promoData.videoUrl);
            }
            const videoObjectUrl = URL.createObjectURL(file);
            setPromoData({ ...promoData, videoUrl: videoObjectUrl });
        }
    };

    const handleUploadTypeChange = (type: 'url' | 'file') => {
        setUploadType(type);
        if (type === 'url' && vendorPromoContent) {
            if (promoData?.videoUrl.startsWith('blob:')) {
                setPromoData(prev => ({...prev!, videoUrl: vendorPromoContent.videoUrl}));
            }
        }
    };

    const handlePromoSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (promoData) {
            setIsSavingPromo(true);
            setTimeout(() => {
                updateVendorPromoContent(promoData);
                setIsSavingPromo(false);
                addToast('Promotional content updated successfully!', 'success');
            }, 1000);
        }
    };

    const tabTitles: { [key: string]: string } = {
        dashboard: 'Dashboard Overview',
        vendors: 'Vendor Management',
        products: 'Product Management',
        promo: 'Promo Content Management'
    };

    const SidebarLink: React.FC<{tabName: string; label: string; icon: React.ReactNode;}> = ({ tabName, label, icon }) => (
        <button
            onClick={() => {
                setActiveTab(tabName);
                setIsMenuOpen(false);
            }}
            className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                activeTab === tabName ? 'bg-primary text-white shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-dark-gray'
            }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    const StatCard: React.FC<{title: string; value: string | number; icon: React.ReactElement<React.SVGProps<SVGSVGElement>>; color: string;}> = ({ title, value, icon, color }) => (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md flex items-center space-x-3 transition-transform hover:scale-105">
            <div className={`rounded-full p-2.5 ${color}`}>
                {React.cloneElement(icon, { className: "h-5 w-5 text-white" })}
            </div>
            <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">{title}</p>
                <p className="text-2xl font-bold text-dark-gray dark:text-white">{value}</p>
            </div>
        </div>
    );

    const renderContent = () => {
        switch (activeTab) {
            case 'dashboard':
                return (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 md:gap-6">
                            <StatCard title="Total Users" value={users.length} icon={ICONS.usersGroup} color="bg-blue-500" />
                            <StatCard title="Total Vendors" value={vendors.length} icon={ICONS.store} color="bg-green-500" />
                            <StatCard title="Total Products" value={products.length} icon={ICONS.package} color="bg-purple-500" />
                            <StatCard title="Total Orders" value={orders.length} icon={ICONS.shoppingCart} color="bg-yellow-500" />
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
                                <h3 className="font-bold text-base sm:text-lg mb-4 dark:text-white">Orders per Month</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={ordersByMonthData}>
                                        <XAxis dataKey="name" stroke={axisColor} fontSize={11} />
                                        <YAxis stroke={axisColor} fontSize={11} />
                                        <Tooltip cursor={{fill: 'rgba(243, 244, 246, 0.5)'}} contentStyle={tooltipContentStyle}/>
                                        <Legend wrapperStyle={legendStyle} />
                                        <Bar dataKey="orders" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
                                <h3 className="font-bold text-base sm:text-lg mb-4 dark:text-white">Vendor Status</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        {/* FIX: Explicitly convert percent to a number before multiplication to satisfy TypeScript's type checking. */}
                                        <Pie data={vendorStatusData} cx="50%" cy="50%" labelLine={false} label={({ percent = 0 }) => `${(Number(percent) * 100).toFixed(0)}%`} outerRadius={70} fill="#8884d8" dataKey="value" stroke={theme === 'dark' ? '#1f2937' : '#fff'}>
                                            {vendorStatusData.map((_entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={tooltipContentStyle}/>
                                        <Legend wrapperStyle={legendStyle}/>
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                                <h3 className="font-bold text-base sm:text-lg dark:text-white">Top Selling Products</h3>
                                <div className="flex space-x-2">
                                    <button onClick={() => setTopSellingPeriod('today')} className={`px-3 py-1 text-xs rounded-full transition-colors ${topSellingPeriod === 'today' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}>Today</button>
                                    <button onClick={() => setTopSellingPeriod('week')} className={`px-3 py-1 text-xs rounded-full transition-colors ${topSellingPeriod === 'week' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}>This Week</button>
                                    <button onClick={() => setTopSellingPeriod('month')} className={`px-3 py-1 text-xs rounded-full transition-colors ${topSellingPeriod === 'month' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}>This Month</button>
                                </div>
                            </div>
                            {topSellingData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={topSellingData} layout="vertical" margin={{ top: 5, right: 20, left: 80, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#e5e7eb'} />
                                        <XAxis type="number" allowDecimals={false} stroke={axisColor} fontSize={11} />
                                        <YAxis type="category" dataKey="name" width={100} stroke={axisColor} fontSize={11} />
                                        <Tooltip cursor={{fill: 'rgba(243, 244, 246, 0.5)'}} contentStyle={tooltipContentStyle}/>
                                        <Legend wrapperStyle={legendStyle} />
                                        <Bar dataKey="quantity" name="Units Sold" fill="#10b981" radius={[0, 4, 4, 0]}/>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-[250px] text-gray-500 dark:text-gray-400">
                                    No sales data for this period.
                                </div>
                            )}
                        </div>
                    </div>
                );
            case 'vendors':
                return (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                        {/* Mobile & Tablet View: Card List */}
                        <div className="lg:hidden">
                            <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                {(vendorRatings as (Vendor & { avgRating: number })[]).map((vendor) => (
                                    <div key={vendor.id} className="p-4 space-y-3">
                                        <div className="flex items-center gap-4">
                                            <img className="h-12 w-12 rounded-full object-cover" src={vendor.logo} alt="" />
                                            <div>
                                                <Link to={`/admin/vendor/${vendor.id}`} className="font-semibold text-primary hover:underline">{vendor.businessName}</Link>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">{vendor.email}</p>
                                            </div>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <StarRating rating={vendor.avgRating} />
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${vendor.status === VendorStatus.APPROVED ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : vendor.status === VendorStatus.PENDING ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>
                                    {vendor.status}
                                </span>
                                        </div>
                                        <div className="flex justify-end pt-2 border-t dark:border-gray-700">
                                            <Link to={`/admin/vendor/${vendor.id}`} className="text-sm font-medium text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300">
                                                View Details →
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {/* Desktop View: Table */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Business Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Avg. Rating</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {vendorRatings.map((vendor: Vendor & { avgRating: number }) => (
                                    <tr key={vendor.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <img className="h-10 w-10 rounded-full object-cover" src={vendor.logo} alt="" />
                                                <div className="ml-4">
                                                    <Link to={`/admin/vendor/${vendor.id}`} className="text-sm font-medium text-primary hover:underline">{vendor.businessName}</Link>
                                                    <div className="text-sm text-gray-500 dark:text-gray-400">{vendor.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <StarRating rating={vendor.avgRating} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                           <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${vendor.status === VendorStatus.APPROVED ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : vendor.status === VendorStatus.PENDING ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>
                                {vendor.status}
                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <Link to={`/admin/vendor/${vendor.id}`} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300">View Details</Link>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'products':
                return (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                        {/* Mobile & Tablet View: Card List */}
                        <div className="lg:hidden">
                            <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                {products.map((product: Product) => {
                                    const vendor = getVendorById(product.vendorId);
                                    return (
                                        <div key={product.id} className="p-4 space-y-3">
                                            <div className="flex items-center gap-4">
                                                <img className="h-12 w-12 rounded-md object-cover flex-shrink-0" src={product.images[0]} alt={product.title} />
                                                <div>
                                                    <Link to={`/product/${product.id}`} className="font-semibold text-primary hover:underline line-clamp-2">{product.title}</Link>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">{vendor?.businessName}</p>
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-center pt-2 border-t dark:border-gray-700">
                                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Featured</span>
                                                <label htmlFor={`featured-mobile-${product.id}`} className="flex items-center cursor-pointer">
                                                    <div className="relative">
                                                        <input type="checkbox" id={`featured-mobile-${product.id}`} className="sr-only" checked={product.isFeatured} onChange={() => handleToggleFeatured(product.id, product.isFeatured)} />
                                                        <div className="block bg-gray-600 dark:bg-gray-500 w-14 h-8 rounded-full"></div>
                                                        <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${product.isFeatured ? 'transform translate-x-full bg-green-400' : ''}`}></div>
                                                    </div>
                                                </label>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        {/* Desktop View: Table */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Vendor</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Featured</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {products.map((product: Product) => {
                                    const vendor = getVendorById(product.vendorId);
                                    return (
                                        <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <img className="h-10 w-10 rounded-md object-cover" src={product.images[0]} alt="" />
                                                    <div className="ml-4">
                                                        <Link to={`/product/${product.id}`} className="text-sm font-medium text-primary hover:underline">{product.title}</Link>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{vendor?.businessName}</td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <label htmlFor={`featured-${product.id}`} className="flex items-center cursor-pointer">
                                                    <div className="relative">
                                                        <input type="checkbox" id={`featured-${product.id}`} className="sr-only" checked={product.isFeatured} onChange={() => handleToggleFeatured(product.id, product.isFeatured)} />
                                                        <div className="block bg-gray-600 dark:bg-gray-500 w-14 h-8 rounded-full"></div>
                                                        <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${product.isFeatured ? 'transform translate-x-full bg-green-400' : ''}`}></div>
                                                    </div>
                                                </label>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'promo':
                if (!promoData) return <Spinner size="lg" />;
                return (
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md max-w-4xl mx-auto">
                        <form onSubmit={handlePromoSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Form Fields */}
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Video Source</label>
                                        <div className="mt-2 flex gap-4">
                                            <label className="flex items-center">
                                                <input type="radio" name="uploadType" value="url" checked={uploadType === 'url'} onChange={() => handleUploadTypeChange('url')} className="h-4 w-4 text-primary focus:ring-primary border-gray-300" />
                                                <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">Use URL</span>
                                            </label>
                                            <label className="flex items-center">
                                                <input type="radio" name="uploadType" value="file" checked={uploadType === 'file'} onChange={() => handleUploadTypeChange('file')} className="h-4 w-4 text-primary focus:ring-primary border-gray-300" />
                                                <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">Upload File</span>
                                            </label>
                                        </div>
                                    </div>

                                    {uploadType === 'url' ? (
                                        <div>
                                            <label htmlFor="videoUrl" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Video URL</label>
                                            <input type="url" id="videoUrl" name="videoUrl" value={promoData.videoUrl} onChange={handlePromoChange} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Enter a direct link to a video file (e.g., from Pexels).</p>
                                        </div>
                                    ) : (
                                        <div>
                                            <label htmlFor="videoFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Upload Video</label>
                                            <input type="file" id="videoFile" name="videoFile" accept="video/*" onChange={handleVideoFileChange} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 dark:file:bg-primary/20 dark:file:text-white dark:hover:file:bg-primary/30" />
                                            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">Note: Uploaded videos are for preview only and will not be saved permanently. They will disappear on page reload.</p>
                                        </div>
                                    )}
                                    <div>
                                        <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
                                        <input type="text" id="title" name="title" value={promoData.title} onChange={handlePromoChange} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                    </div>
                                    <div>
                                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                                        <textarea id="description" name="description" value={promoData.description} onChange={handlePromoChange} required rows={3} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                    </div>
                                    <div>
                                        <label htmlFor="cta" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Button Text (CTA)</label>
                                        <input type="text" id="cta" name="cta" value={promoData.cta} onChange={handlePromoChange} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                    </div>
                                    <div>
                                        <label htmlFor="link" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Button Link</label>
                                        <select
                                            id="link"
                                            name="link"
                                            value={promoData.link}
                                            onChange={handlePromoChange}
                                            required
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                        >
                                            <option value="/register">Registration Page</option>
                                            <optgroup label="Shop a Product">
                                                {products.map(product => (
                                                    <option key={product.id} value={`/product/${product.id}`}>
                                                        {product.title}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        </select>
                                    </div>
                                </div>
                                {/* Preview */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Live Preview</label>
                                    <div className="aspect-video w-full bg-gray-200 dark:bg-gray-900 rounded-lg overflow-hidden relative shadow-inner">
                                        <video key={promoData.videoUrl} src={promoData.videoUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center text-white p-4">
                                            <div className="text-center">
                                                <h2 className="text-2xl md:text-3xl font-bold mb-2">{promoData.title}</h2>
                                                <p className="text-sm md:text-base mb-4">{promoData.description}</p>
                                                <span className="bg-primary text-white font-bold py-2 px-4 rounded-lg text-sm">
                                            {promoData.cta}
                                        </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end pt-2">
                                <button type="submit" disabled={isSavingPromo} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-6 rounded-lg flex items-center gap-2 transition-colors disabled:bg-gray-400">
                                    {isSavingPromo ? <><Spinner size="sm" color="border-white" /> Saving...</> : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                );
            default:
                return <div>Select a tab</div>;
        }
    };

    return (
        <div className="flex flex-col md:flex-row gap-6 min-h-[calc(100vh-150px)] animate-fade-in">
            {/* Mobile Overlay */}
            {isMenuOpen && <div onClick={() => setIsMenuOpen(false)} className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden" />}

            <aside className={`fixed top-0 left-0 h-full w-60 bg-white dark:bg-gray-800 p-4 shadow-lg z-30 transform transition-transform duration-300 ease-in-out 
                         md:relative md:h-auto md:w-60 md:shadow-md md:rounded-lg md:translate-x-0 
                         ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex justify-between items-center mb-4 border-b dark:border-gray-700 pb-2">
                    <h2 className="text-lg font-bold text-dark-gray dark:text-white">Admin Panel</h2>
                    <button onClick={() => setIsMenuOpen(false)} className="md:hidden text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white">
                        {ICONS.x}
                    </button>
                </div>
                <nav className="space-y-2">
                    <SidebarLink tabName="dashboard" label="Dashboard" icon={ICONS.dashboard} />
                    <SidebarLink tabName="vendors" label="Manage Vendors" icon={ICONS.store} />
                    <SidebarLink tabName="products" label="Manage Products" icon={ICONS.package} />
                    <SidebarLink tabName="promo" label="Promo Content" icon={ICONS.sparkles} />
                </nav>
            </aside>

            <main className="flex-1">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-dark-gray dark:text-white">{tabTitles[activeTab]}</h1>
                    <button
                        onClick={() => setIsMenuOpen(true)}
                        className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-dark-gray dark:text-gray-300 md:hidden"
                        aria-label="Open menu"
                    >
                        {ICONS.menu}
                    </button>
                </div>
                {renderContent()}
            </main>
        </div>
    );
};

export default AdminDashboard;