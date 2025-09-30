import React, { useState, useMemo } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import {type Vendor, type Product, VendorStatus, OrderStatus } from '../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { useToaster } from '../hooks/useToaster';
import StarRating from '../components/StarRating';
import { ICONS } from '../constants';

const AdminDashboard: React.FC = () => {
    const { isAdmin, isAuthenticated } = useAuth();
    const { vendors, users, products, orders, reviews, getVendorById, toggleProductFeaturedStatus } = useData();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [topSellingPeriod, setTopSellingPeriod] = useState<'today' | 'week' | 'month'>('week');
    const { addToast } = useToaster();

    const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6'];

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
                    name: product ? product.title.slice(0, 30) + (product.title.length > 30 ? '...' : '') : 'Unknown Product',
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

    const tabTitles: { [key: string]: string } = {
        dashboard: 'Dashboard Overview',
        vendors: 'Vendor Management',
        products: 'Product Management',
    };

    const SidebarLink: React.FC<{tabName: string; label: string; icon: React.ReactNode;}> = ({ tabName, label, icon }) => (
        <button
            onClick={() => {
                setActiveTab(tabName);
                setIsMenuOpen(false);
            }}
            className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                activeTab === tabName ? 'bg-primary text-white shadow' : 'text-gray-600 hover:bg-gray-100 hover:text-dark-gray'
            }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    const StatCard: React.FC<{title: string; value: string | number; icon: React.ReactElement<React.SVGProps<SVGSVGElement>>; color: string;}> = ({ title, value, icon, color }) => (
        <div className="bg-white p-6 rounded-lg shadow-md flex items-center space-x-4 transition-transform hover:scale-105">
            <div className={`rounded-full p-3 ${color}`}>
                {React.cloneElement(icon, { className: "h-6 w-6 text-white" })}
            </div>
            <div>
                <p className="text-sm text-gray-500 font-medium">{title}</p>
                <p className="text-3xl font-bold text-dark-gray">{value}</p>
            </div>
        </div>
    );

    const renderContent = () => {
        switch (activeTab) {
            case 'dashboard':
                return (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <StatCard title="Total Users" value={users.length} icon={ICONS.usersGroup} color="bg-blue-500" />
                            <StatCard title="Total Vendors" value={vendors.length} icon={ICONS.store} color="bg-green-500" />
                            <StatCard title="Total Products" value={products.length} icon={ICONS.package} color="bg-purple-500" />
                            <StatCard title="Total Orders" value={orders.length} icon={ICONS.shoppingCart} color="bg-yellow-500" />
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
                                <h3 className="font-bold text-lg mb-4">Orders per Month</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={ordersByMonthData}>
                                        <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                                        <YAxis stroke="#9ca3af" fontSize={12} />
                                        <Tooltip cursor={{fill: 'rgba(243, 244, 246, 0.5)'}}/>
                                        <Legend />
                                        <Bar dataKey="orders" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="bg-white p-6 rounded-lg shadow-md">
                                <h3 className="font-bold text-lg mb-4">Vendor Status</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        {/* FIX: Explicitly convert percent to a number before multiplication to satisfy TypeScript's type checking. */}
                                        <Pie data={vendorStatusData} cx="50%" cy="50%" labelLine={false} label={({ name, percent = 0 }) => `${name}: ${(Number(percent) * 100).toFixed(0)}%`} outerRadius={80} fill="#8884d8" dataKey="value">
                                            {vendorStatusData.map((_entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="bg-white p-6 rounded-lg shadow-md">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                                <h3 className="font-bold text-lg">Top Selling Products</h3>
                                <div className="flex space-x-2">
                                    <button onClick={() => setTopSellingPeriod('today')} className={`px-3 py-1 text-xs rounded-full transition-colors ${topSellingPeriod === 'today' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>Today</button>
                                    <button onClick={() => setTopSellingPeriod('week')} className={`px-3 py-1 text-xs rounded-full transition-colors ${topSellingPeriod === 'week' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>This Week</button>
                                    <button onClick={() => setTopSellingPeriod('month')} className={`px-3 py-1 text-xs rounded-full transition-colors ${topSellingPeriod === 'month' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>This Month</button>
                                </div>
                            </div>
                            {topSellingData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={topSellingData} layout="vertical" margin={{ top: 5, right: 20, left: 100, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis type="number" allowDecimals={false} stroke="#9ca3af" fontSize={12} />
                                        <YAxis type="category" dataKey="name" width={150} stroke="#9ca3af" tick={{ fontSize: 12 }} />
                                        <Tooltip cursor={{fill: 'rgba(243, 244, 246, 0.5)'}}/>
                                        <Legend />
                                        <Bar dataKey="quantity" name="Units Sold" fill="#10b981" radius={[0, 4, 4, 0]}/>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-[300px] text-gray-500">
                                    No sales data for this period.
                                </div>
                            )}
                        </div>
                    </div>
                );
            case 'vendors':
                return (
                    <div className="bg-white rounded-lg shadow-md overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 responsive-table">
                                <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg. Rating</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200 md:divide-y-0">
                                {vendorRatings.map((vendor: Vendor & { avgRating: number }) => (
                                    <tr key={vendor.id} className="hover:bg-gray-50">
                                        <td data-label="Business Name" className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <img className="h-10 w-10 rounded-full object-cover" src={vendor.logo} alt="" />
                                                <div className="ml-4">
                                                    <Link to={`/admin/vendor/${vendor.id}`} className="text-sm font-medium text-primary hover:underline">{vendor.businessName}</Link>
                                                    <div className="text-sm text-gray-500">{vendor.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td data-label="Avg. Rating" className="px-6 py-4 whitespace-nowrap">
                                            <StarRating rating={vendor.avgRating} />
                                        </td>
                                        <td data-label="Status" className="px-6 py-4 whitespace-nowrap">
                           <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${vendor.status === VendorStatus.APPROVED ? 'bg-green-100 text-green-800' : vendor.status === VendorStatus.PENDING ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                {vendor.status}
                            </span>
                                        </td>
                                        <td data-label="Actions" className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <Link to={`/admin/vendor/${vendor.id}`} className="text-indigo-600 hover:text-indigo-900">View Details</Link>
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
                    <div className="bg-white rounded-lg shadow-md overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 responsive-table">
                                <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Featured</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200 md:divide-y-0">
                                {products.map((product: Product) => {
                                    const vendor = getVendorById(product.vendorId);
                                    return (
                                        <tr key={product.id} className="hover:bg-gray-50">
                                            <td data-label="Product" className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <img className="h-10 w-10 rounded-md object-cover" src={product.images[0]} alt="" />
                                                    <div className="ml-4">
                                                        <Link to={`/product/${product.id}`} className="text-sm font-medium text-primary hover:underline">{product.title}</Link>
                                                    </div>
                                                </div>
                                            </td>
                                            <td data-label="Vendor" className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vendor?.businessName}</td>
                                            <td data-label="Featured" className="px-6 py-4 whitespace-nowrap">
                                                <label htmlFor={`featured-${product.id}`} className="flex items-center cursor-pointer">
                                                    <div className="relative">
                                                        <input type="checkbox" id={`featured-${product.id}`} className="sr-only" checked={product.isFeatured} onChange={() => handleToggleFeatured(product.id, product.isFeatured)} />
                                                        <div className="block bg-gray-600 w-14 h-8 rounded-full"></div>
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
            default:
                return <div>Select a tab</div>;
        }
    };

    return (
        <div className="flex flex-col md:flex-row gap-6 min-h-[calc(100vh-150px)] animate-fade-in">
            {/* Mobile Overlay */}
            {isMenuOpen && <div onClick={() => setIsMenuOpen(false)} className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden" />}

            <aside className={`fixed top-0 left-0 h-full w-60 bg-white p-4 shadow-lg z-30 transform transition-transform duration-300 ease-in-out 
                         md:relative md:h-auto md:w-60 md:shadow-md md:rounded-lg md:translate-x-0 
                         ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h2 className="text-lg font-bold text-dark-gray">Admin Panel</h2>
                    <button onClick={() => setIsMenuOpen(false)} className="md:hidden text-gray-500 hover:text-gray-800">
                        {ICONS.x}
                    </button>
                </div>
                <nav className="space-y-2">
                    <SidebarLink tabName="dashboard" label="Dashboard" icon={ICONS.dashboard} />
                    <SidebarLink tabName="vendors" label="Manage Vendors" icon={ICONS.store} />
                    <SidebarLink tabName="products" label="Manage Products" icon={ICONS.package} />
                </nav>
            </aside>

            <main className="flex-1">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-dark-gray">{tabTitles[activeTab]}</h1>
                    <button
                        onClick={() => setIsMenuOpen(true)}
                        className="p-2 rounded-md hover:bg-gray-100 text-dark-gray md:hidden"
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
