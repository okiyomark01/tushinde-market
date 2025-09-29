
import { createContext } from 'react';
import {type User, Role, type Vendor } from '../types';

export type RegistrationData = {
    name: string;
    email: string;
    password: string;
    role: Role;
    businessName?: string;
    description?: string;
    logo?: string;
};

export interface AuthContextType {
  currentUser: User | Vendor | null;
  login: (email: string, pass: string) => boolean;
  logout: () => void;
  register: (data: RegistrationData) => Promise<boolean>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isVendor: boolean;
  isCustomer: boolean;
  updateCurrentUser: (updatedData: Partial<User | Vendor>) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
