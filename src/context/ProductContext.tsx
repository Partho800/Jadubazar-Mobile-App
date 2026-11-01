import React, { createContext, useContext, useState, ReactNode } from 'react';
import { retailService } from '../api/services/retail.service';

export interface ProductData {
  id: string;
  title: string;
  brand?: string;
  category?: string;
  image?: any;
  imageUrl?: string;
  price: string;
  oldPrice?: string;
  rating?: number;
  reviewsCount?: number;
  discount?: string;
  discountBadge?: string;
  description?: string;
  weight?: string;
  status?: string;
  sizes?: { label: string; price: string; oldPrice?: string }[];
}

interface ProductContextType {
  selectedProduct: ProductData | null;
  openProductDetails: (product?: Partial<ProductData>) => void;
  closeProductDetails: () => void;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const DEFAULT_IPHONE_PRODUCT: ProductData = {
  id: '',
  title: '',
  brand: '',
  category: '',
  imageUrl: '',
  price: '৳0',
  description: '',
  status: 'In Stock',
  sizes: [],
};

export const ProductProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedProduct, setSelectedProduct] = useState<ProductData | null>(null);

  const openProductDetails = (product?: Partial<ProductData>) => {
    if (!product) return;

    const safeBrand =
      typeof product.brand === 'object' && product.brand !== null
        ? (product.brand as any).name || (product.brand as any).title || ''
        : String(product.brand || '');

    const safeCategory =
      typeof product.category === 'object' && product.category !== null
        ? (product.category as any).name || (product.category as any).title || ''
        : String(product.category || '');

    const fullProduct: ProductData = {
      id: String(product.id || ''),
      title: product.title || (product as any)?.name || '',
      brand: safeBrand,
      category: safeCategory,
      image: product.image,
      imageUrl: product.imageUrl || (typeof product.image === 'string' ? product.image : ''),
      price: product.price || '',
      oldPrice: product.oldPrice || '',
      rating: typeof product.rating === 'number' ? product.rating : undefined,
      reviewsCount: typeof product.reviewsCount === 'number' ? product.reviewsCount : undefined,
      discountBadge: product.discountBadge || product.discount || '',
      description: product.description || '',
      weight: product.weight || '',
      status: product.status || ((product as any)?.outOfStock ? 'Out of Stock' : 'In Stock'),
      sizes: Array.isArray(product.sizes) ? product.sizes : [],
      ...(product as any),
      brand: safeBrand,
      category: safeCategory,
    };
    setSelectedProduct(fullProduct);

    const slug = (product as any)?.slug || (product?.id && !product.id.startsWith('prod-') ? product.id : null);
    if (slug) {
      retailService.getProductDetail(slug).then((res) => {
        if (res?.product) {
          const p = res.product;
          setSelectedProduct((prev) => {
            if (!prev || prev.id !== fullProduct.id) return prev;
            const updatedBrand =
              typeof p.brand === 'object' && p.brand !== null
                ? (p.brand as any).name || (p.brand as any).title || ''
                : p.brand || prev.brand;
            const updatedCategory =
              typeof p.category === 'object' && p.category !== null
                ? (p.category as any).name || (p.category as any).title || ''
                : p.category || prev.category;

            return {
              ...prev,
              ...p,
              title: p.title || p.name || prev.title,
              brand: updatedBrand,
              category: updatedCategory,
              description: p.description || prev.description,
              rating: typeof p.rating === 'number' ? p.rating : prev.rating,
              reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : prev.reviewsCount,
              specifications: p.specifications || p.specs || p.attributes || (prev as any).specifications,
              sizes: Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes : prev.sizes,
            };
          });
        }
      }).catch(() => {});
    }
  };

  const closeProductDetails = () => {
    setSelectedProduct(null);
  };

  return (
    <ProductContext.Provider
      value={{
        selectedProduct,
        openProductDetails,
        closeProductDetails,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProduct = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProduct must be used within a ProductProvider');
  }
  return context;
};
