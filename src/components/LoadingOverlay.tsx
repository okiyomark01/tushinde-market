
import React from 'react';
import Spinner from './Spinner';

interface LoadingOverlayProps {
  message?: string;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ message = 'Loading...' }) => {
  return (
    <div className="fixed inset-0 bg-white bg-opacity-75 dark:bg-gray-900 dark:bg-opacity-75 z-[100] flex flex-col items-center justify-center animate-fade-in">
      <Spinner size="lg" />
      <p className="mt-4 text-lg font-semibold text-dark-gray dark:text-light-gray">{message}</p>
    </div>
  );
};

export default LoadingOverlay;