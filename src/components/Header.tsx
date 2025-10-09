import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import LoginModal from './LoginModal';
import { ICONS } from '../constants';
import type { Product } from '../types';
import ThemeToggle from './ThemeToggle';
import { useData } from '../hooks/useData';

const Header: React.FC = () => {
  const { currentUser, logout, isAdmin, isVendor } = useAuth();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { products } = useData();
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [isUserMenuOpen, setUserMenuOpen] = useState(false);
  const [isCategoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<{ products: Product[]; categories: string[] }>({ products: [], categories: [] });
  const [isSuggestionsVisible, setSuggestionsVisible] = useState(false);
  const navigate = useNavigate();

  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => [
    'Electronics', "Men's Fashion", "Women's Fashion", 'Home & Kitchen', 'Books',
    'Health & Personal Care', 'Groceries & Vegetables', 'Sports & Outdoors',
    'Toys & Games', 'Automotive', 'Pet Supplies',
  ], []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (headerRef.current && headerRef.current.contains(target)) {
        return;
      }
      closeAllMenus();
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleClickOutsideSearch = (event: MouseEvent) => {
        if (
            desktopSearchRef.current && !desktopSearchRef.current.contains(event.target as Node) &&
            (!mobileSearchRef.current || !mobileSearchRef.current.contains(event.target as Node))
        ) {
            setSuggestionsVisible(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutsideSearch);
    return () => document.removeEventListener('mousedown', handleClickOutsideSearch);
  }, []);

  useEffect(() => {
    if (searchTerm.trim().length < 2) {
        setSuggestions({ products: [], categories: [] });
        setSuggestionsVisible(false);
        return;
    }

    const handler = setTimeout(() => {
        const lowerCaseQuery = searchTerm.toLowerCase();
        
        const matchingProducts = products
            .filter(p => p.title.toLowerCase().includes(lowerCaseQuery))
            .slice(0, 5);

        const matchingCategories = categories
            .filter(c => c.toLowerCase().includes(lowerCaseQuery))
            .slice(0, 3);
        
        const hasMatches = matchingProducts.length > 0 || matchingCategories.length > 0;
        setSuggestions({ products: matchingProducts, categories: matchingCategories });
        setSuggestionsVisible(hasMatches);

    }, 300);

    return () => clearTimeout(handler);
  }, [searchTerm, products, categories]);
  
  const closeAllMenus = () => {
    setCategoryMenuOpen(false);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    setSuggestionsVisible(false);
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestionsVisible(false);
    if (searchTerm.trim()) {
      closeAllMenus();
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
    }
  };

  const handleSuggestionClick = () => {
    setSuggestionsVisible(false);
    setSearchTerm('');
    closeAllMenus();
  };

  const handleLogout = () => {
    logout();
    closeAllMenus();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
      isActive ? 'bg-primary text-white' : 'text-white hover:bg-primary-hover hover:text-white'
    }`;
  
  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block px-3 py-2 rounded-md text-base font-medium ${
      isActive ? 'bg-primary text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
    }`;

  const highlightMatch = (text: string, query: string) => {
    if (!query) return <span>{text}</span>;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
        <span>
            {parts.map((part, index) =>
                part.toLowerCase() === query.toLowerCase() ? (
                    <strong key={index} className="font-bold text-primary dark:text-secondary">{part}</strong>
                ) : (
                    part
                )
            )}
        </span>
    );
  };

  const renderSuggestionsBox = (isMobile = false) => {
      const hasProducts = suggestions.products.length > 0;
      const hasCategories = suggestions.categories.length > 0;
      const hasResults = hasProducts || hasCategories;

      if (!isSuggestionsVisible || searchTerm.trim().length < 2) return null;

      return (
          <div className={`absolute ${isMobile ? 'top-full' : 'top-12'} left-0 right-0 w-full bg-white dark:bg-gray-700 rounded-b-lg shadow-lg z-50 overflow-hidden max-h-96 overflow-y-auto animate-fade-in`}>
              {hasResults ? (
                  <>
                      {hasCategories && (
                          <div>
                              <h3 className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Categories</h3>
                              <ul>
                                  {suggestions.categories.map(category => (
                                      <li key={category}>
                                          <Link to={`/category/${encodeURIComponent(category)}`} onClick={handleSuggestionClick} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                                              {highlightMatch(category, searchTerm)}
                                          </Link>
                                      </li>
                                  ))}
                              </ul>
                          </div>
                      )}
                      {hasProducts && (
                          <div>
                              <h3 className={`px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase ${hasCategories ? 'border-t dark:border-gray-600' : ''}`}>Products</h3>
                              <ul>
                                  {suggestions.products.map(product => (
                                      <li key={product.id}>
                                          <Link to={`/product/${product.id}`} onClick={handleSuggestionClick} className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                                              <img src={product.images[0] || `https://picsum.photos/seed/${product.id}/100/100`} alt={product.title} className="w-10 h-10 object-cover rounded flex-shrink-0" />
                                              <span className="flex-grow truncate">{highlightMatch(product.title, searchTerm)}</span>
                                              <span className="font-semibold text-xs text-gray-600 dark:text-gray-300">Ksh {product.price.toFixed(2)}</span>
                                          </Link>
                                      </li>
                                  ))}
                              </ul>
                          </div>
                      )}
                  </>
              ) : (
                  <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      No results found for "{searchTerm}"
                  </div>
              )}
          </div>
      );
  };
  

  return (
    <>
      <header ref={headerRef} className="bg-dark-gray dark:bg-gray-800 shadow-md sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link to="/" onClick={closeAllMenus} className="flex items-center text-white text-xl font-bold cursor-pointer">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                      <g>
                          <circle cx="50" cy="50" r="48" stroke="white" strokeWidth="4" fill="transparent" />
                          <text x="28" y="62" fontFamily="Arial, sans-serif" fontSize="40" fontWeight="bold" fill="white">T</text>
                          <text x="52" y="62" fontFamily="Arial, sans-serif" fontSize="40" fontWeight="bold" fill="white">U</text>
                      </g>
                  </svg>
                </div>
                <span className="ml-2 hidden sm:inline">Tushinde Market</span>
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
                        Categories {React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.chevronDown, { className: `h-5 w-5 ml-1 transition-transform duration-200 ${isCategoryMenuOpen ? 'rotate-180' : ''}`})}
                    </button>
                    {isCategoryMenuOpen && (
                         <div 
                            className="absolute left-0 mt-2 w-56 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 z-50 animate-fade-in"
                         >
                            {categories.map(category => (
                                <NavLink
                                    key={category}
                                    to={`/category/${encodeURIComponent(category)}`}
                                    onClick={() => setCategoryMenuOpen(false)}
                                    className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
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
            
            <div ref={desktopSearchRef} className="hidden md:flex flex-1 items-center justify-center px-4 lg:px-8 relative">
              <form onSubmit={handleSearch} className="w-full max-w-md">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    {React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.search, { className: "h-5 w-5 text-gray-400" })}
                  </span>
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => { if (searchTerm.trim().length >=2) setSuggestionsVisible(true); }}
                    placeholder="Search products & categories..."
                    className={`w-full py-2 pl-10 pr-4 text-sm text-white bg-gray-700 border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-primary-hover focus:border-transparent placeholder-gray-400 ${isSuggestionsVisible ? 'rounded-b-none' : ''}`}
                    autoComplete="off"
                  />
                </div>
              </form>
              {renderSuggestionsBox()}
            </div>

            <div className="flex items-center space-x-2 sm:space-x-4">
               <ThemeToggle />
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
              <div className="hidden md:block relative" ref={userMenuRef}>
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
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 z-50 animate-fade-in">
                    <div className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 border-b dark:border-gray-600">
                      Signed in as <br/> <strong className="font-medium dark:text-white">{currentUser.email}</strong>
                    </div>
                    <NavLink to="/profile" onClick={()=> setUserMenuOpen(false)} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                        <span className="mr-2">{React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.user, { className: "h-5 w-5" })}</span> My Profile
                    </NavLink>
                    { isAdmin && <NavLink to="/admin" onClick={()=> setUserMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">Admin Dashboard</NavLink> }
                    { isVendor && <NavLink to="/vendor" onClick={()=> setUserMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">Vendor Dashboard</NavLink> }
                    <button onClick={handleLogout} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                      {ICONS.logout} Logout
                    </button>
                  </div>
                )}
              </div>
               <div className="md:hidden">
                    <button onClick={() => setMobileMenuOpen(prev => !prev)} className="text-white p-2 rounded-md hover:bg-gray-700">
                        {isMobileMenuOpen ? ICONS.x : ICONS.menu}
                    </button>
                </div>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <div ref={mobileMenuRef} className={`md:hidden ${isMobileMenuOpen ? 'block' : 'hidden'} absolute top-full left-0 w-full bg-dark-gray dark:bg-gray-800 z-30 animate-fade-in`}>
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                <div ref={mobileSearchRef} className="relative">
                  <form onSubmit={handleSearch} className="px-1 mb-2">
                    <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                            {React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.search, { className: "h-5 w-5 text-gray-400" })}
                        </span>
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onFocus={() => { if (searchTerm.trim().length >=2) setSuggestionsVisible(true); }}
                            placeholder="Search..."
                            className={`w-full py-2 pl-10 pr-4 text-sm text-white bg-gray-900 border border-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-hover focus:border-transparent placeholder-gray-400 ${isSuggestionsVisible ? 'rounded-b-none' : ''}`}
                            autoComplete="off"
                        />
                    </div>
                  </form>
                  {renderSuggestionsBox(true)}
                </div>
                <NavLink to="/" onClick={closeAllMenus} className={mobileNavLinkClass}>Home</NavLink>
                {isAdmin && <NavLink to="/admin" onClick={closeAllMenus} className={mobileNavLinkClass}>Admin</NavLink>}
                {isVendor && <NavLink to="/vendor" onClick={closeAllMenus} className={mobileNavLinkClass}>Vendor Dashboard</NavLink>}
                <div className="border-t border-gray-700 pt-4 mt-4">
                  {currentUser ? (
                     <>
                        <div className="flex items-center px-5 mb-3">
                          <div className="flex-shrink-0">
                             {React.cloneElement<React.SVGProps<SVGSVGElement>>(ICONS.user, {className: "h-10 w-10 rounded-full text-white"})}
                          </div>
                          <div className="ml-3">
                            <div className="text-base font-medium leading-none text-white">{currentUser.name}</div>
                            <div className="text-sm font-medium leading-none text-gray-400">{currentUser.email}</div>
                          </div>
                        </div>
                        <div className="space-y-1">
                            <NavLink to="/profile" onClick={closeAllMenus} className={mobileNavLinkClass}>My Profile</NavLink>
                             <button onClick={handleLogout} className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white">
                              Logout
                            </button>
                        </div>
                     </>
                  ) : (
                      <button onClick={() => { setLoginModalOpen(true); closeAllMenus(); }} className="w-full text-left bg-primary text-white px-3 py-2 rounded-md text-base font-medium">
                        Login
                      </button>
                  )}
                </div>
            </div>
        </div>
      </header>
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </>
  );
};

export default Header;