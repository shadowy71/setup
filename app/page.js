import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import PlatformPage from '@/components/public-landing/PlatformPage';
import '@/app/styles/public-landing.generated.css';
import '@/app/styles/public-landing-atmosphere.css';
import JsonLd from '@/components/seo/JsonLd';
import { publicMetadata, SITE_URL } from '@/lib/seo';

const landingMetadata = publicMetadata({
  title: 'Campus+ | PCCOE Timetables, Clubs and Campus Life',
  description: 'Discover Campus+, the independent PCCOE student platform for timetables, clubs, events, communities, marketplace and campus life.',
  canonical: '/',
  imageAlt: 'Campus+ student platform',
});
export const metadata = { ...landingMetadata, openGraph: { ...landingMetadata.openGraph, title: landingMetadata.title }, twitter: { ...landingMetadata.twitter, title: landingMetadata.title } };

// The entry varies by session and must never be cached between visitors.
export const dynamic = 'force-dynamic';

export default async function RootPage() {
  const user = await getCurrentUser();
  // The dashboard's existing gate handles onboarding and account status.
  if (user) redirect('/home');

  return (
    <>
      <JsonLd value={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Campus+', url: SITE_URL, description: 'An independent student-built platform for campus life at PCCOE.' }} />
      <noscript><style>{`[data-platform] [data-reveal], [data-platform] .photo-img { opacity: 1 !important; translate: none !important; scale: none !important; rotate: none !important; } [data-platform] .mask-reveal, [data-platform] .line-mask { clip-path: none !important; } [data-platform] .mask-reveal > *, [data-platform] .line-mask > span, [data-platform] .scrub-g { transform: none !important; opacity: 1 !important; } [data-platform] .cine-clip, [data-platform] .intro-wipe { clip-path: none !important; }`}</style></noscript>
      <PlatformPage />
    </>
  );
}
