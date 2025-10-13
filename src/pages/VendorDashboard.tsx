import React, { useState, useMemo, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { OrderStatus, VendorStatus } from '../types';
import type { Product, Order, Vendor } from '../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import ProductFormModal from '../components/ProductFormModal';
import { useToaster } from '../hooks/useToaster';
import { ICONS } from '../constants';
import Spinner from '../components/Spinner';
import { useTheme } from '../hooks/useTheme';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

interface CustomTooltipProps {
    active?: boolean;
    payload?: Array<{ value: number }>;
    label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white dark:bg-gray-700 p-2 border border-gray-200 dark:border-gray-600 rounded shadow-lg">
                <p className="font-bold text-gray-800 dark:text-gray-200">{label}</p>
                <p className="text-sm text-primary">{`Sales: Ksh ${payload[0].value.toFixed(2)}`}</p>
            </div>
        );
    }
    return null;
};


const VendorDashboard: React.FC = () => {
    const { isVendor, currentUser, isAuthenticated, updateCurrentUser } = useAuth();
    const { getProductsByVendorId, orders, addProduct, updateProduct, deleteProduct, updateUser, updateOrder } = useData();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [editingOrder, setEditingOrder] = useState<Order | null>(null);
    const [orderFormData, setOrderFormData] = useState<{ status: OrderStatus; trackingNumber: string; }>({ status: OrderStatus.PENDING, trackingNumber: '' });
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [topSellingPeriod, setTopSellingPeriod] = useState<'today' | 'week' | 'month'>('week');
    const { addToast } = useToaster();
    const { theme } = useTheme();

    const vendor = currentUser as Vendor;

    const [profileData, setProfileData] = useState({
        businessName: vendor?.businessName || '',
        description: vendor?.description || '',
        logo: vendor?.logo || '',
        mobileNumber: vendor?.mobileNumber || '',
    });
    const [isSavingProfile, setIsSavingProfile] = useState(false);

    const axisColor = theme === 'dark' ? '#9ca3af' : '#6b7280';
    const legendStyle = theme === 'dark' ? { color: '#d1d5db' } : {};

    useEffect(() => {
        if (vendor) {
            setProfileData({
                businessName: vendor.businessName,
                description: vendor.description,
                logo: vendor.logo,
                mobileNumber: vendor.mobileNumber || '',
            });
        }
    }, [currentUser]);

    useEffect(() => {
        if (editingOrder) {
            setOrderFormData({
                status: editingOrder.status,
                trackingNumber: editingOrder.trackingNumber || ''
            });
        }
    }, [editingOrder]);


    const vendorProducts = useMemo(() => {
        if (!vendor) return [];
        return getProductsByVendorId(vendor.id);
    }, [vendor, getProductsByVendorId]);

    const vendorOrders = useMemo(() => {
        if (!vendor) return [];
        return orders.filter(order => order.vendorIds.includes(vendor.id)).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }, [vendor, orders]);

    const salesData = useMemo(() => {
        const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlySales: { [key: string]: number } = {};
        monthOrder.forEach(m => monthlySales[m] = 0);

        vendorOrders.forEach(order => {
            if (order.status === OrderStatus.COMPLETED) {
                const month = order.createdAt.toLocaleString('default', { month: 'short' });
                const vendorItemsTotal = order.items
                    .filter(item => vendorProducts.some(p => p.id === item.productId))
                    .reduce((sum, item) => sum + (item.price * item.quantity), 0);
                monthlySales[month] = (monthlySales[month] || 0) + vendorItemsTotal;
            }
        });
        return monthOrder.map(month => ({ name: month, sales: monthlySales[month] }));
    }, [vendorOrders, vendorProducts]);

    const hasSalesData = useMemo(() => salesData.some(d => d.sales > 0), [salesData]);

    const topSellingData = useMemo(() => {
        if (!vendor) return [];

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

        const relevantOrders = vendorOrders.filter(
            order => order.createdAt >= startDate && order.status === OrderStatus.COMPLETED
        );

        const productCounts: { [productId: string]: number } = {};
        relevantOrders.forEach(order => {
            order.items.forEach(item => {
                if (vendorProducts.some(p => p.id === item.productId)) {
                    productCounts[item.productId] = (productCounts[item.productId] || 0) + item.quantity;
                }
            });
        });

        return Object.entries(productCounts)
            .map(([productId, quantity]) => {
                const product = vendorProducts.find(p => p.id === productId);
                return {
                    name: product ? product.title.slice(0, 20) + (product.title.length > 20 ? '...' : '') : 'Unknown Product',
                    quantity,
                };
            })
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5)
            .reverse();
    }, [topSellingPeriod, vendorOrders, vendorProducts, vendor]);

    const handleOpenAddModal = () => {
        setEditingProduct(null);
        setIsProductModalOpen(true);
    };

    const handleOpenEditModal = (product: Product) => {
        setEditingProduct(product);
        setIsProductModalOpen(true);
    };

    const handleProductSubmit = (formData: Omit<Product, 'id' | 'vendorId'>) => {
        if (editingProduct) {
            updateProduct({
                ...editingProduct,
                ...formData,
            });
            addToast('Product updated successfully!', 'success');
        } else {
            addProduct({
                ...formData,
                vendorId: vendor.id,
            });
            addToast('Product added successfully!', 'success');
        }
        setIsProductModalOpen(false);
        setEditingProduct(null);
    };

    const handleProfileDataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setProfileData(prev => ({ ...prev, [name]: value }));
    };

    const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const base64 = await fileToBase64(file);
                setProfileData(prev => ({ ...prev, logo: base64 }));
            } catch (error) {
                console.error("Error converting file to base64", error);
                addToast("Could not upload image, please try another one.", "error");
            }
        }
    };

    const handleProfileUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSavingProfile(true);

        const updatedData = {
            businessName: profileData.businessName,
            description: profileData.description,
            logo: profileData.logo,
            mobileNumber: profileData.mobileNumber,
        };

        // Simulate API call
        setTimeout(() => {
            updateUser(vendor.id, updatedData);
            updateCurrentUser(updatedData);
            setIsSavingProfile(false);
            addToast('Profile updated successfully!', 'success');
        }, 1000);
    };

    const handleOrderUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingOrder) {
            updateOrder(editingOrder.id, {
                status: orderFormData.status,
                trackingNumber: orderFormData.trackingNumber,
            });
            addToast('Order updated successfully!', 'success');
            setEditingOrder(null);
        }
    };

    const handleOrderFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setOrderFormData(prev => ({ ...prev, [name]: value }));
    };


    if (!isAuthenticated || !isVendor) {
        return <Navigate to="/" />;
    }

    const tabTitles: { [key: string]: string } = {
        dashboard: 'Dashboard Overview',
        products: 'Product Management',
        orders: 'Order History',
        profile: 'My Profile',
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

    if (vendor.status !== VendorStatus.APPROVED) {
        const statusInfo = {
            [VendorStatus.PENDING]: {
                color: 'yellow',
                message: "Your account is pending approval. You will have access to the dashboard once an administrator reviews your application."
            },
            [VendorStatus.SUSPENDED]: {
                color: 'red',
                message: "Your account has been suspended. Please contact support for more information."
            }
        }
        const currentStatus = statusInfo[vendor.status];
        return (
            <div className={`bg-${currentStatus.color}-50 dark:bg-gray-800 border-l-4 border-${currentStatus.color}-400 p-6 rounded-lg shadow-md max-w-2xl mx-auto animate-fade-in`}>
                <div className="flex">
                    <div className={`flex-shrink-0 text-${currentStatus.color}-400`}>
                        {/* FIX: Explicitly specify SVG props type for React.cloneElement to resolve typing error. */}
                        {React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.warning, {className: "h-6 w-6"})}
                    </div>
                    <div className="ml-3">
                        <h3 className={`text-lg font-bold text-${currentStatus.color}-800 dark:text-${currentStatus.color}-300`}>Account Status: <span className="capitalize">{vendor.status}</span></h3>
                        <div className={`mt-2 text-sm text-${currentStatus.color}-700 dark:text-${currentStatus.color}-200`}>
                            <p>{currentStatus.message}</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const renderContent = () => {
        switch (activeTab) {
            case 'dashboard':
                return (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:grid-cols-3 md:gap-6">
                            <StatCard title="Total Products" value={vendorProducts.length} icon={ICONS.package} color="bg-purple-500" />
                            <StatCard title="Active Orders" value={vendorOrders.filter(o => o.status === OrderStatus.PENDING || o.status === OrderStatus.SHIPPED).length} icon={ICONS.shoppingCart} color="bg-yellow-500" />
                            <StatCard title="Total Revenue" value={`Ksh ${salesData.reduce((acc, s) => acc + s.sales, 0).toFixed(2)}`} icon={ICONS.revenue} color="bg-green-500" />
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
                            <h3 className="font-bold text-base sm:text-lg mb-4 dark:text-white">Monthly Sales (Completed Orders)</h3>
                            {hasSalesData ? (
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={salesData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                        <defs>
                                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#e5e7eb'} />
                                        <XAxis dataKey="name" stroke={axisColor} fontSize={11}/>
                                        <YAxis stroke={axisColor} fontSize={11} />
                                        <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(16, 185, 129, 0.1)'}} />
                                        <Legend wrapperStyle={legendStyle} />
                                        <Bar dataKey="sales" fill="url(#colorSales)" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-[250px] text-gray-500 dark:text-gray-400">
                                    No sales data available.
                                </div>
                            )}
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                                <h3 className="font-bold text-base sm:text-lg dark:text-white">Your Top Selling Products</h3>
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
                                        <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(243, 244, 246, 0.5)'}}/>
                                        <Legend wrapperStyle={legendStyle}/>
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
            case 'products':
                return (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                        <div className="p-6 flex justify-end">
                            <button onClick={handleOpenAddModal} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors">
                                {/* FIX: Explicitly specify SVG props type for React.cloneElement to resolve typing error. */}
                                {React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.plus, { className: "h-5 w-5"})}
                                <span>Add New Product</span>
                            </button>
                        </div>
                        {/* Mobile & Tablet View: Card List */}
                        <div className="lg:hidden divide-y divide-gray-200 dark:divide-gray-700">
                            {vendorProducts.map((product: Product) => (
                                <div key={product.id} className="p-4 space-y-3">
                                    <div className="flex items-center gap-4">
                                        <img src={product.images[0]} alt={product.title} className="w-12 h-12 object-cover rounded-md flex-shrink-0"/>
                                        <div>
                                            <p className="font-semibold text-dark-gray dark:text-white line-clamp-2">{product.title}</p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">{product.category}</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center text-sm pt-2">
                                        <p className="dark:text-gray-300">Price: <span className="font-semibold">Ksh {product.price.toFixed(2)}</span></p>
                                        <p className="dark:text-gray-300">Stock: <span className="font-semibold">{product.stock}</span></p>
                                    </div>
                                    <div className="flex justify-end items-center space-x-2 border-t dark:border-gray-700 pt-3 mt-2">
                                        <button onClick={() => handleOpenEditModal(product)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full" title="Edit Product">
                                            {ICONS.edit}
                                        </button>
                                        <button onClick={() => deleteProduct(product.id)} className="text-red-600 hover:text-red-900 dark:text-red-400 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full" title="Delete Product">
                                            {ICONS.trash}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {/* Desktop View: Table */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Price</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Stock</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {vendorProducts.map((product: Product) => (
                                    <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <img src={product.images[0]} alt={product.title} className="w-12 h-12 object-cover rounded-md"/>
                                                <div className="ml-4">
                                                    <p className="font-medium text-dark-gray dark:text-white">{product.title}</p>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">{product.category}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap dark:text-gray-300">Ksh {product.price.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap dark:text-gray-300">{product.stock}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                                            <div className="flex justify-center items-center space-x-2">
                                                <button onClick={() => handleOpenEditModal(product)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full" title="Edit Product">
                                                    {ICONS.edit}
                                                </button>
                                                <button onClick={() => deleteProduct(product.id)} className="text-red-600 hover:text-red-900 dark:text-red-400 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full" title="Delete Product">
                                                    {ICONS.trash}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'orders':
                return (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                        {/* Mobile & Tablet View: Card List */}
                        <div className="lg:hidden divide-y divide-gray-200 dark:divide-gray-700">
                            {vendorOrders.map((order: Order) => (
                                <div key={order.id} className="p-4 space-y-2">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold dark:text-white text-sm">Order ID</p>
                                            <p className="font-mono text-xs text-gray-600 dark:text-gray-400">{order.id}</p>
                                        </div>
                                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${order.status === OrderStatus.COMPLETED ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : order.status === OrderStatus.PENDING ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300' : order.status === OrderStatus.SHIPPED ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>{order.status}</span>
                                    </div>
                                    <div className="flex justify-between items-baseline text-sm pt-2 border-t dark:border-gray-700">
                                        <p className="text-gray-500 dark:text-gray-400">{order.createdAt.toLocaleDateString()}</p>
                                        <p className="dark:text-white font-semibold">Ksh {order.total.toFixed(2)}</p>
                                    </div>
                                    <div className="flex justify-end pt-2 border-t dark:border-gray-700">
                                        <button onClick={() => setEditingOrder(order)} className="text-sm font-medium text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1">
                                            {ICONS.edit} Edit Order
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {/* Desktop View: Table */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Order ID</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Total</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                                </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {vendorOrders.map((order: Order) => (
                                    <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-sm dark:text-gray-300">{order.id}</td>
                                        <td className="px-6 py-4 whitespace-nowrap dark:text-gray-300">{order.createdAt.toLocaleDateString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap dark:text-gray-300">Ksh {order.total.toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${order.status === OrderStatus.COMPLETED ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' : order.status === OrderStatus.PENDING ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300' : order.status === OrderStatus.SHIPPED ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>{order.status}</span></td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <button onClick={() => setEditingOrder(order)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1">
                                                {ICONS.edit} Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'profile':
                return (
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md max-w-2xl mx-auto">
                        <form onSubmit={handleProfileUpdate} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Business Logo</label>
                                <div className="flex items-center gap-4">
                                    <img src={profileData.logo} alt="Logo Preview" className="h-24 w-24 object-cover rounded-lg bg-gray-100 dark:bg-gray-700" />
                                    <input type="file" accept="image/*" onChange={handleLogoChange} id="logo-upload" className="hidden" />
                                    <label htmlFor="logo-upload" className="cursor-pointer bg-white dark:bg-gray-700 py-2 px-3 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600">
                                        Change Logo
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="businessName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Business Name</label>
                                <input type="text" id="businessName" name="businessName" value={profileData.businessName} onChange={handleProfileDataChange} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>
                            <div>
                                <label htmlFor="mobileNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contact Number</label>
                                <input type="tel" id="mobileNumber" name="mobileNumber" value={profileData.mobileNumber} onChange={handleProfileDataChange} placeholder="e.g. 0712345678" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>
                            <div>
                                <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Business Description</label>
                                <textarea id="description" name="description" value={profileData.description} onChange={handleProfileDataChange} required rows={4} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>
                            <div className="flex justify-end pt-2">
                                <button type="submit" disabled={isSavingProfile} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-6 rounded-lg flex items-center gap-2 transition-colors disabled:bg-gray-400">
                                    {isSavingProfile ? <><Spinner size="sm" color="border-white" /> Saving...</> : 'Save Changes'}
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
        <>
            <div className="flex flex-col md:flex-row gap-6 min-h-[calc(100vh-150px)] animate-fade-in">
                {/* Mobile Overlay */}
                {isMenuOpen && <div onClick={() => setIsMenuOpen(false)} className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden" />}

                <aside className={`fixed top-0 left-0 h-full w-60 bg-white dark:bg-gray-800 p-4 pt-20 md:pt-4 shadow-lg z-30 transform transition-transform duration-300 ease-in-out 
                         md:relative md:h-auto md:w-60 md:shadow-md md:rounded-lg md:translate-x-0 
                         ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                    <div className="flex items-center gap-3 mb-4 border-b dark:border-gray-700 pb-3">
                        <img src={vendor.logo} alt="" className="w-12 h-12 rounded-full object-cover" />
                        <div>
                            <h2 className="text-md font-bold text-dark-gray dark:text-white leading-tight">{vendor.businessName}</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Vendor Panel</p>
                        </div>
                        <button onClick={() => setIsMenuOpen(false)} className="md:hidden ml-auto text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white">
                            {ICONS.x}
                        </button>
                    </div>
                    <nav className="space-y-2">
                        <SidebarLink tabName="dashboard" label="Dashboard" icon={ICONS.dashboard} />
                        <SidebarLink tabName="products" label="Manage Products" icon={ICONS.package} />
                        <SidebarLink tabName="orders" label="View Orders" icon={ICONS.shoppingCart} />
                        <SidebarLink tabName="profile" label="My Profile" icon={ICONS.profile} />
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

                <ProductFormModal
                    isOpen={isProductModalOpen}
                    onClose={() => setIsProductModalOpen(false)}
                    productToEdit={editingProduct}
                    onSubmit={handleProductSubmit}
                />
            </div>
            {editingOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center animate-fade-in" onClick={() => setEditingOrder(null)}>
                    <div className="bg-white dark:bg-dark-gray rounded-lg shadow-xl p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-dark-gray dark:text-white">Edit Order</h2>
                            <button onClick={() => setEditingOrder(null)} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">{ICONS.x}</button>
                        </div>
                        <form onSubmit={handleOrderUpdate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Order ID</label>
                                <p className="font-mono text-sm text-gray-500 dark:text-gray-400 mt-1">{editingOrder.id}</p>
                            </div>
                            <div>
                                <label htmlFor="status" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Order Status</label>
                                <select
                                    id="status"
                                    name="status"
                                    value={orderFormData.status}
                                    onChange={handleOrderFormChange}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                >
                                    <option value={OrderStatus.PENDING}>Pending</option>
                                    <option value={OrderStatus.SHIPPED}>Shipped</option>
                                    <option value={OrderStatus.COMPLETED}>Completed</option>
                                    <option value={OrderStatus.CANCELLED}>Cancelled</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="trackingNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tracking Number</label>
                                <input
                                    type="text"
                                    id="trackingNumber"
                                    name="trackingNumber"
                                    value={orderFormData.trackingNumber}
                                    onChange={handleOrderFormChange}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    placeholder="Enter tracking number..."
                                />
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setEditingOrder(null)} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-200">Cancel</button>
                                <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-lg">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default VendorDashboard;