
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Role } from '../types';
import { useToaster } from '../hooks/useToaster';
import Spinner from '../components/Spinner';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
};

const RegistrationPage: React.FC = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [role, setRole] = useState<Role>(Role.CUSTOMER);
    const [businessName, setBusinessName] = useState('');
    const [description, setDescription] = useState('');
    const [logo, setLogo] = useState('');
    const [error, setError] = useState('');
    const [isRegistering, setIsRegistering] = useState(false);

    const { register } = useAuth();
    const { addToast } = useToaster();
    const navigate = useNavigate();

    const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const base64 = await fileToBase64(file);
                setLogo(base64);
            } catch (error) {
                console.error("Error converting file to base64", error);
                addToast("Could not upload image, please try another one.", "error");
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setIsRegistering(true);

        const registrationData = {
            name,
            email,
            password,
            role,
            ...(role === Role.VENDOR && { businessName, description, logo })
        };

        const success = await register(registrationData);
        
        setIsRegistering(false);

        if (success) {
            addToast('Registration successful! Welcome!', 'success');
            if (role === Role.VENDOR) {
                // Navigate to vendor page to see pending status
                navigate('/vendor');
            } else {
                navigate('/');
            }
        } else {
            // Error is handled by register function's toast, but set a local one as fallback
            setError('An account with this email already exists.');
        }
    };

    return (
        <div className="max-w-md mx-auto bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg animate-fade-in">
            <h1 className="text-3xl font-bold text-dark-gray dark:text-white mb-6 text-center">Create an Account</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Role Selector */}
                <div className="flex justify-center gap-4 mb-6">
                    <button type="button" onClick={() => setRole(Role.CUSTOMER)} className={`px-6 py-2 rounded-full font-semibold transition-all ${role === Role.CUSTOMER ? 'bg-primary text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}>
                        I'm a Customer
                    </button>
                    <button type="button" onClick={() => setRole(Role.VENDOR)} className={`px-6 py-2 rounded-full font-semibold transition-all ${role === Role.VENDOR ? 'bg-primary text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}>
                        I'm a Vendor
                    </button>
                </div>

                {/* Common Fields */}
                <div>
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="name">Full Name</label>
                    <input type="text" id="name" value={name} onChange={e => setName(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                </div>
                <div>
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="email">Email Address</label>
                    <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                </div>
                <div>
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="password">Password</label>
                    <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                </div>
                <div>
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="confirmPassword">Confirm Password</label>
                    <input type="password" id="confirmPassword" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                </div>

                {/* Vendor Fields */}
                {role === Role.VENDOR && (
                    <div className="space-y-4 border-t dark:border-gray-700 pt-4 mt-4 animate-fade-in">
                        <h3 className="text-lg font-semibold text-dark-gray dark:text-white">Vendor Information</h3>
                        <div>
                            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="businessName">Business Name</label>
                            <input type="text" id="businessName" value={businessName} onChange={e => setBusinessName(e.target.value)} required className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                        </div>
                        <div>
                            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="description">Business Description</label>
                            <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} required rows={3} className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-900 bg-white leading-tight focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:border-gray-600 dark:text-white"></textarea>
                        </div>
                        <div>
                            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
                                Business Logo
                            </label>
                            <div className="mt-1 flex items-center gap-4">
                                <span className="inline-block h-20 w-20 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                                    {logo ? (
                                        <img src={logo} alt="Logo Preview" className="h-full w-full object-cover" />
                                    ) : (
                                        <svg className="h-full w-full text-gray-300 dark:text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M24 20.993V24H0v-2.993A2 2 0 002 18h20a2 2 0 002 2.993zM8 11a4 4 0 110-8 4 4 0 010 8zm8 0a4 4 0 110-8 4 4 0 010 8z" />
                                        </svg>
                                    )}
                                </span>
                                <input 
                                    type="file" 
                                    accept="image/*"
                                    onChange={handleLogoChange}
                                    id="logo-upload"
                                    className="hidden"
                                />
                                <label htmlFor="logo-upload" className="cursor-pointer bg-white dark:bg-gray-700 py-2 px-3 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm leading-4 font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                                    Upload Logo
                                </label>
                            </div>
                        </div>
                    </div>
                )}
                
                {error && <p className="text-red-500 text-xs text-center font-medium">{error}</p>}

                <div className="pt-2">
                    <button type="submit" disabled={isRegistering} className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-4 rounded focus:outline-none focus:shadow-outline transition-colors flex justify-center items-center h-12 disabled:bg-primary-hover/50">
                        {isRegistering ? <Spinner size="sm" color="border-white" /> : 'Register'}
                    </button>
                </div>
            </form>
             <p className="text-center text-sm text-gray-600 dark:text-gray-400 mt-6">
                Already have an account?{' '}
                <Link to="/" className="font-medium text-primary hover:text-primary-hover">
                    Login
                </Link>
            </p>
        </div>
    );
};
export default RegistrationPage;