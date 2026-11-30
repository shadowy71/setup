import { notFound } from 'next/navigation';
import { GhostTicketForm } from '@/components/events/GhostTicketForm';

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
    <div><p className="text-sm font-semibold uppercase tracking-wider text-muted">Campus+ · Demo preview</p><h1 className="mt-2 text-3xl font-semibold">Guided event registration</h1><p className="mt-2 text-sm text-muted">Sample questions and pricing for a fictional event. No registration or payment is made.</p></div>
    <GhostTicketForm eventId="demo" demo profile={{ display_name: 'Demo Student', account_type: 'student' }} pricePaise={25000} questions={questions} />
  </main>;
}
