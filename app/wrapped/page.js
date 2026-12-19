import WrappedExperience from '@/components/wrapped/WrappedExperience';
import './wrapped.css';

export const metadata = {
  title: 'Campus+ Wrapped — The First Chapter',
  description: 'Three months. One campus. A thousand little moments. Explore the first chapter of Campus+.',
  alternates: { canonical: '/wrapped' },
  robots: { index: true, follow: true },
  openGraph: { title: 'Campus+ Wrapped — The First Chapter', description: 'Three months. One campus. A thousand little moments.', url: '/wrapped', type: 'website', siteName: 'Campus+', locale: 'en_IN', images: [{ url: '/wrapped/opengraph-image', width: 1200, height: 630, alt: 'Campus+ Wrapped — The First Chapter' }] },
  twitter: { card: 'summary_large_image', title: 'Campus+ Wrapped — The First Chapter', description: 'Three months. One campus. A thousand little moments.', images: [{ url: '/wrapped/opengraph-image', alt: 'Campus+ Wrapped — The First Chapter' }] },
};
export default function WrappedPage() { return <WrappedExperience />; }
