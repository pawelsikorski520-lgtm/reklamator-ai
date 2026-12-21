import type { Metadata, Viewport } from 'next';
import { Manrope, Playfair_Display } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-manrope',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-playfair',
  display: 'swap',
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
});

const appUrl = process.env.APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'Reklamator AI – Twoja reklamacja gotowa w kilka minut',
    template: '%s | Reklamator AI',
  },
  description:
    'Reklamator AI pomaga polskim konsumentom napisać reklamację, odwołanie lub wezwanie do zapłaty. Zweryfikowane podstawy prawne, AI, PDF i DOCX oraz przypomnienia o terminach.',
  keywords: ['reklamacja', 'pismo reklamacyjne', 'prawa konsumenta', 'generator reklamacji', 'AI', 'Reklamator AI'],
  applicationName: 'Reklamator AI',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Reklamator AI',
  },
  formatDetection: { telephone: false },
  authors: [{ name: 'Reklamator AI' }],
  openGraph: {
    type: 'website',
    locale: 'pl_PL',
    url: '/',
    siteName: 'Reklamator AI',
    title: 'Reklamator AI – Twoja reklamacja gotowa w kilka minut',
    description: 'Twoje prawa. Nasza technologia. Twoja reklamacja gotowa w kilka minut.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Reklamator AI – Twoja reklamacja gotowa w kilka minut' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Reklamator AI – Twoja reklamacja gotowa w kilka minut',
    description: 'Twoje prawa. Nasza technologia. Twoja reklamacja gotowa w kilka minut.',
    images: ['/og-image.png'],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050d18',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={`${manrope.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}
