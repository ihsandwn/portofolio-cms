import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { template } from '../../shared/template';
import '../../shared/editorial.css';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const { icon } = template(await headers());
  return {
    title: 'Customer feedback · AI Lab · Ichsan Dwi Nugraha',
    icons: { icon },
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { name } = template(await headers());
  return <html lang="en" data-template={name}><body>{children}</body></html>;
}
