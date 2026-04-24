import './globals.css';
import { Inter } from 'next/font/google';
import AuthProvider from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'], variable: '--inter' });

export const metadata = {
  title:       'GraphicsWale — Design Marketplace & Services',
  description: 'Buy premium design templates or order custom designs from top designers in India.',
  keywords:    'design templates, graphic design, logo design, social media templates, India',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <AuthProvider>
          <Navbar />
          <main style={{ paddingTop: 'var(--navbar-h)' }}>
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
