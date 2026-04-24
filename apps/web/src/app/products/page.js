import { Suspense } from 'react';
import ProductsPageClient from './ProductsPageClient';

export const metadata = {
  title:       'Browse Designs — GraphicsWale',
  description: 'Explore thousands of design templates and services from top Indian designers.',
};

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="page-loader">
        <div className="spinner" style={{ width: '3rem', height: '3rem' }} />
      </div>
    }>
      <ProductsPageClient />
    </Suspense>
  );
}
