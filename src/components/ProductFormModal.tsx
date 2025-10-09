
import React, { useState, useEffect, useMemo } from 'react';
import type { Product, ProductOption, ProductVariant } from '../types';
import ImageUploader from './ImageUploader';
import { ICONS } from '../constants';
import { useToaster } from '../hooks/useToaster';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit: Product | null;
  onSubmit: (formData: Omit<Product, 'id' | 'vendorId'>) => void;
}

const cartesian = <T,>(...a: T[][]): T[][] => a.reduce((acc, val) => acc.flatMap(accItem => val.map(valItem => [...accItem, valItem])), [[]] as T[][]);

const ProductFormModal: React.FC<ProductFormModalProps> = ({ isOpen, onClose, productToEdit, onSubmit }) => {
    const initialState = {
        title: '',
        description: '',
        price: 0,
        stock: 0,
        category: '',
        images: [] as string[],
        options: [] as ProductOption[],
        variants: [] as ProductVariant[],
    };
    
    const [formData, setFormData] = useState(initialState);
    const { addToast } = useToaster();
    
    const categories = [
        'Electronics', "Men's Fashion", "Women's Fashion", 'Home & Kitchen', 'Books', 'Health & Personal Care', 'Groceries & Vegetables', 'Sports & Outdoors', 'Toys & Games', 'Automotive', 'Pet Supplies',
    ];

    useEffect(() => {
        if (isOpen) {
            if (productToEdit) {
                setFormData({
                    title: productToEdit.title,
                    description: productToEdit.description,
                    price: productToEdit.price,
                    stock: productToEdit.stock,
                    category: productToEdit.category,
                    images: productToEdit.images,
                    options: productToEdit.options || [],
                    variants: productToEdit.variants || [],
                });
            } else {
                setFormData(initialState);
            }
        }
    }, [productToEdit, isOpen]);

    useEffect(() => {
        if (!isOpen) return; // Only run when modal is open

        const { options } = formData;
        if (options.length === 0 || options.every(opt => opt.values.length === 0)) {
            setFormData(prev => ({ ...prev, variants: [] }));
            return;
        }

        const optionValueArrays = options.map(opt => opt.values.map(val => ({ name: opt.name, value: val })));
        const permutations = cartesian(...optionValueArrays);
        
        const newVariants: ProductVariant[] = permutations.map((p, index) => {
            /**
             * This logic constructs the `options` map (e.g., { "Color": "Red", "Size": "M" }) for a variant.
             * The type assertion `(p as ...)` is used because TypeScript cannot infer the precise
             * shape of the array returned by the generic `cartesian` helper function.
             * The `reduce` accumulator is explicitly typed to create the correct map structure.
             */
            const optionsMap = (p as { name: string; value: string }[]).reduce((acc, curr) => {
                acc[curr.name] = curr.value;
                return acc;
            }, {} as Record<string, string>);
            
            const existingVariant = formData.variants.find(v => 
                JSON.stringify(v.options) === JSON.stringify(optionsMap)
            );

            return {
                id: existingVariant?.id || `variant_${Date.now()}_${index}`,
                price: existingVariant?.price || formData.price,
                stock: existingVariant?.stock || 0,
                options: optionsMap,
                image: existingVariant?.image,
            };
        });

        setFormData(prev => ({ ...prev, variants: newVariants }));
    }, [formData.options, formData.price]);


    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'price' || name === 'stock' ? parseFloat(value) || 0 : value }));
    };

    const handleImagesChange = (images: string[]) => {
        setFormData(prev => ({ ...prev, images }));
    };

    const handleAddOption = () => {
        setFormData(prev => ({
            ...prev,
            options: [...prev.options, { name: '', values: [] as string[] }]
        }));
    };

    const handleOptionNameChange = (index: number, name: string) => {
        const newOptions = [...formData.options];
        newOptions[index].name = name;
        setFormData(prev => ({ ...prev, options: newOptions }));
    };
    
    const handleOptionValuesChange = (index: number, values: string) => {
        const newOptions = [...formData.options];
        newOptions[index].values = values.split(',').map(v => v.trim()).filter(Boolean);
        setFormData(prev => ({ ...prev, options: newOptions }));
    };
    
    const handleRemoveOption = (index: number) => {
        const newOptions = formData.options.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, options: newOptions }));
    };

    const handleVariantChange = (index: number, field: 'price' | 'stock', value: string | number) => {
        const newVariants = [...formData.variants];
        const variantToUpdate = newVariants[index];
        if (variantToUpdate) {
            variantToUpdate[field] = typeof value === 'string' ? parseFloat(value) || 0 : value;
        }
        setFormData(prev => ({...prev, variants: newVariants}));
    };

     const handleVariantImageChange = (index: number, image: string) => {
        const newVariants = [...formData.variants];
        newVariants[index].image = image;
        setFormData(prev => ({ ...prev, variants: newVariants }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.images.length === 0) {
            addToast('Please upload at least one image.', 'error');
            return;
        }
        if (!formData.category) {
            addToast('Please select a category.', 'error');
            return;
        }

        const totalStock = formData.variants.length > 0
            ? formData.variants.reduce((sum, v) => sum + v.stock, 0)
            : formData.stock;
            
        onSubmit({
            ...formData,
            stock: totalStock,
            // Ensure empty options array isn't submitted
            options: formData.options.filter(opt => opt.name && opt.values.length > 0),
        });
    };
    
    const hasVariants = formData.variants.length > 0;
    const inputClasses = "mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-dark-gray rounded-lg shadow-xl p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-dark-gray dark:text-white">{productToEdit ? 'Edit Product' : 'Add New Product'}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">{ICONS.x}</button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <div>
                            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
                            <input type="text" name="title" id="title" value={formData.title} onChange={handleChange} required className={inputClasses}/>
                        </div>
                         <div>
                            <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
                            <select name="category" id="category" value={formData.category} onChange={handleChange} required className={inputClasses}>
                                <option value="" disabled>Select a category</option>
                                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                        <textarea name="description" id="description" value={formData.description} onChange={handleChange} required rows={3} className={inputClasses}/>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Base Price</label>
                            <input type="number" name="price" id="price" value={formData.price} onChange={handleChange} required min="0" step="0.01" className={inputClasses}/>
                        </div>
                        <div>
                            <label htmlFor="stock" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Total Stock</label>
                            <input type="number" name="stock" id="stock" value={formData.stock} onChange={handleChange} required min="0" className={`${inputClasses} disabled:bg-gray-100 dark:disabled:bg-gray-800`} disabled={hasVariants} title={hasVariants ? "Stock is auto-calculated from variants" : ""} />
                        </div>
                    </div>

                    <ImageUploader initialImages={formData.images} onImagesChange={handleImagesChange} />
                    
                    {/* Variants Section */}
                    <div className="space-y-4 p-4 border dark:border-gray-700 rounded-md">
                        <h3 className="text-lg font-medium text-dark-gray dark:text-white">Product Variants</h3>
                        {formData.options.map((option, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <input type="text" placeholder="Option Name (e.g. Size)" value={option.name} onChange={(e) => handleOptionNameChange(index, e.target.value)} className="w-1/3 border border-gray-300 rounded-md py-2 px-3 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                                <input type="text" placeholder="Values, comma-separated (e.g. S,M,L)" value={option.values.join(',')} onChange={(e) => handleOptionValuesChange(index, e.target.value)} className="flex-grow border border-gray-300 rounded-md py-2 px-3 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                                <button type="button" onClick={() => handleRemoveOption(index)} className="text-red-500 hover:text-red-700 p-2">{ICONS.trash}</button>
                            </div>
                        ))}
                        <button type="button" onClick={handleAddOption} className="text-sm bg-gray-200 text-gray-800 font-bold py-1 px-3 rounded hover:bg-gray-300 transition-colors dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-200">Add Option</button>
                    
                        {hasVariants && (
                            <div className="mt-4 max-h-60 overflow-y-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                                    <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                                        <tr>
                                            <th className="px-4 py-2 text-left font-medium text-gray-500 dark:text-gray-300">Variant</th>
                                            <th className="px-4 py-2 text-left font-medium text-gray-500 dark:text-gray-300">Price</th>
                                            <th className="px-4 py-2 text-left font-medium text-gray-500 dark:text-gray-300">Stock</th>
                                            <th className="px-4 py-2 text-left font-medium text-gray-500 dark:text-gray-300">Image</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {formData.variants.map((variant, index) => (
                                            <tr key={variant.id}>
                                                <td className="px-4 py-2 whitespace-nowrap font-medium dark:text-gray-300">{Object.values(variant.options).join(' / ')}</td>
                                                <td className="px-4 py-2">
                                                    <input type="number" value={variant.price} onChange={e => handleVariantChange(index, 'price', e.target.value)} min="0" step="0.01" className="w-24 border border-gray-300 rounded-md py-1 px-2 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                                </td>
                                                <td className="px-4 py-2">
                                                     <input type="number" value={variant.stock} onChange={e => handleVariantChange(index, 'stock', e.target.value)} min="0" className="w-20 border border-gray-300 rounded-md py-1 px-2 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                                </td>
                                                <td className="px-4 py-2">
                                                     <select value={variant.image || ''} onChange={e => handleVariantImageChange(index, e.target.value)} className="w-28 border border-gray-300 rounded-md py-1 px-2 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white" disabled={formData.images.length === 0}>
                                                        <option value="">Default</option>
                                                        {formData.images.map((img, imgIndex) => (
                                                            <option key={imgIndex} value={img}>Image {imgIndex + 1}</option>
                                                        ))}
                                                     </select>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="pt-4 flex justify-end space-x-3">
                        <button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded hover:bg-gray-300 transition-colors dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-200">Cancel</button>
                        <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded transition-colors">{productToEdit ? 'Save Changes' : 'Add Product'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductFormModal;