import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { ICONS } from '../constants';

interface CategoryModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CategoryModal: React.FC<CategoryModalProps> = ({ isOpen, onClose }) => {
    const categories = useMemo(() => [
        'Electronics', "Men's Fashion", "Women's Fashion", 'Home & Kitchen', 'Books',
        'Health & Personal Care', 'Groceries & Vegetables', 'Sports & Outdoors',
        'Toys & Games', 'Automotive', 'Pet Supplies',
    ], []);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex flex-col animate-fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 w-full max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-4 border-b dark:border-gray-700 flex-shrink-0">
                    <h2 className="text-xl font-bold text-dark-gray dark:text-white">All Categories</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
                        {React.cloneElement(ICONS.x, { className: "h-7 w-7" })}
                    </button>
                </div>
                <div className="overflow-y-auto">
                    <ul className="divide-y dark:divide-gray-700">
                        {categories.map(category => (
                            <li key={category}>
                                <NavLink
                                    to={`/category/${encodeURIComponent(category)}`}
                                    onClick={onClose}
                                    className="block px-6 py-4 text-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                >
                                    {category}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default CategoryModal;