import WrappedExperience from '@/components/wrapped/WrappedExperience';
import './wrapped.css';

export const metadata = {
  title: 'Campus+ Wrapped — The First Chapter',
  description: 'Three months. One campus. A thousand little moments. Explore the first chapter of Campus+.',
  alternates: { canonical: '/wrapped' },
  openGraph: { title: 'Campus+ Wrapped — The First Chapter', description: 'Three months. One campus. A thousand little moments.', url: '/wrapped', type: 'website', images: [{ url: '/wrapped/opengraph-image', width: 1200, height: 630, alt: 'Campus+ Wrapped — The First Chapter' }] },
  twitter: { card: 'summary_large_image', title: 'Campus+ Wrapped — The First Chapter', description: 'Three months. One campus. A thousand little moments.', images: ['/wrapped/opengraph-image'] },
};
export default function WrappedPage() { return <WrappedExperience />; }
