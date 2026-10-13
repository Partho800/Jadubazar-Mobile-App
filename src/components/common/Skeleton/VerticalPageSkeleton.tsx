import React from 'react';
import { GrocerySkeleton } from './GrocerySkeleton';
import { EcommerceSkeleton } from './EcommerceSkeleton';
import { FoodDeliverySkeleton } from './FoodDeliverySkeleton';
import { PharmacySkeleton } from './PharmacySkeleton';
import { ServicesSkeleton } from './ServicesSkeleton';

interface VerticalPageSkeletonProps {
  variant?: 'grocery' | 'ecommerce' | 'food' | 'pharmacy' | 'services';
}

export const VerticalPageSkeleton: React.FC<VerticalPageSkeletonProps> = ({ variant = 'ecommerce' }) => {
  switch (variant) {
    case 'grocery':
      return <GrocerySkeleton />;
    case 'food':
      return <FoodDeliverySkeleton />;
    case 'pharmacy':
      return <PharmacySkeleton />;
    case 'services':
      return <ServicesSkeleton />;
    case 'ecommerce':
    default:
      return <EcommerceSkeleton />;
  }
};
