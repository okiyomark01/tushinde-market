
import React, { useState, type ReactNode, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useToaster } from '../hooks/useToaster';
import { WishlistContext } from './WishlistContextValue';

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [wishlist, setWishlist] = useState<string[]>([]);
  const { currentUser } = useAuth();
  const { addToast } = useToaster();

  const storageKey = currentUser ? `wishlist_${currentUser.id}` : null;

  useEffect(() => {
    if (currentUser && storageKey) {
        try {
            const storedWishlist = localStorage.getItem(storageKey);
            if (storedWishlist) {
                setWishlist(JSON.parse(storedWishlist));
            } else {
                setWishlist([]);
            }
        } catch (error) {
            console.error("Failed to parse wishlist from local storage", error);
            setWishlist([]);
        }
    } else {
        // Clear wishlist when user logs out
        setWishlist([]);
    }
  }, [currentUser, storageKey]);

  useEffect(() => {
    if(currentUser && storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(wishlist));
    }
  }, [wishlist, currentUser, storageKey]);

  const addToWishlist = (productId: string) => {
    if (!currentUser) {
        addToast('Please log in to add items to your wishlist.', 'info');
        return;
    }
    if (!wishlist.includes(productId)) {
        setWishlist(prev => [...prev, productId]);
        addToast('Added to wishlist!', 'success');
    }
  };

  const removeFromWishlist = (productId: string) => {
    setWishlist(prev => prev.filter(id => id !== productId));
    addToast('Removed from wishlist.', 'info');
  };

  const isInWishlist = (productId: string): boolean => {
    return wishlist.includes(productId);
  };

  const wishlistCount = wishlist.length;

  return (
    <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, isInWishlist, wishlistCount }}>
      {children}
    </WishlistContext.Provider>
  );
};
