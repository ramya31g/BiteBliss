import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { ProductCard } from '../components/ProductCard';

export function ShopPage({ presetType = '' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'popular';
  const eggless = searchParams.get('eggless') === 'true';
  const offer = searchParams.get('offer') === 'true';
  const minRating = searchParams.get('minRating') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const [localQ, setLocalQ] = useState(q);

  useEffect(() => {
    setLocalQ(q);
  }, [q]);

  useEffect(() => {
    api(`/categories${presetType ? `?type=${presetType}` : ''}`)
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, [presetType]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (presetType) params.set('type', presetType);
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);
    if (eggless) params.set('eggless', 'true');
    if (offer) params.set('offer', 'true');
    if (minRating) params.set('minRating', minRating);
    if (maxPrice) params.set('maxPrice', maxPrice);
    params.set('limit', '60');

    api(`/products?${params.toString()}`)
      .then((res) => setProducts(res.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [presetType, q, category, sort, eggless, offer, minRating, maxPrice]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === false || value === null) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    setSearchParams(next);
  };

  const clearFilters = () => {
    setLocalQ('');
    setSearchParams({});
  };

  const pageTitle = presetType === 'cake'
    ? 'All Celebration Cakes'
    : presetType === 'dessert'
      ? 'Artisan Desserts'
      : offer
        ? 'Special Offers & Deals'
        : category
          ? categories.find((c) => c.slug === category)?.name || 'Sweet Collection'
          : 'Explore All Cakes & Desserts';

  const FilterPanel = () => (
    <div className="space-y-6">
      {/* Search inside filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam('q', localQ.trim());
        }}
        className="relative"
      >
        <Search className="w-4 h-4 text-[#8B5E58] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={localQ}
          onChange={(e) => setLocalQ(e.target.value)}
          placeholder="Search flavour or cake..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
        />
      </form>

      {/* Quick toggles */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8B5E58]">Preferences</p>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={eggless}
            onChange={(e) => updateParam('eggless', e.target.checked ? 'true' : '')}
            className="rounded accent-[#C96F8E] w-4 h-4"
          />
          <span>100% Eggless Available</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={offer}
            onChange={(e) => updateParam('offer', e.target.checked ? 'true' : '')}
            className="rounded accent-[#C96F8E] w-4 h-4"
          />
          <span>On Special Offer</span>
        </label>
      </div>

      {/* Price Ceiling */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8B5E58]">Max Price</p>
        <div className="flex flex-wrap gap-2">
          {[
            ['', 'Any'],
            ['300', '≤ ₹300'],
            ['750', '≤ ₹750'],
            ['1000', '≤ ₹1000'],
            ['1500', '≤ ₹1500'],
          ].map(([val, label]) => (
            <button
              key={val}
              onClick={() => updateParam('maxPrice', val)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                maxPrice === val ? 'bg-[#4B2925] text-white' : 'bg-[#FCE8EF] text-[#4B2925] hover:bg-[#F8D7E5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Minimum Rating */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8B5E58]">Customer Rating</p>
        <div className="flex flex-wrap gap-2">
          {[
            ['', 'All'],
            ['4.5', '4.5★+'],
            ['4.8', '4.8★+'],
            ['4.9', '4.9★+'],
          ].map(([val, label]) => (
            <button
              key={val}
              onClick={() => updateParam('minRating', val)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                minRating === val ? 'bg-[#4B2925] text-white' : 'bg-[#FCE8EF] text-[#4B2925] hover:bg-[#F8D7E5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8B5E58]">Categories ({categories.length})</p>
        <div className="max-h-80 overflow-y-auto soft-scrollbar pr-1 space-y-1">
          <button
            onClick={() => updateParam('category', '')}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
              !category ? 'bg-[#4B2925] text-white font-medium' : 'hover:bg-[#FCE8EF] text-[#4B2925]'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => updateParam('category', c.slug)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                category === c.slug ? 'bg-[#4B2925] text-white font-medium' : 'hover:bg-[#FCE8EF] text-[#4B2925]'
              }`}
            >
              <span className="truncate">{c.name}</span>
              <span className={`text-[11px] ${category === c.slug ? 'text-[#F8D7E5]' : 'text-[#8B5E58]'}`}>{c.product_count}</span>
            </button>
          ))}
        </div>
      </div>

      <button onClick={clearFilters} className="w-full py-2.5 rounded-full border border-[#E9A9BE] text-xs font-semibold text-[#4B2925] hover:bg-[#FCE8EF] cursor-pointer">
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-gradient-to-r from-[#FCE8EF] via-[#FFF8F0] to-[#F8D7E5]/70 border border-[#F8D7E5] p-7 sm:p-10 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1.5">
            <Sparkles className="w-3.5 h-3.5" /> BiteBliss Bakery Menu
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">{pageTitle}</h1>
          <p className="text-sm text-[#7D5650] mt-1">
            {products.length} handcrafted treat{products.length === 1 ? '' : 's'} baked fresh daily
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileFilters(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#F8D7E5] text-sm font-medium text-[#4B2925] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-4 py-2.5 rounded-full bg-white border border-[#F8D7E5] text-sm font-medium text-[#4B2925] focus:outline-none focus:ring-2 focus:ring-[#E9A9BE] cursor-pointer"
          >
            <option value="popular">Sort: Bestsellers</option>
            <option value="newest">Sort: Newly Added</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Pill Strip */}
      <div className="flex items-center gap-2 overflow-x-auto soft-scrollbar pb-3 mb-6">
        <button
          onClick={() => updateParam('category', '')}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all ${
            !category ? 'bg-[#4B2925] text-white' : 'bg-white border border-[#F8D7E5] text-[#4B2925] hover:bg-[#FCE8EF]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => updateParam('category', cat.slug)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              category === cat.slug ? 'bg-[#4B2925] text-white' : 'bg-white border border-[#F8D7E5] text-[#4B2925] hover:bg-[#FCE8EF]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm sticky top-28">
            <FilterPanel />
          </div>
        </aside>

        {/* Mobile Drawer Filters */}
        {mobileFilters && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#4B2925]/40 backdrop-blur-sm" onClick={() => setMobileFilters(false)} />
            <div className="relative bg-white w-80 max-w-[85vw] h-full overflow-y-auto p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-bold text-[#4B2925]">Filter Menu</h3>
                <button onClick={() => setMobileFilters(false)} className="p-2 rounded-full hover:bg-[#FCE8EF]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterPanel />
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-96 rounded-3xl bg-[#FCE8EF]/60 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#FCE8EF] p-14 text-center">
              <p className="font-display text-2xl font-bold text-[#4B2925]">No treats matched your filters</p>
              <p className="text-sm text-[#8B5E58] mt-2">Try clearing a filter or searching another delicious flavour.</p>
              <button onClick={clearFilters} className="btn-primary mt-6 px-7 py-3 text-sm font-semibold cursor-pointer">
                View All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
