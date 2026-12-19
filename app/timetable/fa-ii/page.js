import { redirect } from 'next/navigation';

// Preserve existing links while replacing the expired assessment page.
export default function FormerFaIIPage() {
  redirect('/timetable/sa');
}
