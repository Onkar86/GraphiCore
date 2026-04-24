'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { openRazorpayCheckout } from '@/lib/razorpay';
import styles from './product.module.css';

export default function ProductDetailPage() {
  const { id }    = useParams();
  const router    = useRouter();
  const { user, accessToken } = useAuthStore();

  const [product, setProduct]     = useState(null);
  const [reviews, setReviews]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [buying,  setBuying]      = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [message, setMessage]     = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data.data.product);
        setReviews(data.data.reviews);
      } catch { router.push('/products'); }
      finally  { setLoading(false); }
    };
    fetch();
  }, [id, router]);

  const handleBuy = async () => {
    if (!user) { router.push('/login'); return; }
    setBuying(true);
    setMessage('');
    try {
      // 1. Create order
      const { data } = await api.post('/orders', { productId: product._id }, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const { orderId, razorpayOrderId, amount, productName } = data.data;

      // 2. Open Razorpay widget
      const payment = await openRazorpayCheckout({
        razorpayOrderId, amount, productName, user,
      });

      // 3. Verify on backend
      await api.post('/orders/verify', {
        orderId,
        razorpayOrderId: payment.razorpayOrderId,
        razorpayPaymentId: payment.razorpayPaymentId,
        razorpaySignature: payment.razorpaySignature,
      }, { headers: { Authorization: `Bearer ${accessToken}` } });

      setMessage('✅ Payment successful! Redirecting to your orders…');
      setTimeout(() => router.push('/dashboard/buyer/orders'), 2000);
    } catch (err) {
      if (err.message === 'Payment dismissed') {
        setMessage('Payment was cancelled.');
      } else {
        setMessage(err.response?.data?.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setBuying(false);
    }
  };

  if (loading) return <div className="page-loader"><div className="spinner" style={{width:'3rem',height:'3rem'}} /></div>;
  if (!product) return null;

  const price   = product.discountPrice ?? product.price;
  const hasDisc = product.discountPrice !== null && product.discountPrice < product.price;

  return (
    <div className="section">
      <div className="container">
        <div className={styles.layout}>
          {/* ── Left: Images ── */}
          <div className={styles.gallery}>
            <div className={styles.mainImg}>
              {product.thumbnails?.[activeImg] ? (
                <Image
                  src={product.thumbnails[activeImg]}
                  alt={product.title}
                  fill style={{ objectFit: 'cover' }}
                  unoptimized
                />
              ) : (
                <div className={styles.imgPlaceholder}>{product.type === 'service' ? '🎨' : '📄'}</div>
              )}
            </div>
            {product.thumbnails?.length > 1 && (
              <div className={styles.thumbRow}>
                {product.thumbnails.map((url, i) => (
                  <button
                    key={i}
                    className={`${styles.thumbBtn} ${i === activeImg ? styles.thumbActive : ''}`}
                    onClick={() => setActiveImg(i)}
                  >
                    <Image src={url} alt="" fill style={{ objectFit: 'cover' }} unoptimized />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Right: Info + Purchase ── */}
          <div className={styles.info}>
            <div className={styles.meta}>
              <span className={`badge ${product.type === 'service' ? 'badge-primary' : 'badge-muted'}`}>
                {product.type}
              </span>
              <span className={`badge badge-muted`}>{product.category?.name}</span>
            </div>

            <h1 className={styles.title}>{product.title}</h1>

            <div className={styles.designerRow}>
              <div className={styles.designerAvatar}>
                {product.designer?.avatar
                  ? <Image src={product.designer.avatar} alt="" fill style={{objectFit:'cover'}} unoptimized />
                  : product.designer?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <p className={styles.designerName}>{product.designer?.name}</p>
                <p className={styles.designerLabel}>Designer</p>
              </div>
            </div>

            {/* Rating */}
            <div className={styles.ratingRow}>
              {[1,2,3,4,5].map((n) => (
                <span key={n} className={`star ${n <= Math.round(product.stats?.rating) ? '' : 'empty'}`}>★</span>
              ))}
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginLeft: '0.4rem' }}>
                {product.stats?.rating?.toFixed(1)} · {product.stats?.reviewCount} reviews · {product.stats?.downloads} downloads
              </span>
            </div>

            <p className={styles.description}>{product.shortDescription || product.description.slice(0, 200) + '…'}</p>

            {/* Tags */}
            {product.tags?.length > 0 && (
              <div className={styles.tags}>
                {product.tags.map((t) => (
                  <span key={t} className="badge badge-muted">#{t}</span>
                ))}
              </div>
            )}

            {/* Buy Box */}
            <div className={`${styles.buyBox} glass`}>
              <div className={styles.priceRow}>
                {hasDisc && <span className={styles.originalPrice}>₹{product.price}</span>}
                <span className={styles.price}>₹{price}</span>
                {hasDisc && (
                  <span className="badge badge-success">
                    {Math.round((1 - price/product.price) * 100)}% OFF
                  </span>
                )}
              </div>

              {product.type === 'service' && product.deliveryDays && (
                <p className={styles.delivery}>⏱ Delivered in {product.deliveryDays} days · {product.revisionsMax} revisions</p>
              )}

              {message && (
                <div className={`${styles.msg} ${message.startsWith('✅') ? styles.msgSuccess : styles.msgError}`}>
                  {message}
                </div>
              )}

              <button
                className="btn btn-primary w-full btn-lg"
                onClick={handleBuy}
                disabled={buying}
              >
                {buying
                  ? <><span className="spinner" style={{width:'1rem',height:'1rem'}} /> Processing…</>
                  : product.type === 'template' ? `Buy Now · ₹${price}` : `Order Now · ₹${price}`}
              </button>

              <p className={styles.guarantee}>🔒 Secure payment · Instant download</p>
            </div>
          </div>
        </div>

        {/* ── Full Description ── */}
        <div className={styles.fullDesc}>
          <h2>About this {product.type}</h2>
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: '1.8', color: 'var(--color-text-muted)' }}>
            {product.description}
          </p>
        </div>

        {/* ── Reviews ── */}
        {reviews.length > 0 && (
          <div className={styles.reviewsSection}>
            <h2>Reviews ({product.stats?.reviewCount})</h2>
            <div className={styles.reviewsList}>
              {reviews.map((r) => (
                <div key={r._id} className={`${styles.reviewCard} card card-body`}>
                  <div className={styles.reviewHeader}>
                    <div className={styles.reviewerAvatar}>
                      {r.reviewer?.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className={styles.reviewerName}>{r.reviewer?.name}</p>
                      <div className={styles.reviewStars}>
                        {[1,2,3,4,5].map((n) => (
                          <span key={n} className={`star ${n <= r.rating ? '' : 'empty'}`} style={{fontSize:'0.85rem'}}>★</span>
                        ))}
                      </div>
                    </div>
                    <span className={styles.reviewDate}>{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                  <p className={styles.reviewComment}>{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
