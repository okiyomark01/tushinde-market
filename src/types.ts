
export type Role = 'customer' | 'vendor' | 'admin';
export const Role = {
    CUSTOMER: 'customer' as const,
    VENDOR: 'vendor' as const,
    ADMIN: 'admin' as const,
};

export type VendorStatus = 'pending' | 'approved' | 'suspended';
export const VendorStatus = {
    PENDING: 'pending' as const,
    APPROVED: 'approved' as const,
    SUSPENDED: 'suspended' as const,
};

export type OrderStatus = 'pending' | 'shipped' | 'completed' | 'cancelled';
export const OrderStatus = {
    PENDING: 'pending' as const,
    SHIPPED: 'shipped' as const,
    COMPLETED: 'completed' as const,
    CANCELLED: 'cancelled' as const,
};

export type PaymentMethod = 'cod'; // Cash on Delivery
export const PaymentMethod = {
    COD: 'cod' as const,
};

export interface User {
    id: string;
    email: string;
    password?: string; // Should not be sent to frontend
    role: Role;
    name: string;
    lastDeliveryLocation?: string;
    mobileNumber?: string;
}

export interface Vendor extends User {
    role: typeof Role.VENDOR;
    businessName: string;
    logo: string;
    description: string;
    status: VendorStatus;
    isVerified?: boolean;
    memberSince: Date;
}

export interface ProductOption {
    name: string;
    values: string[];
}

export interface ProductVariant {
    id: string;
    price: number;
    stock: number;
    options: { [key: string]: string }; // e.g., { "Color": "Red", "Size": "M" }
    image?: string;
}

export interface Product {
    id: string;
    vendorId: string;
    title: string;
    description: string;
    price: number; // Base price, or price for simple products
    stock: number; // Total stock, or stock for simple products
    category: string;
    images: string[];
    options?: ProductOption[];
    variants?: ProductVariant[];
    isFeatured?: boolean;
}

export interface CartItem {
    product: Product;
    quantity: number;
    variantId?: string;
}

export interface Order {
    id:string;
    customerId: string;
    items: { productId: string; variantId?: string; quantity: number; price: number }[];
    total: number;
    status: OrderStatus;
    createdAt: Date;
    vendorIds: string[];
    paymentMethod: PaymentMethod;
    trackingNumber?: string;
    deliveryLocation: string;
    customerMobileNumber: string;
}

export interface Review {
    id: string;
    productId: string;
    userId: string;
    userName: string;
    rating: number; // 1 to 5
    comment: string;
    createdAt: Date;
}

export interface VendorPromoContent {
    id: string;
    videoUrl: string;
    title: string;
    description: string;
    cta: string;
    link: string;
}