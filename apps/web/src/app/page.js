import Link from 'next/link';
import styles from './home.module.css';

export const metadata = {
  title: 'GraphicsWale — Premium Design Templates & Services',
  description: 'Buy ready-made design templates or hire top designers for custom work. Social media, logo, branding and more.',
};

const FEATURED_CATEGORIES = [
  { name: 'Social Media', icon: '📱', slug: 'social-media' },
  { name: 'Logo Design',  icon: '✏️', slug: 'logo-design'  },
  { name: 'Branding',     icon: '🎨', slug: 'branding'     },
  { name: 'Flyers',       icon: '📄', slug: 'flyers'       },
  { name: 'Wedding',      icon: '💍', slug: 'wedding'      },
  { name: 'Business',     icon: '💼', slug: 'business'     },
];

const STATS = [
  { value: '10,000+', label: 'Design Templates' },
  { value: '2,500+',  label: 'Happy Buyers'    },
  { value: '500+',    label: 'Pro Designers'   },
  { value: '₹299',    label: 'Starting Price'  },
];

export default function HomePage() {
  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className={styles.heroBg} />
        <div className="container text-center">
          <span className={styles.heroBadge}>🚀 India&apos;s #1 Design Marketplace</span>
          <h1 className={styles.heroTitle}>
            Premium designs for{' '}
            <span className="gradient-text">every business</span>
          </h1>
          <p className={styles.heroSub}>
            Browse 10,000+ templates or hire expert designers for custom work.
            Download instantly. Look professional. Grow faster.
          </p>
          <div className={styles.heroCTA}>
            <Link href="/products" className="btn btn-primary btn-lg">
              Browse Templates
            </Link>
            <Link href="/products?type=service" className="btn btn-outline btn-lg">
              Hire a Designer
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats ─────────────────────────────────────────────────────────── */}
      <section className={styles.statsSection}>
        <div className="container">
          <div className={styles.statsGrid}>
            {STATS.map((s) => (
              <div key={s.label} className={styles.statCard}>
                <span className={styles.statValue}>{s.value}</span>
                <span className={styles.statLabel}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Categories ────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">Browse by Category</h2>
          <p className="section-sub">Find exactly what your brand needs</p>
          <div className={styles.catGrid}>
            {FEATURED_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/products?category=${cat.slug}`}
                className={`${styles.catCard} card`}
              >
                <span className={styles.catIcon}>{cat.icon}</span>
                <span className={styles.catName}>{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ──────────────────────────────────────────────────── */}
      <section className={`section ${styles.howSection}`}>
        <div className="container">
          <h2 className="section-title text-center">How it works</h2>
          <p className="section-sub text-center">Get your design in 3 simple steps</p>
          <div className={styles.stepsGrid}>
            {[
              { n:'01', title:'Browse & Choose', desc:'Explore thousands of templates or post a custom design request.' },
              { n:'02', title:'Pay Securely',    desc:'Checkout with Razorpay. 100% secure payments. Instant confirmation.' },
              { n:'03', title:'Download & Use',  desc:'Instantly download your files or receive custom work from designers.' },
            ].map((step) => (
              <div key={step.n} className={styles.stepCard}>
                <span className={styles.stepNum}>{step.n}</span>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ────────────────────────────────────────────────────── */}
      <section className={styles.ctaBanner}>
        <div className="container text-center">
          <h2>Are you a designer?</h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
            Join our marketplace and sell your templates worldwide.
          </p>
          <Link href="/register" className="btn btn-primary btn-lg mt-3">
            Start Selling Today
          </Link>
        </div>
      </section>
    </>
  );
}
