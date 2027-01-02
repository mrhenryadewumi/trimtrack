import type { Metadata, Viewport } from 'next'
import './globals.css'
import LaunchBanner from '@/components/LaunchBanner'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.trimtrack.fit'),
  title: 'TrimTrack - The calorie tracker that understands your food',
  description: 'AI calorie tracking for food from around the world, African dishes included. Scan your meal, get instant calories, and lose weight eating food you love. Completely free.',
  keywords: ['calorie tracker', 'AI food scanner', 'food diary', 'weight loss app', 'photo calorie counter', 'African food calories', 'jollof rice calories'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TrimTrack',
  },
  openGraph: {
    title: 'TrimTrack - The calorie tracker that understands your food',
    description: 'AI calorie tracking for food from around the world, African dishes included. Completely free. No credit card.',
    type: 'website',
    url: 'https://www.trimtrack.fit',
    siteName: 'TrimTrack',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'TrimTrack, the calorie tracker that understands your food' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TrimTrack - The calorie tracker that understands your food',
    description: 'AI calorie tracking for food from around the world, African dishes included. Completely free.',
    images: ['/og.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: '#0a1310',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#0a1310" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="TrimTrack" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="min-h-screen bg-[#0a1310] text-white">
        <LaunchBanner />
        {children}
        <script dangerouslySetInnerHTML={{ __html: `
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js').catch(function(err) {
                console.log('SW registration failed:', err);
              });
            });
          }
        `}} />
      </body>
    </html>
  )
}
