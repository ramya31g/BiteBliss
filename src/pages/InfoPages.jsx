import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, Copy, Check, MapPin, Phone, Mail, Clock, Send, Heart, Award, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function OffersPage() {
  const { showToast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [products, setProducts] = useState([]);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    Promise.all([api('/offers'), api('/products?offer=true&limit=20')])
      .then(([o, p]) => {
        setCoupons(o.coupons || []);
        setProducts(p.products || []);
      })
      .catch(() => {});
  }, []);

  const copy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    showToast(`Copied ${code} to clipboard!`);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="rounded-[2.25rem] bg-gradient-to-r from-[#4B2925] to-[#6D3E38] text-white p-10 sm:p-14 text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F8D7E5]">
          <Sparkles className="w-3.5 h-3.5" /> Sweet Celebrations, Sweeter Prices
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold">Today&apos;s Special Offers</h1>
        <p className="text-sm text-[#FCE8EF]/85 max-w-xl mx-auto">Copy any active promo code below and apply it in your cart or at checkout.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {coupons.map((c) => (
          <div key={c.id} className="bg-white rounded-3xl border-2 border-dashed border-[#E9A9BE] p-6 flex flex-col justify-between gap-4 shadow-sm">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCE8EF] text-[#C96F8E] text-xs font-bold">
                <Tag className="w-3 h-3" /> {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
              </span>
              <h3 className="font-display text-lg font-bold text-[#4B2925] mt-3">{c.title}</h3>
              <p className="text-xs text-[#7D5650] mt-1">{c.description}</p>
              <p className="text-[11px] text-[#9C7670] mt-2">Min order ₹{c.min_purchase}{c.max_discount ? ` · Up to ₹${c.max_discount}` : ''}</p>
            </div>
            <button onClick={() => copy(c.code)} className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#4B2925] text-white text-xs font-bold tracking-widest cursor-pointer hover:bg-[#5E3530]">
              <span>{c.code}</span>
              {copied === c.code ? <Check className="w-4 h-4 text-[#F8D7E5]" /> : <Copy className="w-4 h-4 text-[#F8D7E5]" />}
            </button>
          </div>
        ))}
      </div>

      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925] mb-6">Discounted Cakes & Desserts</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-5">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E]">Our Story</span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#4B2925] leading-tight">
            A Little Bite, <span className="text-[#C96F8E] italic">A Lot of Bliss!</span>
          </h1>
          <p className="text-sm sm:text-base text-[#6E443E] leading-relaxed">
            Born from a passion for timeless French patisserie and warm Indian celebrations, <strong>BiteBliss</strong> crafts every cake from scratch using cultured butter, real couverture chocolate, farm-fresh cream, and hand-selected seasonal fruit.
          </p>
          <p className="text-sm sm:text-base text-[#6E443E] leading-relaxed">
            Whether it&apos;s a midnight birthday surprise, a two-tier floral wedding centerpiece, or a quiet evening box of macarons, our bakers pour heart and precision into every swirl and ribbon.
          </p>
          <Link to="/custom-cakes" className="btn-primary inline-block px-8 py-3.5 text-sm font-bold">
            Plan Your Custom Cake
          </Link>
        </div>
        <img src="/images/hero-cake.jpg" alt="BiteBliss signature cake" className="rounded-[2.25rem] shadow-2xl w-full h-[420px] object-cover ring-8 ring-white" />
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          { icon: Heart, title: 'Handcrafted With Love', desc: 'Small-batch baking every single morning so every sponge arrives tender and aromatic.' },
          { icon: Award, title: 'Honest Luxury Ingredients', desc: 'Zero artificial premixes or shortening — only real butter, Belgian cocoa & fresh fruit.' },
          { icon: Sparkles, title: 'Celebration-Ready Packaging', desc: 'Signature pastel keepsake boxes chilled carefully from our kitchen to your table.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="bg-white rounded-3xl border border-[#FCE8EF] p-7 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FCE8EF] text-[#C96F8E] flex items-center justify-center">
              <Icon className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-bold text-[#4B2925]">{title}</h3>
            <p className="text-sm text-[#7D5650] leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useStore();
  const [form, setForm] = useState({ name: '', email: '', mobile: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api('/contact', { method: 'POST', body: form });
      showToast(res.message);
      setForm({ name: '', email: '', mobile: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C96F8E]">Get In Touch</span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#4B2925] mt-1">We&apos;d Love to Hear From You</h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#4B2925] text-[#FCE8EF] rounded-[2rem] p-8 sm:p-10 space-y-6">
          <h2 className="font-display text-2xl font-bold text-white">BiteBliss Patisserie</h2>
          <p className="text-sm text-[#FCE8EF]/80 leading-relaxed">
            Questions about same-day delivery, wedding tastings, corporate hampers, or eggless customization? Reach out anytime!
          </p>
          <div className="space-y-4 text-sm">
            <div className="flex gap-3"><MapPin className="w-5 h-5 text-[#F8D7E5] shrink-0" /><span>18 Blossom Lane, Bandra West, Mumbai 400050</span></div>
            <div className="flex gap-3"><Phone className="w-5 h-5 text-[#F8D7E5] shrink-0" /><span>+91 98200 45678</span></div>
            <div className="flex gap-3"><Mail className="w-5 h-5 text-[#F8D7E5] shrink-0" /><span>hello@bitebliss.in</span></div>
            <div className="flex gap-3"><Clock className="w-5 h-5 text-[#F8D7E5] shrink-0" /><span>Mon – Sun · 9:00 AM to 10:30 PM</span></div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white rounded-[2rem] border border-[#FCE8EF] p-8 sm:p-10 space-y-4 shadow-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <input required placeholder="Your Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
            <input type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
            <input placeholder="Mobile Number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
            <input placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
          </div>
          <textarea required rows={5} placeholder="How can we make your celebration sweeter? *" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
          <button type="submit" disabled={sending} className="btn-primary px-8 py-3.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
            <Send className="w-4 h-4" /> {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
