
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ICONS } from '../constants';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('customer@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(email, password)) {
      onClose();
    } else {
      setError('Invalid credentials.');
    }
  };

  const setCredentials = (userType: 'customer' | 'vendor' | 'admin') => {
      switch(userType) {
          case 'customer':
            setEmail('customer@example.com');
            break;
          case 'vendor':
            setEmail('vendor.approved@example.com');
            break;
          case 'admin':
            setEmail('admin@example.com');
            break;
      }
      setPassword('password123');
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-dark-gray">Login</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            {ICONS.x}
          </button>
        </div>
        <div className="mb-4 space-x-2">
            <p className="text-sm text-gray-600 mb-2">Quick login as:</p>
            <button onClick={() => setCredentials('customer')} className="bg-gray-200 text-sm px-3 py-1 rounded hover:bg-gray-300">Customer</button>
            <button onClick={() => setCredentials('vendor')} className="bg-gray-200 text-sm px-3 py-1 rounded hover:bg-gray-300">Vendor</button>
            <button onClick={() => setCredentials('admin')} className="bg-gray-200 text-sm px-3 py-1 rounded hover:bg-gray-300">Admin</button>
        </div>
        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
              Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">
              Password
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white mb-3 leading-tight focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
             {error && <p className="text-red-500 text-xs italic">{error}</p>}
             <p className="text-gray-500 text-xs mt-1">Hint: Use password `password123` for all mock users.</p>
          </div>
          <div className="flex items-center justify-between">
            <Link
                to="/forgot-password"
                onClick={onClose}
                className="inline-block align-baseline font-bold text-sm text-primary hover:text-primary-hover"
            >
                Forgot Password?
            </Link>
            <button
              type="submit"
              className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline transition-colors"
            >
              Sign In
            </button>
          </div>
        </form>
        <div className="text-center pt-6 border-t mt-6">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <Link
              to="/register"
              onClick={onClose}
              className="font-bold text-sm text-primary hover:text-primary-hover"
            >
              Create one now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;
