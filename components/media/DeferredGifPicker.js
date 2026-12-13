'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui';
import { Icon } from '@/components/ui/icons';

const Picker = dynamic(() => import('./GifPicker').then((module) => module.GifPicker), {
  ssr: false,
  loading: () => <span role="status" className="text-2xs text-muted">Loading GIF search…</span>,
});

/** Defer the search client until it is requested; display and remove a restored GIF immediately. */
export function DeferredGifPicker({ onPick, onRemove = null, value = null, label = 'GIF' }) {
  const [activated, setActivated] = useState(false);
  if (activated) return <Picker onPick={onPick} onRemove={onRemove} value={value} label={label} initialOpen />;
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2">
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" icon="image" aria-expanded={false} onClick={() => setActivated(true)}>
          {value ? 'Change GIF' : label}
        </Button>
        {value && onRemove ? <Button type="button" variant="ghost" size="sm" icon="close" onClick={onRemove}>Remove</Button> : null}
      </div>
      {value ? <p className="flex items-center gap-1.5 text-2xs text-muted"><Icon name="check" size={13} className="text-success" />GIF attached{value.title ? `: ${value.title}` : ''}</p> : null}
    </div>
  );
}
