import Link from 'next/link';
import Image from 'next/image';
import styles from './ProductCard.module.css';

function StarRating({ rating, count }) {
  return (
    <div className={styles.stars}>
      {[1,2,3,4,5].map((n) => (
        <span key={n} className={`star ${n <= Math.round(rating) ? '' : 'empty'}`}>★</span>
      ))}
      <span className={styles.ratingText}>{rating?.toFixed(1)} ({count})</span>
    </div>
  );
}

export default function ProductCard({ product }) {
  const price   = product.discountPrice ?? product.price;
  const hasDisc = product.discountPrice !== null && product.discountPrice < product.price;

  return (
    <Link href={`/products/${product._id}`} className={`${styles.card} card`}>
      {/* Thumbnail */}
      <div className={styles.thumb}>
        {product.thumbnails?.[0] ? (
          <Image
            src={product.thumbnails[0]}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            style={{ objectFit: 'cover' }}
            unoptimized
          />
        ) : (
          <div className={styles.placeholder}>
            <span>{product.type === 'service' ? '🎨' : '📄'}</span>
          </div>
        )}

        {/* Type badge */}
        <span className={`${styles.typeBadge} badge ${product.type === 'service' ? 'badge-primary' : 'badge-muted'}`}>
          {product.type}
        </span>
      </div>

      {/* Body */}
      <div className="card-body">
        <p className={styles.designer}>{product.designer?.name || 'Designer'}</p>
        <h3 className={styles.title}>{product.title}</h3>

        <StarRating rating={product.stats?.rating} count={product.stats?.reviewCount} />

        <div className={styles.footer}>
          <div className={styles.price}>
            {hasDisc && (
              <span className={styles.originalPrice}>₹{product.price}</span>
            )}
            <span className={styles.currentPrice}>₹{price}</span>
          </div>
          {product.type === 'service' && product.deliveryDays && (
            <span className={styles.delivery}>⏱ {product.deliveryDays}d</span>
          )}
        </div>
      </div>
    </Link>
  );
}
