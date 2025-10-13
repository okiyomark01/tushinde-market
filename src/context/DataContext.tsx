import React, { useState, type ReactNode, useEffect } from 'react';
import { VendorStatus, Role } from '../types';
import type { Product, Vendor, User, Order, Review, VendorPromoContent } from '../types';
import { MOCK_PRODUCTS, MOCK_VENDORS, MOCK_USERS, MOCK_ORDERS, MOCK_REVIEWS, MOCK_USERS_BASE, MOCK_VENDOR_PROMO_CONTENT } from '../data';
import { DataContext } from './DataContextValue';
import { generateOrderId } from '../utils/helpers';

// Type guard to check if a user is a Vendor
const isVendor = (user: User | Vendor): user is Vendor => {
    return user.role === Role.VENDOR;
};

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [products, setProducts] = useState<Product[]>([]);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [vendorPromoContent, setVendorPromoContent] = useState<VendorPromoContent | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setProducts(MOCK_PRODUCTS);
            setVendors(MOCK_VENDORS);
            setUsers(MOCK_USERS);
            setOrders(MOCK_ORDERS);
            setReviews(MOCK_REVIEWS);
            setVendorPromoContent(MOCK_VENDOR_PROMO_CONTENT);
            setLoading(false);
        }, 1000); // Simulate 1s network delay

        return () => clearTimeout(timer);
    }, []);

    const getVendorById = (id: string) => vendors.find(v => v.id === id);
    const getProductsByVendorId = (id: string) => products.filter(p => p.vendorId === id);
    const getReviewsByProductId = (productId: string) => reviews.filter(r => r.productId === productId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const updateVendorStatus = (id: string, status: VendorStatus) => {
        setVendors(prev => prev.map(v => v.id === id ? { ...v, status } : v));
    };

    const addProduct = (productData: Omit<Product, 'id'>) => {
        const newProduct: Product = {
            ...productData,
            id: `prod_${Date.now()}`
        };
        setProducts(prev => [...prev, newProduct]);
    };

    const updateProduct = (updatedProduct: Product) => {
        setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    };

    const deleteProduct = (id: string) => {
        setProducts(prev => prev.filter(p => p.id !== id));
    };

    const toggleProductFeaturedStatus = (id: string) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, isFeatured: !p.isFeatured } : p));
    };

    const addOrder = (orderData: Omit<Order, 'id' | 'createdAt'>): Promise<void> => {
        return new Promise(resolve => {
            setTimeout(() => {
                const newOrder: Order = {
                    ...orderData,
                    id: generateOrderId(),
                    createdAt: new Date(),
                }
                setOrders(prev => [newOrder, ...prev]);
                // Update product stock
                setProducts(prevProducts => {
                    return prevProducts.map(p => {
                        const orderItem = orderData.items.find(item => item.productId === p.id);
                        if (orderItem) {
                            return { ...p, stock: p.stock - orderItem.quantity };
                        }
                        return p;
                    });
                });
                resolve();
            }, 1500); // Simulate 1.5s checkout processing
        });
    };

    const updateOrder = (orderId: string, updatedData: Partial<Order>) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updatedData } : o));
    };

    const addReview = (reviewData: Omit<Review, 'id' | 'createdAt'>) => {
        const newReview: Review = {
            ...reviewData,
            id: `review_${Date.now()}`,
            createdAt: new Date(),
        };
        setReviews(prev => [newReview, ...prev]);
    };

    const updateUser = (userId: string, updatedData: Partial<User | Vendor>) => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...updatedData } : u));
        // Also update vendors array if user is a vendor
        if (vendors.some(v => v.id === userId)) {
            setVendors(prev => prev.map(v => v.id === userId ? { ...v, ...updatedData } as Vendor : v));
        }
    };

    const addUser = (userData: User | Vendor) => {
        // Note: Mutating the imported MOCK_USERS_BASE to persist new users across
        // component re-mounts for this mock-data-based application.
        MOCK_USERS_BASE.push(userData);

        setUsers(prev => [...prev, userData]);
        if (isVendor(userData)) {
            // Use the type guard to safely add to the vendors state
            setVendors(prev => [...prev, userData]);
        }
    };

    const updateVendorPromoContent = (newContent: VendorPromoContent) => {
        // Mutate the mock data object for persistence in this mock setup
        // FIX: Mutate the imported object instead of reassigning it to fix "Cannot assign to ... because it is an import" error.
        Object.assign(MOCK_VENDOR_PROMO_CONTENT, newContent);
        setVendorPromoContent(newContent);
    };

    return (
        <DataContext.Provider value={{ products, vendors, users, orders, reviews, loading, vendorPromoContent, getVendorById, getProductsByVendorId, getReviewsByProductId, updateVendorStatus, addProduct, updateProduct, deleteProduct, addOrder, updateOrder, addReview, toggleProductFeaturedStatus, updateUser, addUser, updateVendorPromoContent }}>
            {children}
        </DataContext.Provider>
    );
};
