'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import styles from './products.module.css';

const SORT_OPTIONS = [
  { value: '-createdAt',      label: 'Newest'       },
  { value: '-stats.downloads',label: 'Most Popular' },
  { value: 'price',           label: 'Price: Low'   },
  { value: '-price',          label: 'Price: High'  },
  { value: '-stats.rating',   label: 'Top Rated'    },
];

export default function ProductsPageClient() {
  const searchParams = useSearchParams();

  const [products,    setProducts]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [pagination,  setPagination]  = useState({});
  const [page,        setPage]        = useState(1);
  const [sort,        setSort]        = useState('-createdAt');
  const [search,      setSearch]      = useState('');
  const [searchInput, setSearchInput] = useState('');

  const type     = searchParams.get('type')     || '';
  const category = searchParams.get('category') || '';

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 12, sort });
      if (type)     params.set('type',     type);
      if (category) params.set('category', category);
      if (search)   params.set('search',   search);

      const { data } = await api.get(`/products?${params}`);
      setProducts(data.data.products);
      setPagination(data.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, type, category]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  return (
    <div className="section">
      <div className="container">
        {/* Header */}
        <div className={styles.pageHeader}>
          <div>
            <h1>{type === 'service' ? 'Design Services' : type === 'template' ? 'Templates' : 'All Designs'}</h1>
            <p style={{ color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
              {pagination.total ? `${pagination.total} results` : 'Browse our collection'}
            </p>
          </div>

          <form onSubmit={handleSearch} className={styles.searchForm}>
            <input
              type="text"
              className={`form-input ${styles.searchInput}`}
              placeholder="Search designs…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">Search</button>
          </form>
        </div>

        {/* Filter Bar */}
        <div className={styles.filterBar}>
          <div className={styles.typeFilter}>
            {['', 'template', 'service'].map((t) => (
              <Link
                key={t || 'all'}
                href={t ? `/products?type=${t}` : '/products'}
                className={`${styles.filterBtn} ${type === t ? styles.filterActive : ''}`}
              >
                {t === '' ? 'All' : t === 'template' ? 'Templates' : 'Services'}
              </Link>
            ))}
          </div>
          <select
            className={`form-input ${styles.sortSelect}`}
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="page-loader"><div className="spinner" style={{ width: '3rem', height: '3rem' }} /></div>
        ) : products.length === 0 ? (
          <div className={styles.empty}>
            <p>No products found. Try different filters.</p>
            <Link href="/products" className="btn btn-outline mt-2">Clear Filters</Link>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className={styles.pagination}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >← Prev</button>
            <span className={styles.pageInfo}>Page {page} of {pagination.pages}</span>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              disabled={page === pagination.pages}
            >Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
