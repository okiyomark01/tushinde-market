import React from 'react';
import { Link } from 'react-router-dom';
import { ICONS } from '../constants';

const ForgotPasswordPage: React.FC = () => {
    return (
        <div className="max-w-md mx-auto bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg animate-fade-in text-center">
            <h1 className="text-3xl font-bold text-dark-gray dark:text-white mb-4">Forgot Password</h1>
            <p className="text-medium-gray dark:text-gray-300 mb-6">
                This feature is currently under construction.
            </p>
            <p className="text-medium-gray dark:text-gray-300 mb-8">
                For demonstration purposes, the password for all mock users is: <strong className="font-mono bg-light-gray dark:bg-gray-700 dark:text-gray-200 p-1 rounded">password123</strong>
            </p>
            <Link
                to="/"
                className="inline-flex items-center bg-primary text-white font-bold py-2 px-4 rounded hover:bg-primary-hover transition-colors"
            >
                <span className="mr-2">{ICONS.arrowLeft}</span>
                <span>Back to Home</span>
            </Link>
        </div>
    );
};

export default ForgotPasswordPage;