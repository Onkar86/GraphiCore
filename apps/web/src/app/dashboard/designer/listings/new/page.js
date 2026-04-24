'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { uploadToS3 } from '@/lib/upload';
import styles from './new-listing.module.css';

export default function NewListingPage() {
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [msg, setMsg]               = useState('');

  // Form state
  const [form, setForm] = useState({
    type: 'template',
    title: '',
    shortDescription: '',
    description: '',
    price: '',
    category: '',
    tags: '',
    deliveryDays: '',
    revisionsMax: ''
  });

  // Files
  const [thumbnails, setThumbnails] = useState([]);
  const [deliverable, setDeliverable] = useState(null);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'designer')) router.push('/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    // Fetch public categories
    api.get('/categories').then((res) => {
      setCategories(res.data.data.categories || []);
      if (res.data.data.categories?.length > 0) {
        setForm((f) => ({ ...f, category: res.data.data.categories[0]._id }));
      }
    }).catch(console.error);
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleThumbnails = (e) => {
    setThumbnails(Array.from(e.target.files));
  };

  const handleDeliverable = (e) => {
    setDeliverable(e.target.files[0] || null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);

    try {
      if (form.type === 'template' && !deliverable) {
        throw new Error('Templates require a deliverable file.');
      }
      if (thumbnails.length === 0) {
        throw new Error('Please upload at least one preview image.');
      }

      setMsg('Uploading images...');
      const thumbUrls = await Promise.all(
        thumbnails.map(async (file) => {
          const { url } = await uploadToS3(file, 'public', accessToken);
          return url;
        })
      );

      let deliverableKey = null;
      if (form.type === 'template' && deliverable) {
        setMsg('Uploading deliverable file...');
        const res = await uploadToS3(deliverable, 'deliverable', accessToken);
        deliverableKey = res.key;
      }

      setMsg('Creating listing...');
      const payload = {
        ...form,
        price: Number(form.price),
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        thumbnails: thumbUrls,
        deliverableKey,
      };

      if (form.type === 'service') {
        payload.deliveryDays = Number(form.deliveryDays);
        payload.revisionsMax = Number(form.revisionsMax);
      }

      await api.post('/products', payload, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      setMsg('✅ Listing created! Pending admin approval.');
      setTimeout(() => router.push('/dashboard/designer/orders'), 2000);
    } catch (err) {
      setError(err.message || err.response?.data?.message || 'Failed to create listing.');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) return null;

  return (
    <div className="section">
      <div className={`container ${styles.container}`}>
        <h1 className={styles.title}>Create New Listing</h1>
        <p className={styles.subtitle}>Upload your design template or outline a custom service.</p>

        {error && <div className={`${styles.alert} ${styles.error}`}>{error}</div>}
        {msg && <div className={`${styles.alert} ${msg.includes('✅') ? styles.success : styles.info}`}>{msg}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          
          {/* Type Toggle */}
          <div className="form-group">
            <label className="form-label">Listing Type</label>
            <div className={styles.typeToggle}>
              <div 
                className={`${styles.typeBtn} ${form.type === 'template' ? styles.active : ''}`}
                onClick={() => setForm({ ...form, type: 'template' })}
              >
                <h3>📄 Digital Template</h3>
                <p>Instant download after purchase.</p>
              </div>
              <div 
                className={`${styles.typeBtn} ${form.type === 'service' ? styles.active : ''}`}
                onClick={() => setForm({ ...form, type: 'service' })}
              >
                <h3>🎨 Custom Service</h3>
                <p>Buyer provides requirements, you deliver work.</p>
              </div>
            </div>
          </div>

          <div className={styles.grid2}>
            <div className="form-group">
              <label className="form-label" htmlFor="title">Title</label>
              <input type="text" id="title" name="title" className="form-input" required value={form.title} onChange={handleChange} placeholder="e.g. Minimalist Logo Pack" />
            </div>
            
            <div className="form-group">
              <label className="form-label" htmlFor="category">Category</label>
              <select id="category" name="category" className="form-input" required value={form.category} onChange={handleChange}>
                <option value="" disabled>Select category</option>
                {categories.map(c => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.grid2}>
            <div className="form-group">
              <label className="form-label" htmlFor="price">Price (₹)</label>
              <input type="number" id="price" name="price" className="form-input" required min="0" value={form.price} onChange={handleChange} placeholder="999" />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tags">Tags (comma separated)</label>
              <input type="text" id="tags" name="tags" className="form-input" value={form.tags} onChange={handleChange} placeholder="logo, minimal, business" />
            </div>
          </div>

          {form.type === 'service' && (
            <div className={styles.grid2}>
              <div className="form-group">
                <label className="form-label" htmlFor="deliveryDays">Delivery Days</label>
                <input type="number" id="deliveryDays" name="deliveryDays" className="form-input" required min="1" value={form.deliveryDays} onChange={handleChange} placeholder="3" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="revisionsMax">Max Revisions</label>
                <input type="number" id="revisionsMax" name="revisionsMax" className="form-input" required min="0" value={form.revisionsMax} onChange={handleChange} placeholder="2" />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="shortDescription">Short Description (Max 200 chars)</label>
            <textarea id="shortDescription" name="shortDescription" className="form-input" rows="2" maxLength="200" required value={form.shortDescription} onChange={handleChange} placeholder="A quick summary..."></textarea>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">Full Description</label>
            <textarea id="description" name="description" className="form-input" rows="6" required value={form.description} onChange={handleChange} placeholder="Detailed description of what is included..."></textarea>
          </div>

          {/* File Uploads */}
          <div className={styles.uploadSection}>
            <div className="form-group">
              <label className="form-label">Preview Images (Multiple allowed)</label>
              <p className={styles.helpText}>These images will be visible publicly.</p>
              <input type="file" accept="image/*" multiple required onChange={handleThumbnails} className="form-input file-input" />
            </div>

            {form.type === 'template' && (
              <div className="form-group">
                <label className="form-label">Deliverable File (ZIP/PDF)</label>
                <p className={styles.helpText}>This file will be securely stored and only accessible to buyers after payment.</p>
                <input type="file" accept=".zip,.rar,.pdf,.ai,.psd" required onChange={handleDeliverable} className="form-input file-input" />
              </div>
            )}
          </div>

          <hr className={styles.divider} />

          <div className={styles.actions}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? <><span className="spinner" style={{width:'1.2rem',height:'1.2rem',borderWidth:'2px'}}></span> Processing...</> : 'Submit Listing for Approval'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
