
import React, { useState, useCallback, useEffect } from 'react';
import { ICONS } from '../constants';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

interface ImageUploaderProps {
  initialImages?: string[];
  onImagesChange: (images: string[]) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ initialImages = [], onImagesChange }) => {
  const [images, setImages] = useState<string[]>(initialImages);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    // Sync initial images from props
    setImages(initialImages);
  }, [initialImages]);

  useEffect(() => {
    onImagesChange(images);
  }, [images, onImagesChange]);

  const handleFileSelect = async (files: FileList | null) => {
    if (files && files.length > 0) {
      const fileArray = Array.from(files);
      const base64Promises = fileArray.map(file => fileToBase64(file));
      try {
        const base64Images = await Promise.all(base64Promises);
        setImages(prev => [...prev, ...base64Images]);
      } catch (error) {
        console.error("Error converting files to base64", error);
        // Consider adding a user-facing toast notification here
      }
    }
  };

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  }, []);

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };
  
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Product Images</label>
      <div 
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${isDragging ? 'border-primary bg-indigo-50 dark:bg-indigo-900/20' : 'border-gray-300 dark:border-gray-600'}`}
      >
        <div className="flex justify-center text-gray-400 mb-2">{ICONS.upload}</div>
        <p className="text-sm text-gray-600 dark:text-gray-400">Drag & drop images here, or</p>
        <label htmlFor="file-upload" className="text-primary hover:text-primary-hover font-medium cursor-pointer">
          click to browse
        </label>
        <input id="file-upload" type="file" multiple accept="image/*" className="hidden" onChange={e => handleFileSelect(e.target.files)} />
        <p className="text-xs text-gray-400 mt-1">PNG, JPG, GIF up to 10MB</p>
      </div>

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
          {images.map((imgSrc, index) => (
            <div key={index} className="relative group aspect-square">
              <img src={imgSrc} alt={`preview ${index}`} className="w-full h-full object-cover rounded-md" />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all duration-200 transform hover:scale-110"
                aria-label="Remove image"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;