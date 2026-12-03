import { notFound } from 'next/navigation';
import Link from 'next/link';
import '@/app/styles/sections.css';
import { AppShell } from '@/components/layout/AppShell';
import { CampusDiscovery } from '@/components/explore/CampusDiscovery';
import { PageHeader, Notice, SectionHeader, EmptyState } from '@/components/ui';
import { Icon } from '@/components/ui/icons';

const sampleClubs = [
  { id: 'demo-gdg', slug: 'gdg-campus', name: 'GDG on Campus', club_category: 'Technical', organization_type: 'technical_club', description: 'A community for students building and learning with technology.', member_count: 120, admin_assigned: true, verification_status: 'source_checked' },
  { id: 'demo-acm', slug: 'acm-pccoe', name: 'ACM PCCOE', club_category: 'Technical', organization_type: 'professional_chapter', description: 'Explore computing, workshops and student-led projects.', member_count: 95, admin_assigned: true, verification_status: 'source_checked' },
  { id: 'demo-kratos', slug: 'team-kratos-racing-electric', name: 'Kratos Racing Electric', club_category: 'Collegiate Team', organization_type: 'collegiate_team', description: 'Students collaborating on electric motorsport and engineering.', member_count: 46, admin_assigned: true, verification_status: 'source_checked' },
  { id: 'demo-aimsa', slug: 'aimsa', name: 'AIMSA', club_category: 'Department Association', organization_type: 'department_association', description: 'Students discovering artificial intelligence and machine learning.', member_count: 80, admin_assigned: true, verification_status: 'source_checked' },
];

export default function ExplorePreview() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <AppShell user={{ username: 'demo_student', displayName: 'Demo student', roles: [] }}>
    <div className="campus-experience campus-experience--explore flex flex-col gap-6">
      <Notice tone="neutral"><strong>Demo preview:</strong> Fictional club descriptions and counts; links point to the actual club routes.</Notice>
      <PageHeader title="Explore" eyebrow="Your campus, in motion" description="Find your people, follow what is happening, and uncover the next thing worth joining." />
      <form action="/explore" method="get" role="search" className="discover-search"><button type="submit" className="discover-search__icon" aria-label="Search Campus+"><Icon name="search" size={19} /></button><label className="sr-only" htmlFor="preview-discovery-query">Search Campus+</label><input id="preview-discovery-query" name="q" type="search" minLength={2} maxLength={80} placeholder="Try robotics, open mic, study partners…" /><span className="discover-search__hint">Search campus life</span></form>
      <CampusDiscovery clubs={sampleClubs} events={[]} hosts={new Map()} interests={[]} />
      <section aria-label="Trending" className="flex flex-col gap-3"><SectionHeader title="Trending now" description="Deterministic score from reactions and comments in the recent window — no algorithm, no AI." /><EmptyState icon="sparkle" title="No trending posts yet" description="Preview only." /></section>
      <Link href="/clubs" className="text-sm underline">Browse all clubs</Link>
    </div>
  </AppShell>;
}
