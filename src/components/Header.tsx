
import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import LoginModal from './LoginModal';
import { ICONS } from '../constants';

const Header: React.FC = () => {
  const { currentUser, logout, isAdmin, isVendor } = useAuth();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [isUserMenuOpen, setUserMenuOpen] = useState(false);
  const [isCategoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const navigate = useNavigate();

  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target as Node)) {
        setCategoryMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
      isActive ? 'bg-primary text-white' : 'text-white hover:bg-primary-hover hover:text-white'
    }`;
  
  const categories = [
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

  return (
    <>
      <header className="bg-dark-gray shadow-md sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center text-white text-xl font-bold cursor-pointer">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                      <g>
                          <circle cx="50" cy="50" r="48" stroke="white" strokeWidth="4" fill="transparent" />
                          <text x="28" y="62" fontFamily="Arial, sans-serif" fontSize="40" fontWeight="bold" fill="white">T</text>
                          <text x="52" y="62" fontFamily="Arial, sans-serif" fontSize="40" fontWeight="bold" fill="white">U</text>
                      </g>
                  </svg>
                </div>
                <span className="ml-2">Tushinde Market</span>
              </Link>
              <nav className="hidden md:flex items-baseline ml-10 space-x-4">
                <NavLink to="/" className={navLinkClass}>
                  Home
                </NavLink>
                <div className="relative" ref={categoryMenuRef}>
                    <button 
                        onClick={() => setCategoryMenuOpen(prev => !prev)}
                        className="text-white hover:bg-primary-hover hover:text-white px-3 py-2 rounded-md text-sm font-medium flex items-center"
                    >
                        Categories {ICONS.chevronDown}
                    </button>
                    {isCategoryMenuOpen && (
                         <div 
                            className="absolute left-0 mt-2 w-56 bg-white rounded-md shadow-lg py-1 z-50 animate-fade-in"
                         >
                            {categories.map(category => (
                                <NavLink
                                    key={category}
                                    to={`/category/${encodeURIComponent(category)}`}
                                    onClick={() => setCategoryMenuOpen(false)}
                                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                    {category}
                                </NavLink>
                            ))}
                         </div>
                    )}
                </div>
                {isAdmin && <NavLink to="/admin" className={navLinkClass}>Admin</NavLink>}
                {isVendor && <NavLink to="/vendor" className={navLinkClass}>Vendor Dashboard</NavLink>}
              </nav>
            </div>
            <div className="flex items-center space-x-4">
               {currentUser && (
                <NavLink to="/wishlist" className="relative text-white hover:text-primary-hover transition-colors" title="My Wishlist">
                  {ICONS.heartOutline}
                  {wishlistCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-secondary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {wishlistCount}
                    </span>
                  )}
                </NavLink>
              )}
              <NavLink to="/cart" className="relative text-white hover:text-primary-hover transition-colors">
                {ICONS.shoppingCart}
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-secondary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </NavLink>
              <div className="relative" ref={userMenuRef}>
                {currentUser ? (
                  <button onClick={() => setUserMenuOpen(!isUserMenuOpen)} className="flex items-center text-white focus:outline-none">
                    {ICONS.user}
                    <span className="ml-2 hidden sm:inline">{currentUser.name}</span>
                    {ICONS.chevronDown}
                  </button>
                ) : (
                  <button onClick={() => setLoginModalOpen(true)} className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-hover transition-colors text-sm font-medium">
                    Login
                  </button>
                )}
                {isUserMenuOpen && currentUser && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 animate-fade-in">
                    <div className="px-4 py-2 text-sm text-gray-700 border-b">
                      Signed in as <br/> <strong className="font-medium">{currentUser.email}</strong>
                    </div>
                    <NavLink to="/profile" onClick={()=> setUserMenuOpen(false)} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                        <span className="mr-2">{React.cloneElement(ICONS.user, { className: "h-5 w-5" })}</span> My Profile
                    </NavLink>
                    { isAdmin && <NavLink to="/admin" onClick={()=> setUserMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Admin Dashboard</NavLink> }
                    { isVendor && <NavLink to="/vendor" onClick={()=> setUserMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Vendor Dashboard</NavLink> }
                    <button onClick={handleLogout} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                      {ICONS.logout} Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </>
  );
};

export default Header;
