import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { PageHeader } from '@/components/ui';
import { EventPassAcrylic } from '@/components/events/EventPassAcrylic';
import { PrintPassButton } from '@/components/events/PrintPassButton';

export const metadata = { title: 'Event pass preview', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/**
 * Development-only preview of the acrylic pass, rendered in the real app
 * shell with fictional data in the exact shape the pass route reads:
 * event.title / starts_on / start_time / end_time / location, attendee name,
 * credential (QR payload + manual code) and check-in status.
 * No Supabase calls — nothing is registered, printed or stored.
 */
export default async function EventPassPreview() {
  if (process.env.NODE_ENV !== 'development') notFound();
  const credential = 'CPX-DEV-8842-0001';
  const qr = await QRCode.toDataURL(credential, { errorCorrectionLevel: 'M', margin: 2, width: 300 });
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        className="print:hidden"
        eyebrow="Campus+ · Design preview"
        title="Event pass — acrylic concept, wired"
        description="The pass concept rendered with the real route's data shape and type system. Fictional event — dev only."
      />
      <div className="apx-scene">
        <EventPassAcrylic
          event={{
            title: 'Studio Night',
            startsOn: '2026-08-04',
            startTime: '18:00:00',
            endTime: '22:00:00',
            location: 'PCCOE · Block A, Ground Floor',
          }}
          attendee="Aarav Deshmukh"
          credential={credential}
          checkedInAt={null}
          qrDataUrl={qr}
        />
      </div>
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <p className="text-2xs text-muted">
          Live data version at <code>{"/campus/events/{id}/passes/{ticket}"}</code> — Supabase-backed, confirmed
          registrations only.
        </p>
        <PrintPassButton />
      </div>
    </div>
  );
}
