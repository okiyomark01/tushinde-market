import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ThemeProvider } from './context/ThemeContext';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import WishlistPage from './pages/WishlistPage';
import AdminDashboard from './pages/AdminDashboard';
import VendorDashboard from './pages/VendorDashboard';
import CategoryPage from './pages/CategoryPage';
import UserProfilePage from './pages/UserProfilePage';
import ContactPage from './pages/ContactPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AdminVendorDetailPage from './pages/AdminVendorDetailPage';
import { Toaster } from './components/Toaster';
import { Link } from 'react-router-dom';
import RegistrationPage from './pages/RegistrationPage';
import SearchPage from './pages/SearchPage';
import BottomNavBar from './components/BottomNavBar.tsx';

const App: React.FC = () => {
    return (
        <ThemeProvider>
            <DataProvider>
                <AuthProvider>
                    <CartProvider>
                        <WishlistProvider>
                            <HashRouter>
                                <div className="flex flex-col min-h-screen font-sans text-dark-gray dark:text-light-gray">
                                    <Header />
                                    <main className="flex-grow container mx-auto px-4 py-8 lg:pb-8 pb-20">
                                        <Routes>
                                            <Route path="/" element={<HomePage />} />
                                            <Route path="/search" element={<SearchPage />} />
                                            <Route path="/register" element={<RegistrationPage />} />
                                            <Route path="/product/:productId" element={<ProductDetailPage />} />
                                            <Route path="/category/:categoryName" element={<CategoryPage />} />
                                            <Route path="/cart" element={<CartPage />} />
                                            <Route path="/wishlist" element={<WishlistPage />} />
                                            <Route path="/profile" element={<UserProfilePage />} />
                                            <Route path="/admin" element={<AdminDashboard />} />
                                            <Route path="/admin/vendor/:vendorId" element={<AdminVendorDetailPage />} />
                                            <Route path="/vendor" element={<VendorDashboard />} />
                                            <Route path="/contact" element={<ContactPage />} />
                                            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                                            <Route path="*" element={<Navigate to="/" />} />
                                        </Routes>
                                    </main>
                                    <footer className="bg-dark-gray dark:bg-gray-800 text-white p-4 text-center hidden lg:block">
                                        <p>&copy; 2025 Tushinde Market. All rights reserved. | <Link to="/contact" className="hover:underline">Contact Us</Link></p>
                                    </footer>
                                    <Toaster />
                                    <BottomNavBar />
                                </div>
                            </HashRouter>
                        </WishlistProvider>
                    </CartProvider>
                </AuthProvider>
            </DataProvider>
        </ThemeProvider>
    );
};

export default App;