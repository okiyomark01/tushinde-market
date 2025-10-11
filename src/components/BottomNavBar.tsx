import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useWishlist } from '../hooks/useWishlist';
import { ICONS } from '../constants';
import CategoryModal from './CategoryModal.tsx';
import LoginModal from './LoginModal';

const BottomNavBar: React.FC = () => {
    const { cartCount } = useCart();
    const { wishlistCount } = useWishlist();
    const { currentUser } = useAuth();
    const [isCategoryModalOpen, setCategoryModalOpen] = useState(false);
    const [isLoginModalOpen, setLoginModalOpen] = useState(false);

    const handleProfileClick = (e: React.MouseEvent) => {
        if (!currentUser) {
            e.preventDefault();
            setLoginModalOpen(true);
        }
    };

    const navLinkClass = ({ isActive }: { isActive: boolean }) =>
        `flex flex-col items-center justify-center w-full pt-2 pb-1 transition-colors duration-200 ${
            isActive ? 'text-primary' : 'text-medium-gray dark:text-gray-400 hover:text-primary'
        }`;

    return (
        <>
            <div className="fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-gray-800 shadow-[0_-2px_5px_rgba(0,0,0,0.1)] dark:shadow-[0_-2px_5px_rgba(0,0,0,0.3)] z-40 lg:hidden">
        <div className="flex justify-around items-stretch h-full">
        <NavLink to="/" className={navLinkClass} end>
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
        <span className="text-xs mt-1">Home</span>
        </NavLink>

        <button onClick={() => setCategoryModalOpen(true)} className="flex flex-col items-center justify-center w-full pt-2 pb-1 text-medium-gray dark:text-gray-400 hover:text-primary">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
        <span className="text-xs mt-1">Categories</span>
        </button>

        <NavLink to="/cart" className={navLinkClass}>
    <div className="relative">
        {React.cloneElement(ICONS.shoppingCart, { className: "h-6 w-6" })}
    {cartCount > 0 && (
        <span className="absolute -top-2 -right-2 bg-secondary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {cartCount}
            </span>
    )}
    </div>
    <span className="text-xs mt-1">Cart</span>
        </NavLink>

        <NavLink to="/wishlist" className={navLinkClass}>
    <div className="relative">
        {React.cloneElement(ICONS.heartOutline, { className: "h-6 w-6" })}
    {currentUser && wishlistCount > 0 && (
        <span className="absolute -top-2 -right-2 bg-secondary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {wishlistCount}
            </span>
    )}
    </div>
    <span className="text-xs mt-1">Wishlist</span>
        </NavLink>

        <NavLink to="/profile" className={navLinkClass} onClick={handleProfileClick}>
        {React.cloneElement(ICONS.user, { className: "h-6 w-6" })}
        <span className="text-xs mt-1">Profile</span>
        </NavLink>
        </div>
        </div>
        <CategoryModal isOpen={isCategoryModalOpen} onClose={() => setCategoryModalOpen(false)} />
    {!currentUser && <LoginModal isOpen={isLoginModalOpen} onClose={() => setLoginModalOpen(false)} />}
    </>
    );
    };

    export default BottomNavBar;