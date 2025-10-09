
import React, { useState } from 'react';
import { ICONS } from '../constants';

interface StarRatingProps {
  rating: number;
  setRating?: (rating: number) => void;
  size?: string;
  className?: string;
}

const StarRating: React.FC<StarRatingProps> = ({ rating, setRating, size = 'h-5 w-5', className = '' }) => {
  const [hoverRating, setHoverRating] = useState(0);

  const isInteractive = !!setRating;

  return (
    <div 
        className={`flex items-center ${isInteractive ? 'cursor-pointer' : ''} ${className}`}
        onMouseLeave={isInteractive ? () => setHoverRating(0) : undefined}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <div
          key={star}
          onMouseEnter={isInteractive ? () => setHoverRating(star) : undefined}
          onClick={isInteractive ? () => setRating(star) : undefined}
          className={`${size} ${star <= (hoverRating || rating) ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'} transition-colors`}
        >
          {ICONS.star}
        </div>
      ))}
    </div>
  );
};

export default StarRating;