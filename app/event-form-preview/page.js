import { notFound } from 'next/navigation';
import { GhostTicketForm } from '@/components/events/GhostTicketForm';
import { ClassicTicketForm } from '@/components/events/TicketRegistrationForm';

export const metadata = { title: 'Event form demo', robots: { index: false, follow: false } };

/** Development-only, fictional data: the demo never registers or previews coupons. */
export default function EventFormPreview() {
  if (process.env.NODE_ENV !== 'development') notFound();
  const questions = [
    { id: 'q_12345678', label: 'Which branch are you in?', type: 'short', required: true, min_length: 2, max_length: 100 },
    { id: 'q_87654321', label: 'What are you interested in?', type: 'multiple', required: true, options: ['Design', 'Technology', 'Community'] },
    { id: 'q_abcdefgh', label: 'What year are you in?', type: 'dropdown', required: false, options: ['First year', 'Second year', 'Third year', 'Fourth year'] },
  ];
  return <main className="mx-auto flex max-w-2xl flex-col gap-5 p-4 sm:p-8">
    <p className="rounded-lg border border-rule-2 bg-paper-2 px-3 py-2 text-xs font-medium text-muted" role="status">BUILD S1 · includes the slide-to-confirm width fix — if you can read this line, you are on the new build. If the slide is still a sliver, screenshot this line with it.</p>
    <div><p className="text-sm font-semibold uppercase tracking-wider text-muted">Campus+ · Demo preview</p><h1 className="mt-2 text-3xl font-semibold">Event registration forms</h1><p className="mt-2 text-sm text-muted">Sample questions and pricing for a fictional event. No registration or payment is made.</p></div>
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Guided (ghost) flow</h2>
      <GhostTicketForm eventId="demo-ghost" demo profile={{ display_name: 'Demo Student', account_type: 'student' }} pricePaise={25000} questions={questions} />
    </div>
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Classic flow — ends in a slide-to-confirm</h2>
      <p className="text-sm text-muted">Fill the details, press “Review details”, then drag the liquid knob to commit.</p>
      <ClassicTicketForm eventId="demo-classic" demo profile={{ display_name: 'Demo Student', account_type: 'student' }} pricePaise={25000} questions={questions} />
    </div>
  </main>;
}
