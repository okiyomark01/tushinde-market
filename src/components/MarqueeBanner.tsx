import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useData } from '../hooks/useData';
import { Link } from 'react-router-dom';
import Spinner from './Spinner';
import type { Product, VendorPromoContent } from '../types';

const SLIDE_INTERVAL = 5000;

type Slide =
    | { type: 'product'; data: Product }
    | { type: 'video'; data: VendorPromoContent };

const MarqueeBanner: React.FC = () => {
    const { products, vendorPromoContent } = useData();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [imageLoaded, setImageLoaded] = useState<Record<string, boolean>>({});
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const slides: Slide[] = useMemo(() => {
        const featuredProducts = products.slice(0, 4);
        const s: Slide[] = [];
        if (vendorPromoContent) {
            s.push({
                type: 'video',
                data: vendorPromoContent
            });
        }
        s.push(...featuredProducts.map((product): Slide => ({ type: 'product', data: product })));
        return s;
    }, [products, vendorPromoContent]);

    // Preload product images
    useEffect(() => {
        slides.forEach((slide) => {
            if (slide.type === 'product') {
                const product = slide.data;
                if (!imageLoaded[product.id]) {
                    const img = new Image();
                    img.src = product.images?.[0] || `https://picsum.photos/seed/${product.id}/800/400`;
                    img.onload = () => {
                        setImageLoaded(prev => ({ ...prev, [product.id]: true }));
                    };
                    img.onerror = () => {
                        console.error(`Failed to load image for product: ${product.title}`);
                        // Mark as loaded to avoid infinite spinner
                        setImageLoaded(prev => ({ ...prev, [product.id]: true }));
                    };
                }
            }
        });
    }, [slides]);

    const nextSlide = useCallback(() => {
        setCurrentIndex((prevIndex) => (prevIndex === slides.length - 1 ? 0 : prevIndex + 1));
    }, [slides.length]);

    useEffect(() => {
        if (slides.length > 1) {
            timeoutRef.current = setTimeout(nextSlide, SLIDE_INTERVAL);
        }
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [currentIndex, nextSlide, slides.length]);

    const handleMouseEnter = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };

    const handleMouseLeave = () => {
        if (slides.length > 1) {
            timeoutRef.current = setTimeout(nextSlide, SLIDE_INTERVAL);
        }
    };

    const goToSlide = (slideIndex: number) => {
        setCurrentIndex(slideIndex);
    };

    if (slides.length === 0) {
        return null;
    }

    return (
        <div
            className="h-80 w-full m-auto relative group rounded-lg overflow-hidden shadow-lg bg-light-gray dark:bg-gray-800"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <div
                className="flex h-full transition-transform duration-700 ease-in-out"
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
                {slides.map((slide) => (
                    <div key={slide.data.id} className="w-full h-full flex-shrink-0 relative">
                        {slide.type === 'product' ? (
                            <Link to={`/product/${slide.data.id}`} className="w-full h-full block">
                                {imageLoaded[slide.data.id] ? (
                                    <div
                                        className="w-full h-full bg-center bg-cover animate-fade-in"
                                        style={{ backgroundImage: `url(${slide.data.images?.[0] || `https://picsum.photos/seed/${slide.data.id}/800/400`})` }}
                                    />
                                ) : (
                                    <div className="w-full h-full bg-light-gray dark:bg-gray-700 flex items-center justify-center">
                                        <Spinner size="lg" />
                                    </div>
                                )}
                                <div className="absolute inset-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center text-white p-4">
                                    <div className="text-center">
                                        <p className="text-lg font-semibold bg-primary-hover px-3 py-1 rounded-full inline-block mb-3">{slide.data.category}</p>
                                        <h2 className="text-4xl font-bold mb-2">{slide.data.title}</h2>
                                        <p className="text-2xl mb-4">Ksh {slide.data.price.toFixed(2)}</p>
                                        <span className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-hover transition-colors">
                                            Shop Now
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ) : (
                            <div className="w-full h-full">
                                <video
                                    key={slide.data.videoUrl} // Add key to force re-render on URL change
                                    src={slide.data.videoUrl}
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center text-white p-4">
                                    <div className="text-center">
                                        <h2 className="text-4xl font-bold mb-2">{slide.data.title}</h2>
                                        <p className="text-xl mb-4">{slide.data.description}</p>
                                        <Link to={slide.data.link} className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-hover transition-colors inline-block z-10 relative">
                                            {slide.data.cta}
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Navigation Dots */}
            <div className="flex top-4 justify-center py-2 absolute bottom-4 left-1/2 -translate-x-1/2">
                {slides.map((slide, slideIndex: number) => (
                    <div
                        key={slide.data.id}
                        onClick={(e) => { e.stopPropagation(); goToSlide(slideIndex); }}
                        className={`h-3 w-3 rounded-full cursor-pointer mx-1 transition-all duration-300 ${currentIndex === slideIndex ? 'bg-white w-6' : 'bg-white/50'}`}
                    />
                ))}
            </div>
        </div>
    );
};

export default MarqueeBanner;