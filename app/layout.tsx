import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Gourpin | My Private Gourmet Guide',
  description: '自分だけの特別な一皿をストックする、プライベート・グルメガイド',
  manifest: '/manifest.json',
  themeColor: '#6B7F5A',
  appleWebApp: {
    title: 'Gourpin',
    statusBarStyle: 'default',
    capable: true,
  },
  icons: {
    apple: '/icon-192.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja" className="scroll-smooth">
      <body className="antialiased">{children}</body>
    </html>
  )
}


