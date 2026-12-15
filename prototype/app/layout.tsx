import type { Metadata } from 'next';
import { Nunito_Sans, Plus_Jakarta_Sans, Source_Code_Pro } from 'next/font/google';
import './globals.css';
import { PikeStoreProvider } from '@/lib/pike-store';

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-headline',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono-code',
  display: 'swap',
});

// The public demo stays out of search results and is labelled as a prototype (spec 0001).
export const metadata: Metadata = {
  title: 'Pike Quote Builder (prototype)',
  description:
    'B2B swatch book quoting, live pricing engine, customer fabric libraries, and production configuration for Pike Textiles Ltd.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Pike Quote Builder (prototype)',
    description:
      'B2B swatch book quoting, live pricing engine, customer fabric libraries, and production configuration for Pike Textiles Ltd.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pike Quote Builder (prototype)',
    description:
      'B2B swatch book quoting, live pricing engine, customer fabric libraries, and production configuration for Pike Textiles Ltd.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={`${nunitoSans.variable} ${plusJakartaSans.variable} ${sourceCodePro.variable}`}
    >
      <body className="bg-surface text-on-surface antialiased min-h-screen" suppressHydrationWarning>
        <PikeStoreProvider>{children}</PikeStoreProvider>
      </body>
    </html>
  );
}
