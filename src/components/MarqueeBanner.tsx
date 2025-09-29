import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useData } from '../hooks/useData';
import { Link } from 'react-router-dom';
import Spinner from './Spinner';
import type {Product} from '../types';

const SLIDE_INTERVAL = 2000; // 2 seconds as requested by user

const MarqueeBanner: React.FC = () => {
    const { products } = useData();
    const featuredProducts = products.slice(0, 5); // Feature first 5 products
    const [currentIndex, setCurrentIndex] = useState(0);
    const [imageLoaded, setImageLoaded] = useState<Record<string, boolean>>({});
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Preload images
    useEffect(() => {
        featuredProducts.forEach((product: Product) => {
            if (!imageLoaded[product.id]) {
                const img = new Image();
                img.src = product.images?.[0] || `https://picsum.photos/seed/${product.id}/800/400`;
                img.onload = () => {
                    setImageLoaded(prev => ({ ...prev, [product.id]: true }));
                };
                // Handle error to avoid infinite loading state
                img.onerror = () => {
                    console.error(`Failed to load image for product: ${product.title}`);
                    setImageLoaded(prev => ({ ...prev, [product.id]: true }));
                };
            }
        });
    }, [featuredProducts, imageLoaded]);

    const nextSlide = useCallback(() => {
        setCurrentIndex((prevIndex) => (prevIndex === featuredProducts.length - 1 ? 0 : prevIndex + 1));
    }, [featuredProducts.length]);

    useEffect(() => {
        if (featuredProducts.length > 1) {
            timeoutRef.current = setTimeout(nextSlide, SLIDE_INTERVAL);
        }
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [currentIndex, nextSlide, featuredProducts.length]);

    const handleMouseEnter = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };

    const handleMouseLeave = () => {
        if (featuredProducts.length > 1) {
            timeoutRef.current = setTimeout(nextSlide, SLIDE_INTERVAL);
        }
    };

    const goToSlide = (slideIndex: number) => {
        setCurrentIndex(slideIndex);
    };

    if (featuredProducts.length === 0) {
        return null;
    }

    return (
        <div
            className="h-80 w-full m-auto relative group rounded-lg overflow-hidden shadow-lg bg-light-gray"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <div
                className="flex h-full transition-transform duration-700 ease-in-out"
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
                {featuredProducts.map((product: Product) => (
                    <div key={product.id} className="w-full h-full flex-shrink-0 relative">
                        <Link to={`/product/${product.id}`} className="w-full h-full block">
                            {imageLoaded[product.id] ? (
                                <div
                                    className="w-full h-full bg-center bg-cover animate-fade-in"
                                    style={{ backgroundImage: `url(${product.images?.[0] || `https://picsum.photos/seed/${product.id}/800/400`})` }}
                                />
                            ) : (
                                <div className="w-full h-full bg-light-gray flex items-center justify-center">
                                    <Spinner size="lg" />
                                </div>
                            )}

                            <div className="absolute inset-0 w-full h-full bg-black bg-opacity-40 flex items-center justify-center text-white p-4">
                                <div className="text-center">
                                    <p className="text-lg font-semibold bg-primary-hover px-3 py-1 rounded-full inline-block mb-3">{product.category}</p>
                                    <h2 className="text-4xl font-bold mb-2">{product.title}</h2>
                                    <p className="text-2xl mb-4">Ksh {product.price.toFixed(2)}</p>
                                    <span
                                        className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-hover transition-colors"
                                    >
                                        Shop Now
                                    </span>
                                </div>
                            </div>
                        </Link>
                    </div>
                ))}
            </div>

            {/* Navigation Dots */}
            <div className="flex top-4 justify-center py-2 absolute bottom-4 left-1/2 -translate-x-1/2">
                {featuredProducts.map((_: Product, slideIndex: number) => (
                    <div
                        key={slideIndex}
                        onClick={(e) => { e.stopPropagation(); goToSlide(slideIndex); }}
                        className={`h-3 w-3 rounded-full cursor-pointer mx-1 transition-all duration-300 ${currentIndex === slideIndex ? 'bg-white w-6' : 'bg-white/50'}`}
                    />
                ))}
            </div>
        </div>
    );
};

export default MarqueeBanner;