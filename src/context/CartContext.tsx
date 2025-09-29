
import React, { useState, type ReactNode, useEffect } from 'react';
import type {CartItem, Product} from '../types';
import { useToaster } from '../hooks/useToaster';
import { CartContext } from './CartContextValue';
const getCartItemId = (productId: string, variantId?: string) => {
    return variantId ? `${productId}-${variantId}` : productId;
}

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const { addToast } = useToaster();

    useEffect(() => {
        try {
            const storedCart = localStorage.getItem('cartItems');
            if (storedCart) {
                setCartItems(JSON.parse(storedCart));
            }
        } catch (error) {
            console.error("Failed to parse cart from local storage", error);
            localStorage.removeItem('cartItems');
        }
    }, []);

    useEffect(() => {
        localStorage.setItem('cartItems', JSON.stringify(cartItems));
    }, [cartItems]);

    const addToCart = (product: Product, quantity: number, variantId?: string) => {
        const existingItem = cartItems.find(item =>
            item.product.id === product.id && item.variantId === variantId
        );

        const variant = product.variants?.find(v => v.id === variantId);
        const stock = variant ? variant.stock : product.stock;

        if (existingItem) {
            const newQuantity = existingItem.quantity + quantity;
            if (newQuantity > stock) {
                addToast(`Cannot add more than ${stock} items of ${product.title}.`, 'error');
                return;
            }
            setCartItems(prevItems => prevItems.map(item =>
                item.product.id === product.id && item.variantId === variantId
                    ? { ...item, quantity: newQuantity }
                    : item
            ));
            addToast(`${quantity}x ${product.title} added to cart.`, 'success');
        } else {
            if (quantity > stock) {
                addToast(`Only ${stock} of ${product.title} available.`, 'error');
                return;
            }
            setCartItems(prevItems => [...prevItems, { product, quantity, variantId }]);
            addToast(`${product.title} added to cart.`, 'success');
        }
    };

    const removeFromCart = (cartItemId: string) => {
        setCartItems(prevItems => prevItems.filter(item => getCartItemId(item.product.id, item.variantId) !== cartItemId));
        addToast('Item removed from cart.', 'info');
    };

    const updateQuantity = (cartItemId: string, quantity: number) => {
        const itemToUpdate = cartItems.find(item => getCartItemId(item.product.id, item.variantId) === cartItemId);
        if (!itemToUpdate) return;

        if (quantity > 0) {
            const variant = itemToUpdate.product.variants?.find(v => v.id === itemToUpdate.variantId);
            const stock = variant ? variant.stock : itemToUpdate.product.stock;

            if (quantity > stock) {
                addToast(`Only ${stock} of ${itemToUpdate.product.title} available.`, 'error');
                setCartItems(prev => prev.map(item => getCartItemId(item.product.id, item.variantId) === cartItemId ? {...item, quantity: stock} : item));
            } else {
                setCartItems(prev => prev.map(item => getCartItemId(item.product.id, item.variantId) === cartItemId ? {...item, quantity} : item));
            }
        } else {
            // remove item without toast
            setCartItems(prev => prev.filter(item => getCartItemId(item.product.id, item.variantId) !== cartItemId));
        }
    };

    const clearCart = () => {
        setCartItems([]);
    }

    const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

    const cartTotal = cartItems.reduce((total, item) => {
        const variant = item.product.variants?.find(v => v.id === item.variantId);
        const price = variant ? variant.price : item.product.price;
        return total + price * item.quantity;
    }, 0);

    return (
        <CartContext.Provider value={{ cartItems, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, cartTotal }}>
            {children}
        </CartContext.Provider>
    );
};
