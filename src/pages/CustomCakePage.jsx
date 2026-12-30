import React, { useState } from 'react';
import { Upload, Sparkles, CheckCircle2, Calendar, Cake } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';

const FLAVOURS = [
  'Belgian Dark Chocolate',
  'Red Velvet Cream Cheese',
  'Strawberry Chantilly',
  'Vanilla Bean & Berry',
  'Lotus Biscoff Caramel',
  'Saffron Rasmalai Fusion',
  'Butterscotch Crunch',
  'Alphonso Mango',
  'Hazelnut Ferrero Praline',
];

const THEMES = ['Minimalist Floral', 'Birthday Princess / Pastel', 'Wedding Couture', 'Kids Cartoon / Unicorn', 'Luxury Gold & Macarons', 'Photo Cake', 'Surprise / Other'];

export function CustomCakePage() {
  const { customer, showToast } = useStore();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReq, setSubmittedReq] = useState(null);

  const [form, setForm] = useState({
    customer_name: customer?.name || '',
    customer_mobile: customer?.mobile || '',
    customer_email: customer?.email || '',
    cake_size: '1 kg',
    flavour: FLAVOURS[0],
    egg_type: 'Eggless',
    theme: THEMES[0],
    personalized_message: '',
    delivery_date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    special_instructions: '',
  });

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('reference_image', file);

      const res = await api('/custom-cakes', { method: 'POST', body: fd });
      setSubmittedReq(res.request);
      showToast('Custom cake request submitted! Our chef will send your quotation soon.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Hero Banner */}
      <div className="rounded-[2.25rem] overflow-hidden bg-gradient-to-r from-[#FCE8EF] via-[#FFF8F0] to-[#F8D7E5]/80 border border-[#F8D7E5] grid lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 p-8 sm:p-12 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white text-[#C96F8E] text-xs font-bold uppercase tracking-widest shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> Bespoke Cake Studio
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#4B2925] leading-tight">
            Design Your Dream <span className="text-[#C96F8E] italic">Custom Cake</span>
          </h1>
          <p className="text-sm sm:text-base text-[#6E443E] leading-relaxed">
            Share an inspiration photo, pick your flavour, size & theme, and our pastry chefs will send back a custom quotation and bake your masterpiece fresh.
          </p>
        </div>
        <div className="lg:col-span-5 h-64 lg:h-full">
          <img src="/images/custom-cake-banner.jpg" alt="Custom cake design studio" className="w-full h-full object-cover" />
        </div>
      </div>

      {submittedReq ? (
        <div className="bg-white rounded-[2rem] border border-[#FCE8EF] shadow-lg p-10 text-center max-w-2xl mx-auto space-y-4">
          <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
          <h2 className="font-display text-3xl font-bold text-[#4B2925]">Request Received!</h2>
          <p className="text-sm text-[#6E443E]">
            Your customization request <strong>{submittedReq.request_number}</strong> is now with our cake artist team. We&apos;ll contact you at <strong>{submittedReq.customer_mobile}</strong> with a tailored quotation.
          </p>
          <button
            onClick={() => {
              setSubmittedReq(null);
              setFile(null);
              setPreview('');
            }}
            className="btn-primary px-7 py-3 text-sm font-semibold cursor-pointer mt-2"
          >
            Submit Another Request
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-[2rem] border border-[#FCE8EF] shadow-sm p-6 sm:p-10 grid lg:grid-cols-12 gap-8">
          {/* Upload Reference Photo */}
          <div className="lg:col-span-5 space-y-4">
            <label className="block text-sm font-bold text-[#4B2925]">Upload Reference Cake Photo</label>
            <label className="relative flex flex-col items-center justify-center aspect-[4/5] rounded-3xl border-2 border-dashed border-[#E9A9BE] bg-[#FFF8F0] hover:bg-[#FCE8EF]/60 transition-colors cursor-pointer overflow-hidden">
              {preview ? (
                <img src={preview} alt="Reference cake preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <div className="w-14 h-14 rounded-full bg-[#FCE8EF] text-[#C96F8E] flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-[#4B2925]">Click to upload inspiration photo</p>
                  <p className="text-xs text-[#8B5E58]">JPG, PNG or WebP (max 5 MB)</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>
            {preview && (
              <button
                type="button"
                onClick={() => { setFile(null); setPreview(''); }}
                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Remove image
              </button>
            )}
          </div>

          {/* Customization Form */}
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#4B2925] flex items-center gap-2">
              <Cake className="w-6 h-6 text-[#C96F8E]" /> Customization Details
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Your Name *</label>
                <input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Mobile Number *</label>
                <input required value={form.customer_mobile} onChange={(e) => setForm({ ...form, customer_mobile: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Cake Size *</label>
                <select value={form.cake_size} onChange={(e) => setForm({ ...form, cake_size: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
                  {['0.5 kg', '1 kg', '1.5 kg', '2 kg', '3 kg (2-Tier)', '4 kg+ (Grand Tier)'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Flavour *</label>
                <select value={form.flavour} onChange={(e) => setForm({ ...form, flavour: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
                  {FLAVOURS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Eggless / With Egg</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Eggless', 'With Egg'].map((opt) => (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setForm({ ...form, egg_type: opt })}
                      className={`py-2.5 rounded-2xl text-xs font-bold border cursor-pointer ${
                        form.egg_type === opt ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-[#FFF8F0] border-[#F8D7E5] text-[#4B2925]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Cake Theme</label>
                <select value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
                  {THEMES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#C96F8E]" /> Delivery Date *
                </label>
                <input required type="date" min={new Date().toISOString().slice(0, 10)} value={form.delivery_date} onChange={(e) => setForm({ ...form, delivery_date: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Email (Optional)</label>
                <input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Personalized Message on Cake</label>
                <input value={form.personalized_message} onChange={(e) => setForm({ ...form, personalized_message: e.target.value })} placeholder='e.g. "Happy 25th Birthday Priya!"' className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#4B2925] mb-1">Special Instructions / Color Palette</label>
                <textarea rows={3} value={form.special_instructions} onChange={(e) => setForm({ ...form, special_instructions: e.target.value })} placeholder="Share frosting colors, dietary requests, topper ideas, or event timing..." className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-4 text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Sending Request...' : 'Submit Custom Cake Request'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
