'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/icons';
import { useSavedPosts } from './saved-posts';

export function SavePostButton({ postId, userId }) {
  const { ids, setSaved } = useSavedPosts(userId);
  const [error, setError] = useState(false);
  const saved = ids.includes(postId);
  if (!userId) return null;
  return <span className="inline-flex flex-wrap items-center gap-1">
    <button type="button" className="chip chip-toggle" aria-pressed={saved} aria-label={saved ? 'Remove saved post' : 'Save post'} title="Saved on this browser only" onClick={() => setError(!setSaved(postId, !saved))}>
      <Icon name="bookmark" size={13} /> {saved ? 'Saved' : 'Save'}
    </button>
    {error ? <span role="alert" className="text-2xs text-danger">Could not save on this browser.</span> : null}
  </span>;
}
