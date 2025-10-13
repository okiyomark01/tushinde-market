import { createContext } from 'react';
import type { Product, Vendor, User, Order, VendorStatus, Review, VendorPromoContent } from '../types';

export interface DataContextType {
    products: Product[];
    vendors: Vendor[];
    users: User[];
    orders: Order[];
    reviews: Review[];
    loading: boolean;
    vendorPromoContent: VendorPromoContent | null;
    getVendorById: (id: string) => Vendor | undefined;
    getProductsByVendorId: (id: string) => Product[];
    getReviewsByProductId: (productId: string) => Review[];
    updateVendorStatus: (id: string, status: VendorStatus) => void;
    addProduct: (product: Omit<Product, 'id'>) => void;
    updateProduct: (product: Product) => void;
    deleteProduct: (id: string) => void;
    addOrder: (order: Omit<Order, 'id' | 'createdAt'>) => Promise<void>;
    updateOrder: (orderId: string, updatedData: Partial<Order>) => void;
    addReview: (review: Omit<Review, 'id' | 'createdAt'>) => void;
    toggleProductFeaturedStatus: (id: string) => void;
    updateUser: (userId: string, updatedData: Partial<User | Vendor>) => void;
    addUser: (user: User | Vendor) => void;
    updateVendorPromoContent: (newContent: VendorPromoContent) => void;
}

export const DataContext = createContext<DataContextType | undefined>(undefined);