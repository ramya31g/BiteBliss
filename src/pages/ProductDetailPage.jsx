import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Truck,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { api, formatINR, calcPriceByWeight } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

const TIME_SLOTS = ['10:00 AM – 1:00 PM', '1:00 PM – 4:00 PM', '4:00 PM – 7:00 PM', '7:00 PM – 10:00 PM'];

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isInWishlist, trackRecentlyViewed, customer, showToast } = useStore();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');

  const [selectedWeight, setSelectedWeight] = useState('');
  const [selectedFlavour, setSelectedFlavour] = useState('');
  const [eggType, setEggType] = useState('Eggless');
  const [quantity, setQuantity] = useState(1);
  const [cakeMessage, setCakeMessage] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [deliveryTime, setDeliveryTime] = useState(TIME_SLOTS[2]);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    api(`/products/${slug}`)
      .then((res) => {
        const p = res.product;
        setProduct(p);
        setReviews(res.reviews || []);
        setRelated(res.related || []);
        setActiveImage(p.image_url);
        setSelectedWeight(p.weight_options?.[0]?.label || (p.type === 'cake' ? '0.5 kg' : 'Box of 2'));
        setSelectedFlavour(p.flavours?.[0] || '');
        setEggType(p.is_eggless_only ? 'Eggless' : 'Eggless');
        setQuantity(1);
        setCakeMessage('');
        trackRecentlyViewed(p);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug, trackRecentlyViewed]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-14">
        <div className="grid lg:grid-cols-2 gap-10">
          <div className="aspect-square rounded-[2rem] bg-[#FCE8EF]/70 animate-pulse" />
          <div className="space-y-4">
            <div className="h-10 bg-[#FCE8EF]/70 rounded-xl w-3/4 animate-pulse" />
            <div className="h-6 bg-[#FCE8EF]/70 rounded-xl w-1/3 animate-pulse" />
            <div className="h-32 bg-[#FCE8EF]/70 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#4B2925]">Oops! We couldn&apos;t find this treat</h1>
        <Link to="/shop" className="btn-primary inline-block mt-6 px-7 py-3 text-sm font-semibold">
          Browse All Cakes
        </Link>
      </div>
    );
  }

  const gallery = product.gallery_urls?.length > 0 ? product.gallery_urls : [product.image_url];
  const unitPrice = calcPriceByWeight(product, selectedWeight);
  const totalPrice = unitPrice * quantity;
  const wished = isInWishlist(product.id);

  const handleAdd = async () => {
    await addToCart(product, {
      weight: selectedWeight,
      flavour: selectedFlavour,
      egg_type: eggType,
      quantity,
      cake_message: cakeMessage.trim(),
      delivery_date: deliveryDate,
      delivery_time: deliveryTime,
    });
  };

  const handleBuyNow = async () => {
    await handleAdd();
    navigate('/checkout');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!customer) {
      showToast('Please log in to share your review.', 'info');
      navigate('/login');
      return;
    }
    setReviewSubmitting(true);
    try {
      const res = await api(`/products/${product.id}/reviews`, {
        method: 'POST',
        body: { rating: reviewRating, comment: reviewComment, customer_name: customer.name || 'Happy Customer' },
      });
      setReviews(res.reviews || []);
      setProduct((p) => ({ ...p, rating_avg: res.rating_avg, rating_count: res.rating_count }));
      setReviewComment('');
      showToast('Thank you for your sweet review!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-16">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-[#7D5650] hover:text-[#4B2925] cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> Back to Collection
      </button>

      {/* Main Product Grid */}
      <div className="grid lg:grid-cols-12 gap-10">
        {/* Images */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-[2rem] overflow-hidden bg-white shadow-xl border border-[#FCE8EF]">
            <img src={activeImage} alt={product.name} className="w-full h-full object-cover" />
            {product.is_eggless_only && (
              <span className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-white/95 text-emerald-700 text-xs font-bold flex items-center gap-1.5 shadow-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> 100% Eggless
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((url, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(url)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 cursor-pointer shrink-0 ${
                    activeImage === url ? 'border-[#C96F8E]' : 'border-transparent'
                  }`}
                >
                  <img src={url} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Customizer */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#C96F8E]">
              <Link to={`/shop?category=${product.category_slug}`} className="hover:underline">{product.category_name}</Link>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#4B2925]">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {Number(product.rating_avg || 4.8).toFixed(1)} ({product.rating_count} reviews)
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925] mt-2 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 mt-4">
              <span className="text-3xl font-bold text-[#4B2925]">{formatINR(totalPrice)}</span>
              {product.discount_price && product.discount_price < product.base_price && (
                <span className="text-lg text-[#9C7670] line-through">
                  {formatINR(Math.round((product.base_price / product.discount_price) * totalPrice))}
                </span>
              )}
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                {product.is_available ? 'In Stock · Baked Fresh' : 'Currently Unavailable'}
              </span>
            </div>
            <p className="text-sm text-[#6E443E] mt-3 leading-relaxed">{product.description}</p>
          </div>

          {/* Weight Selector */}
          {product.weight_options?.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#4B2925]">
                Select {product.type === 'cake' ? 'Cake Weight' : 'Box Size'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {product.weight_options.map((w) => {
                  const active = selectedWeight === w.label;
                  return (
                    <button
                      key={w.label}
                      onClick={() => setSelectedWeight(w.label)}
                      className={`py-2.5 px-3 rounded-2xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-[#4B2925] text-white border-[#4B2925] shadow-md'
                          : 'bg-white border-[#F8D7E5] text-[#4B2925] hover:bg-[#FCE8EF]'
                      }`}
                    >
                      <span className="block text-sm font-bold">{w.label}</span>
                      <span className={`block text-[11px] ${active ? 'text-[#F8D7E5]' : 'text-[#8B5E58]'}`}>
                        {formatINR(calcPriceByWeight(product, w.label))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Flavour & Egg Preference */}
          <div className="grid sm:grid-cols-2 gap-4">
            {product.flavours?.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#4B2925]">Flavour</label>
                <select
                  value={selectedFlavour}
                  onChange={(e) => setSelectedFlavour(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-white border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                >
                  {product.flavours.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#4B2925]">Preference</label>
              <div className="grid grid-cols-2 gap-2">
                {['Eggless', 'With Egg'].map((opt) => {
                  const disabled = product.is_eggless_only && opt === 'With Egg';
                  return (
                    <button
                      key={opt}
                      disabled={disabled}
                      onClick={() => setEggType(opt)}
                      className={`py-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        eggType === opt
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white border-[#F8D7E5] text-[#4B2925] hover:bg-[#FCE8EF]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Delivery Date & Time */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#4B2925] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#C96F8E]" /> Delivery Date
              </label>
              <input
                type="date"
                value={deliveryDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#4B2925] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C96F8E]" /> Delivery Time Slot
              </label>
              <select
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Message on Cake */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#4B2925] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C96F8E]" /> Custom Message on Cake (Optional)
            </label>
            <input
              type="text"
              maxLength={60}
              value={cakeMessage}
              onChange={(e) => setCakeMessage(e.target.value)}
              placeholder='e.g. "Happy Birthday Ananya! Lots of love"'
              className="w-full px-4 py-3 rounded-2xl bg-white border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
            />
          </div>

          {/* Quantity + Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center bg-white border border-[#F8D7E5] rounded-full p-1">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-full hover:bg-[#FCE8EF] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-bold text-sm">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="w-9 h-9 rounded-full hover:bg-[#FCE8EF] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleAdd}
              disabled={!product.is_available}
              className="flex-1 min-w-[160px] btn-soft py-3.5 px-6 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Cart
            </button>

            <button
              onClick={handleBuyNow}
              disabled={!product.is_available}
              className="flex-1 min-w-[160px] btn-primary py-3.5 px-6 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              Buy Now · {formatINR(totalPrice)}
            </button>

            <button
              onClick={() => toggleWishlist(product)}
              aria-label="Save to wishlist"
              className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                wished ? 'bg-[#E9A9BE] text-white border-[#E9A9BE]' : 'bg-white text-[#4B2925] border-[#F8D7E5] hover:bg-[#FCE8EF]'
              }`}
            >
              <Heart className={`w-5 h-5 ${wished ? 'fill-white' : ''}`} />
            </button>
          </div>

          {/* Info Box */}
          <div className="bg-white rounded-3xl border border-[#FCE8EF] p-5 space-y-3 text-sm">
            <div>
              <p className="font-bold text-[#4B2925]">Ingredients</p>
              <p className="text-[#7D5650] text-xs mt-1 leading-relaxed">{product.ingredients}</p>
            </div>
            {product.servings_info && (
              <p className="text-xs text-[#7D5650]"><strong className="text-[#4B2925]">Servings:</strong> {product.servings_info}</p>
            )}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#FCE8EF] text-[11px] font-medium text-[#6E443E]">
              <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5 text-[#C96F8E]" /> Chilled Delivery</span>
              <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-[#C96F8E]" /> Hygienic Kitchen</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-[#C96F8E]" /> Fresh Daily</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="bg-white rounded-[2rem] border border-[#FCE8EF] p-6 sm:p-10">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925]">Customer Reviews</h2>
            <div className="flex items-center gap-3">
              <span className="text-4xl font-bold text-[#4B2925]">{Number(product.rating_avg || 4.8).toFixed(1)}</span>
              <div>
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < Math.round(product.rating_avg) ? 'fill-amber-400 text-amber-400' : 'text-amber-200'}`} />
                  ))}
                </div>
                <p className="text-xs text-[#8B5E58] mt-0.5">Based on {product.rating_count} ratings</p>
              </div>
            </div>

            <form onSubmit={submitReview} className="space-y-3 pt-4 border-t border-[#FCE8EF]">
              <p className="text-sm font-bold text-[#4B2925]">Write a Review</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setReviewRating(s)}
                    className="cursor-pointer"
                  >
                    <Star className={`w-6 h-6 ${s <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-amber-200'}`} />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Tell fellow dessert lovers what you enjoyed..."
                className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
              />
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="btn-primary px-6 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {reviewSubmitting ? 'Posting...' : 'Post Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#8B5E58]">No reviews yet — be the first to taste and review!</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="p-5 rounded-2xl bg-[#FFF8F0] border border-[#FCE8EF]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#4B2925]">{r.customer_name}</span>
                      {r.is_verified ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Verified</span>
                      ) : null}
                    </div>
                    <div className="flex gap-0.5">
                      {[...Array(r.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#6E443E]">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925] mb-6">You May Also Love</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
