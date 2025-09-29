
import React, { useState, type ReactNode, useEffect } from 'react';
import {type User, Role, type Vendor, VendorStatus } from '../types';
import { useToaster } from '../hooks/useToaster';
import { useData } from '../hooks/useData';
import { AuthContext, type RegistrationData } from './AuthContextValue';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | Vendor | null>(null);
  const { addToast } = useToaster();
  const { users, addUser } = useData();

  useEffect(() => {
    try {
      const storedUser = sessionStorage.getItem('currentUser');
      if (storedUser) {
        setCurrentUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from session storage", error);
      sessionStorage.removeItem('currentUser');
    }
  }, []);

    const login = (email: string): boolean => {
        // Use dynamic users list from DataContext
        const user = users.find((u: User) => u.email === email && u.password === 'password123');
        if (user) {
            setCurrentUser(user);
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            addToast(`Welcome back, ${user.name}!`, 'success');
            return true;
        }
        addToast('Invalid credentials. Please try again.', 'error');
        return false;
    };


    const register = async (data: RegistrationData): Promise<boolean> => {
    const { name, email, password, role, businessName, description, logo } = data;

    if (users.find((u: { email: string; }) => u.email === email)) {
        addToast('An account with this email already exists.', 'error');
        return false;
    }

    let newUser: User | Vendor;

    if (role === Role.VENDOR) {
        newUser = {
            id: `vendor_${Date.now()}`,
            email,
            password, // In real app, hash this
            role: Role.VENDOR,
            name,
            businessName: businessName || 'New Business',
            logo: logo || `https://picsum.photos/seed/tushinde-default/200`,
            description: description || 'New vendor description.',
            status: VendorStatus.PENDING,
        };
    } else {
        newUser = {
            id: `user_${Date.now()}`,
            email,
            password,
            role: Role.CUSTOMER,
            name,
        };
    }

    addUser(newUser); // Add user to the main data store

    // Directly log in the new user instead of calling login()
    // to avoid state update race conditions.
    setCurrentUser(newUser);
    sessionStorage.setItem('currentUser', JSON.stringify(newUser));
    addToast(`Welcome, ${newUser.name}!`, 'success');
    return true;
  };


  const logout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('currentUser');
    addToast('You have been successfully logged out.', 'info');
  };

  const updateCurrentUser = (updatedData: Partial<User | Vendor>) => {
    if (currentUser) {
      const updatedUser = { ...currentUser, ...updatedData };
      setCurrentUser(updatedUser);
      sessionStorage.setItem('currentUser', JSON.stringify(updatedUser));
    }
  };

  const isAuthenticated = !!currentUser;
  const isAdmin = currentUser?.role === Role.ADMIN;
  const isVendor = currentUser?.role === Role.VENDOR;
  const isCustomer = currentUser?.role === Role.CUSTOMER;

  return (
    <AuthContext.Provider value={{ currentUser, login, logout, register, isAuthenticated, isAdmin, isVendor, isCustomer, updateCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
};
