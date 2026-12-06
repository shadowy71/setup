'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ROUTES } from '@/lib/constants';
import { Button, EmptyState } from '@/components/ui';
import { useSavedPosts } from '@/components/posts/saved-posts';

export function SavedFeed({ userId, feed }) {
  const { ids, setSaved } = useSavedPosts(userId);
  const [error, setError] = useState(false);
  const current = new Map(feed.filter(item => item.post?.id).map(item => [item.post.id, item.post]));
  return <section aria-label="Saved posts" className="flex flex-col gap-3">
    <p className="text-xs text-muted">Saved on this browser only, for this account. Posts may become unavailable if they are removed or access changes.</p>
    {error ? <p role="alert" className="text-xs text-danger">Could not update saved posts on this browser.</p> : null}
    {!ids.length ? <EmptyState className="home-feed-empty" icon="archive" title="No saved posts yet" description="Use Save on a post to find it here later on this browser." /> : null}
    {ids.map((id) => { const post = current.get(id); const text = post?.title || post?.body;
      return <article key={id} className="card p-4 flex items-center justify-between gap-4">
        <Link href={ROUTES.post(id)} prefetch={false} className="min-w-0 text-sm font-semibold hover:underline">{text ? `${text.slice(0, 120)}${text.length > 120 ? '…' : ''}` : 'Open saved post'}</Link>
        <Button variant="ghost" size="sm" onClick={() => setError(!setSaved(id, false))} aria-label="Remove saved post">Remove</Button>
      </article>;
    })}
  </section>;
}
