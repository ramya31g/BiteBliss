import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';

export function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const wished = isInWishlist(product.id);
  const hasDiscount = product.discount_price && Number(product.discount_price) < Number(product.base_price);
  const price = hasDiscount ? product.discount_price : product.base_price;
  const discountPct = hasDiscount
    ? Math.round(((product.base_price - product.discount_price) / product.base_price) * 100)
    : 0;

  return (
    <div className="bakery-card overflow-hidden flex flex-col group h-full border border-[#FCE8EF]">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-[#FCE8EF]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.is_bestseller && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4B2925]/90 text-white text-[10px] font-semibold tracking-wide uppercase backdrop-blur-sm">
              <Sparkles className="w-2.5 h-2.5 text-[#F8D7E5]" /> Bestseller
            </span>
          )}
          {hasDiscount && (
            <span className="px-2.5 py-1 rounded-full bg-[#E9A9BE] text-white text-[10px] font-bold tracking-wide">
              {discountPct}% OFF
            </span>
          )}
          {product.is_new && !product.is_bestseller && (
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#4B2925] text-[10px] font-bold tracking-wide shadow-sm">
              NEW
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={() => toggleWishlist(product)}
          aria-label="Toggle wishlist"
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md backdrop-blur-sm transition-all cursor-pointer ${
            wished ? 'bg-[#E9A9BE] text-white scale-105' : 'bg-white/90 text-[#4B2925] hover:bg-[#F8D7E5]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wished ? 'fill-white' : ''}`} />
        </button>

        {/* Eggless indicator */}
        {product.is_eggless_only && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-emerald-700 text-[10px] font-semibold flex items-center gap-1 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-600" /> 100% Eggless
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#8B5E58] mb-1">
          <span className="truncate font-medium">{product.category_name || (product.type === 'cake' ? 'Artisan Cake' : 'Dessert')}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#4B2925] shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {Number(product.rating_avg || 4.8).toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-display font-semibold text-[#4B2925] text-base leading-snug line-clamp-2 hover:text-[#C96F8E] transition-colors"
        >
          {product.name}
        </Link>

        <p className="text-xs text-[#7D5650] mt-1.5 line-clamp-2 leading-relaxed flex-1">
          {product.short_description}
        </p>

        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#FCE8EF]">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-[#4B2925]">{formatINR(price)}</span>
              {hasDiscount && (
                <span className="text-xs text-[#9C7670] line-through">{formatINR(product.base_price)}</span>
              )}
            </div>
            <span className="text-[10px] text-[#8B5E58]">
              {product.weight_options?.[0]?.label || (product.type === 'cake' ? '0.5 kg' : 'Standard')}
            </span>
          </div>

          <button
            onClick={() => addToCart(product)}
            disabled={!product.is_available}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FCE8EF] hover:bg-[#4B2925] text-[#4B2925] hover:text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.is_available ? 'Add' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
