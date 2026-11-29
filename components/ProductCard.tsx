
import React, { useState } from 'react';
import { Product } from '../types';
import { ShoppingCartIcon } from './icons';

interface ProductCardProps {
  product: Product;
  isInCart?: boolean;
  onAddToCart: () => Promise<boolean> | boolean | void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart, isInCart = false }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      const success = await onAddToCart();
      if (success) {
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 2000);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const showAddedState = justAdded || isInCart;

  return (
    <article className="nawaya-product-card">
      <div className="nawaya-product-image">
        {product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" decoding="async" /> : <ShoppingCartIcon className="h-12 w-12" />}
      </div>
      <div className="nawaya-product-copy">
        <h3>{product.name}</h3>
        <div>
          <p><bdi>{product.price.toFixed(2)}</bdi> <span>درهم</span></p>
          <button type="button" onClick={handleAddToCart} disabled={isAdding}
            aria-label={isAdding ? 'جارٍ الإضافة' : `إضافة ${product.name} إلى السلة`}
            title={showAddedState ? 'المنتج موجود في السلة' : 'إضافة إلى السلة'}>
            {isAdding ? <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> : showAddedState ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : <ShoppingCartIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
