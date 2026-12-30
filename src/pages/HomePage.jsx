import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Heart,
  Clock,
  Award,
  Leaf,
  Truck,
  ShieldCheck,
  Star,
  Gift,
  Instagram,
  Send,
  Tag,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

const testimonials = [
  {
    name: 'Ananya Sharma',
    role: 'Birthday Celebration · Mumbai',
    quote: 'The Pastel Rosette Birthday Cake looked straight out of a Pinterest dream and melted in our mouths. Everyone asked for BiteBliss!',
    rating: 5,
  },
  {
    name: 'Rohan & Meera',
    role: 'Anniversary Order · Pune',
    quote: 'Ordered the Rose Gold Heart Cake with midnight delivery. Right on time, velvety fresh, and wrapped in the sweetest blush ribbon box.',
    rating: 5,
  },
  {
    name: 'Priya Nair',
    role: 'Corporate Dessert Box',
    quote: 'Their Parisian macarons and Belgian fudge brownies disappeared in minutes. Hands down the most aesthetic & delicious bakery online.',
    rating: 5,
  },
];

const whyItems = [
  { icon: Leaf, title: '100% Eggless Options', desc: 'Pure vegetarian recipes crafted to be irresistibly soft & rich.' },
  { icon: Award, title: 'Premium Ingredients', desc: 'Real French butter, Belgian couverture & fresh seasonal fruit.' },
  { icon: Clock, title: 'Baked Fresh Daily', desc: 'Every order is lovingly frosted hours before it reaches your door.' },
  { icon: Truck, title: 'Chilled Safe Delivery', desc: 'Temperature-controlled vans ensure flawless cakes on arrival.' },
  { icon: Heart, title: 'Bespoke Personalization', desc: 'Hand-piped messages, themes, custom photos & couture designs.' },
  { icon: ShieldCheck, title: 'Verified & Hygienic', desc: 'FSSAI-certified patisserie kitchen & secure Razorpay checkout.' },
];

export function HomePage() {
  const { showToast, recentProducts } = useStore();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    Promise.all([
      api('/categories'),
      api('/products?limit=60'),
      api('/offers'),
    ])
      .then(([catRes, prodRes, offRes]) => {
        setCategories(catRes.categories || []);
        setProducts(prodRes.products || []);
        setOffers(offRes.coupons || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const bestsellers = products.filter((p) => p.is_bestseller).slice(0, 8);
  const specialDesserts = products.filter((p) => p.type === 'dessert').slice(0, 8);
  const newlyAdded = products.filter((p) => p.is_new).slice(0, 4);
  const offerProducts = products.filter((p) => p.is_special_offer || (p.discount_price && p.discount_price < p.base_price)).slice(0, 4);
  const featuredCats = categories.slice(0, 10);
  const instaGallery = products.slice(0, 6);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api('/newsletter', { method: 'POST', body: { email } });
      showToast(res.message);
      setEmail('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`Copied coupon code ${code}!`);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  return (
    <div className="space-y-20 pb-8">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FCE8EF] via-[#FFF8F0] to-[#F8D7E5]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-up z-10">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/85 border border-[#F8D7E5] text-xs font-semibold uppercase tracking-widest text-[#C96F8E] shadow-sm">
                <Sparkles className="w-3.5 h-3.5" /> Artisan Online Bakery
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#4B2925] leading-[1.12] tracking-tight">
                Happiness Is Homemade, <span className="text-[#C96F8E] italic">Sweetness</span> Is Delivered!
              </h1>

              <p className="text-base sm:text-lg text-[#6E443E] max-w-xl leading-relaxed">
                Discover delightful cakes and desserts crafted with love for your sweetest celebrations.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link to="/cakes" className="btn-primary px-8 py-3.5 text-sm font-semibold inline-flex items-center gap-2">
                  Explore Cakes <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/shop" className="btn-soft px-8 py-3.5 text-sm font-semibold inline-flex items-center gap-2 bg-white">
                  Order Now
                </Link>
              </div>

              {/* Trust metrics */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E9A9BE]/40 max-w-md">
                <div>
                  <p className="font-display text-2xl font-bold text-[#4B2925]">40+</p>
                  <p className="text-xs text-[#7D5650]">Fresh Creations</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#4B2925]">4.9★</p>
                  <p className="text-xs text-[#7D5650]">Customer Rating</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#4B2925]">Same Day</p>
                  <p className="text-xs text-[#7D5650]">Fresh Delivery</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-[2.25rem] overflow-hidden shadow-2xl ring-8 ring-white/70">
                <img
                  src="/images/hero-cake.jpg"
                  alt="BiteBliss signature three-tier pastel pink celebration cake"
                  className="w-full h-[380px] sm:h-[460px] lg:h-[520px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#4B2925]/25 via-transparent to-transparent pointer-events-none" />
              </div>

              {/* Floating badge */}
              <div className="hidden sm:flex items-center gap-3 bg-white/95 backdrop-blur-md px-5 py-3.5 rounded-2xl shadow-xl border border-[#F8D7E5] absolute -bottom-5 left-6 animate-float">
                <img src="/images/bitebliss-logo.jpg" alt="BiteBliss" className="w-11 h-11 rounded-full ring-2 ring-[#F8D7E5] object-cover" />
                <div>
                  <p className="font-display font-bold text-sm text-[#4B2925]">100% Freshly Baked</p>
                  <p className="text-xs text-[#8B5E58]">Eggless & Signature Classics</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. SHOP BY CATEGORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1">Curated Collections</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Shop by Category</h2>
          </div>
          <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B2925] hover:text-[#C96F8E]">
            View All 30 Categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 sm:gap-5">
          {featuredCats.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group bg-white rounded-3xl p-3 border border-[#FCE8EF] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-center"
            >
              <div className="aspect-square rounded-2xl overflow-hidden bg-[#FCE8EF] mb-3">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <h3 className="font-display font-semibold text-sm text-[#4B2925] group-hover:text-[#C96F8E] transition-colors">
                {cat.name}
              </h3>
              <p className="text-[11px] text-[#8B5E58] mt-0.5 capitalize">{cat.type} Collection</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. BESTSELLING CAKES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1">Most Loved</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Bestselling Cakes</h2>
          </div>
          <Link to="/cakes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B2925] hover:text-[#C96F8E]">
            Explore All Cakes <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-96 rounded-3xl bg-[#FCE8EF]/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. CUSTOMIZED CAKES FEATURE BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.25rem] overflow-hidden bg-gradient-to-r from-[#4B2925] to-[#6B3C36] text-white grid lg:grid-cols-2 items-center shadow-2xl">
          <div className="p-8 sm:p-12 lg:p-16 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 text-[#F8D7E5] text-xs font-semibold uppercase tracking-widest">
              <Gift className="w-3.5 h-3.5" /> Bespoke Couture Studio
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Dream It, Sketch It, We&apos;ll <span className="text-[#F8D7E5] italic">Bake It</span>!
            </h2>
            <p className="text-[#FCE8EF]/85 text-sm sm:text-base leading-relaxed">
              Upload your reference cake photo, select your flavour, size, theme, and eggless preference. Our pastry artists craft one-of-a-kind centerpieces with custom quotations tailored to your celebration.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/custom-cakes" className="btn-rose px-7 py-3 text-sm font-semibold inline-flex items-center gap-2">
                Design Custom Cake <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="h-72 lg:h-full">
            <img
              src="/images/custom-cake-banner.jpg"
              alt="Custom couture pastel pink celebration cake"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 3. OUR SPECIAL DESSERTS */}
      <section className="bg-[#FCE8EF]/55 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1">Sweet Little Treats</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Our Special Desserts</h2>
            </div>
            <Link to="/desserts" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B2925] hover:text-[#C96F8E]">
              Explore All Desserts <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {specialDesserts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. NEWLY ADDED PRODUCTS */}
      {newlyAdded.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1">Fresh From The Oven</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Newly Added Delights</h2>
            </div>
            <Link to="/shop?sort=newest" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B2925] hover:text-[#C96F8E]">
              See All New <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newlyAdded.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 6. TODAY'S SPECIAL OFFERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1">Sweet Savings</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Today&apos;s Special Offers</h2>
          </div>
          <Link to="/offers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B2925] hover:text-[#C96F8E]">
            All Coupons & Deals <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Coupon Ribbon Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {offers.slice(0, 4).map((c) => (
            <div
              key={c.id}
              className="bg-gradient-to-br from-white to-[#FCE8EF] border-2 border-dashed border-[#E9A9BE] rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 text-[#C96F8E] text-xs font-bold uppercase tracking-wider">
                  <Tag className="w-3.5 h-3.5" />
                  <span>{c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}</span>
                </div>
                <h3 className="font-display font-bold text-[#4B2925] text-base mt-1">{c.title}</h3>
                <p className="text-xs text-[#7D5650] mt-1">{c.description}</p>
              </div>
              <button
                onClick={() => copyCoupon(c.code)}
                className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white border border-[#F8D7E5] text-xs font-bold text-[#4B2925] hover:bg-[#4B2925] hover:text-white transition-colors cursor-pointer"
              >
                <span className="tracking-widest">{c.code}</span>
                {copiedCode === c.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {offerProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. WHY CHOOSE BITEBLISS */}
      <section className="bg-white py-16 border-y border-[#FCE8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-2">The BiteBliss Promise</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Why Choose BiteBliss?</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyItems.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="p-6 rounded-3xl bg-[#FFF8F0] border border-[#FCE8EF] hover:shadow-md transition-shadow">
                <div className="w-12 h-12 rounded-2xl bg-[#F8D7E5] text-[#4B2925] flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#4B2925]">{title}</h3>
                <p className="text-sm text-[#7D5650] mt-1.5 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-2">Sweet Love Notes</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Customer Reviews</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div key={t.name} className="bg-white rounded-3xl p-7 border border-[#FCE8EF] shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex gap-1 mb-4">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-[#4B2925] leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#FCE8EF]">
                <p className="font-display font-bold text-[#4B2925]">{t.name}</p>
                <p className="text-xs text-[#8B5E58]">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RECENTLY VIEWED */}
      {recentProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-1">Welcome Back</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925]">Recently Viewed</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 9. INSTAGRAM GALLERY */}
      <section id="instagram-gallery" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-2">
            <Instagram className="w-3.5 h-3.5" /> @bitebliss.bakery
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Fresh From Our Instagram</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {instaGallery.map((p) => (
            <Link
              key={p.id}
              to={`/product/${p.slug}`}
              className="group relative aspect-square rounded-2xl overflow-hidden bg-[#FCE8EF]"
            >
              <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-[#4B2925]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2 text-center">
                <Instagram className="w-6 h-6 text-white" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. NEWSLETTER SUBSCRIPTION */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.25rem] bg-gradient-to-br from-[#F8D7E5] via-[#FCE8EF] to-[#FFF8F0] border border-[#E9A9BE]/50 p-8 sm:p-12 text-center shadow-lg">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E] mb-2">Join The Sweet Club</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Get Sweet Treats in Your Inbox</h2>
          <p className="text-sm text-[#6E443E] mt-2 max-w-lg mx-auto">
            Subscribe for secret seasonal launches, birthday cake coupons, and exclusive weekend dessert boxes.
          </p>
          <form onSubmit={handleSubscribe} className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-5 py-3.5 rounded-full bg-white border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C96F8E]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-7 py-3.5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Joining...' : 'Subscribe'} <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
