import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X, Search } from 'lucide-react';
import { api, formatINR } from '../../lib/api';
import { useStore } from '../../context/StoreContext';

// ============ PRODUCTS MANAGEMENT ============
export function AdminProductsPage() {
  const { showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);

  const emptyForm = {
    name: '',
    category_id: '',
    type: 'cake',
    base_price: '',
    discount_price: '',
    stock: 25,
    short_description: '',
    description: '',
    ingredients: '',
    flavours: 'Chocolate, Vanilla',
    image_url: '',
    is_available: true,
    is_bestseller: false,
    is_new: true,
    is_special_offer: false,
    is_eggless_only: false,
  };
  const [form, setForm] = useState(emptyForm);

  const load = () => {
    Promise.all([api(`/admin/products?q=${encodeURIComponent(q)}`), api('/admin/categories')])
      .then(([p, c]) => {
        setProducts(p.products || []);
        setCategories(c.categories || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [q]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, category_id: categories[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      category_id: p.category_id,
      type: p.type,
      base_price: p.base_price,
      discount_price: p.discount_price || '',
      stock: p.stock,
      short_description: p.short_description || '',
      description: p.description || '',
      ingredients: p.ingredients || '',
      flavours: (p.flavours || []).join(', '),
      image_url: p.image_url,
      is_available: Boolean(p.is_available),
      is_bestseller: Boolean(p.is_bestseller),
      is_new: Boolean(p.is_new),
      is_special_offer: Boolean(p.is_special_offer),
      is_eggless_only: Boolean(p.is_eggless_only),
    });
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api('/admin/uploads', { method: 'POST', body: fd });
      setForm((f) => ({ ...f, image_url: res.url }));
      showToast('Image uploaded!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api(`/admin/products/${editing.id}`, { method: 'PUT', body: form });
        showToast('Product updated!');
      } else {
        await api('/admin/products', { method: 'POST', body: form });
        showToast('New product added to storefront!');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleAvail = async (p) => {
    await api(`/admin/products/${p.id}`, { method: 'PUT', body: { is_available: !p.is_available } });
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await api(`/admin/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#4B2925]">Product Management</h1>
          <p className="text-sm text-[#8B5E58]">{products.length} products live on the BiteBliss storefront</p>
        </div>
        <button onClick={openNew} className="btn-primary px-6 py-2.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer">
          <Plus className="w-4 h-4" /> Add Cake / Dessert
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products..." className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-[#F8D7E5] text-sm" />
      </div>

      <div className="bg-white rounded-3xl border border-[#FCE8EF] shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-[#8B5E58] border-b border-[#FCE8EF]">
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#FCE8EF]">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#FFF8F0]">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img src={p.image_url} alt={p.name} className="w-12 h-12 rounded-xl object-cover bg-[#FCE8EF]" />
                    <div>
                      <p className="font-bold text-[#4B2925]">{p.name}</p>
                      <p className="text-[11px] text-[#8B5E58] capitalize">{p.type} {p.is_bestseller ? '· Bestseller' : ''}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-xs">{p.category_name}</td>
                <td className="p-4 font-bold">
                  {formatINR(p.discount_price || p.base_price)}
                  {p.discount_price && <span className="text-xs text-[#9C7670] line-through ml-1.5">{formatINR(p.base_price)}</span>}
                </td>
                <td className="p-4">{p.stock}</td>
                <td className="p-4">
                  <button
                    onClick={() => toggleAvail(p)}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${p.is_available ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}
                  >
                    {p.is_available ? 'Available' : 'Unavailable'}
                  </button>
                </td>
                <td className="p-4 text-right space-x-2 whitespace-nowrap">
                  <button onClick={() => openEdit(p)} className="p-2 rounded-xl hover:bg-[#FCE8EF] text-[#4B2925] cursor-pointer"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => remove(p.id)} className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#4B2925]">{editing ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={() => setModalOpen(false)} className="p-2 rounded-full hover:bg-[#FCE8EF] cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={saveProduct} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <input required placeholder="Product Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
                <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                </select>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
                  <option value="cake">Cake</option>
                  <option value="dessert">Dessert</option>
                </select>
                <input required type="number" placeholder="Base Price (₹) *" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
                <input type="number" placeholder="Discount Price (₹)" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
                <input type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              </div>

              <input placeholder="Flavours (comma separated)" value={form.flavours} onChange={(e) => setForm({ ...form, flavours: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <input placeholder="Short Description" value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <textarea rows={3} placeholder="Full Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />

              <div className="flex items-center gap-3">
                <input required placeholder="Image URL or upload →" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="flex-1 px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FCE8EF] text-xs font-bold text-[#4B2925] cursor-pointer hover:bg-[#F8D7E5]">
                  <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload'}
                  <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                {[['is_available', 'Available'], ['is_bestseller', 'Bestseller'], ['is_new', 'New Arrival'], ['is_special_offer', 'Special Offer'], ['is_eggless_only', '100% Eggless']].map(([k, l]) => (
                  <label key={k} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={Boolean(form[k])} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} className="accent-[#C96F8E]" />
                    <span>{l}</span>
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 rounded-full bg-[#FCE8EF] text-sm font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="btn-primary px-7 py-2.5 text-sm font-bold cursor-pointer">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ CATEGORIES MANAGEMENT ============
export function AdminCategoriesPage() {
  const { showToast } = useStore();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', type: 'cake', description: '', image_url: '' });
  const [editingId, setEditingId] = useState(null);

  const load = () => api('/admin/categories').then((r) => setCategories(r.categories || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    const res = await api('/admin/uploads', { method: 'POST', body: fd });
    setForm((f) => ({ ...f, image_url: res.url }));
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api(`/admin/categories/${editingId}`, { method: 'PUT', body: form });
        showToast('Category updated!');
      } else {
        await api('/admin/categories', { method: 'POST', body: form });
        showToast('Category created!');
      }
      setEditingId(null);
      setForm({ name: '', type: 'cake', description: '', image_url: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const remove = async (id) => {
    try {
      await api(`/admin/categories/${id}`, { method: 'DELETE' });
      showToast('Category deleted.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#4B2925]">Category Management</h1>

      <form onSubmit={submit} className="bg-white rounded-3xl border border-[#FCE8EF] p-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <input required placeholder="Category Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
          <option value="cake">Cake</option>
          <option value="dessert">Dessert</option>
        </select>
        <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <div className="flex gap-2">
          <input placeholder="Image URL" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
          <label className="px-3 py-2.5 rounded-xl bg-[#FCE8EF] text-xs font-bold cursor-pointer flex items-center">
            <Upload className="w-4 h-4" />
            <input type="file" accept="image/*" onChange={upload} className="hidden" />
          </label>
        </div>
        <button type="submit" className="btn-primary py-2.5 text-sm font-bold cursor-pointer">{editingId ? 'Update' : '+ Add Category'}</button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <div key={c.id} className="bg-white rounded-3xl border border-[#FCE8EF] p-4 flex items-center gap-4 shadow-sm">
            <img src={c.image_url || '/images/bitebliss-logo.jpg'} alt={c.name} className="w-16 h-16 rounded-2xl object-cover bg-[#FCE8EF]" />
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-[#4B2925] truncate">{c.name}</p>
              <p className="text-xs text-[#8B5E58] capitalize">{c.type} · {c.product_count} items</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => { setEditingId(c.id); setForm({ name: c.name, type: c.type, description: c.description, image_url: c.image_url }); }} className="p-2 rounded-xl hover:bg-[#FCE8EF] cursor-pointer"><Edit2 className="w-4 h-4" /></button>
              <button onClick={() => remove(c.id)} className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
