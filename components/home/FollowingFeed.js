'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, EmptyState, Notice } from '@/components/ui';
import { PostCard } from '@/components/posts/PostCard';
import { StreamSlot } from '@/components/home/StreamItem';
import { useLiveFeed } from '@/components/layout/LiveFeedProvider';

/** A separate viewer-scoped page window: never mix discovery results into it. */
export function FollowingFeed({ currentUserId, canModerate }) {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const sequence = useRef(0);
  const sentinel = useRef(null);
  const pageRef = useRef(null);
  const inFlight = useRef(false);
  const armed = useRef(true);
  const retryRef = useRef({ offset: 0, refresh: false });
  const { subscribe } = useLiveFeed();

  const load = useCallback(async (offset = 0, { refresh = false } = {}) => {
    if (inFlight.current && !refresh) return;
    retryRef.current = { offset, refresh };
    const request = ++sequence.current;
    inFlight.current = true;
    setBusy(true);
    setError(false);
    try {
      // Revalidate the entire loaded depth on live/follow changes. This preserves
      // content until the server authoritatively confirms the replacement and
      // avoids retaining rows the viewer may no longer be allowed to see.
      const lastOffset = refresh ? (pageRef.current?.offset || 0) : offset;
      const pages = [];
      let finalPage = null;
      for (let cursor = refresh ? 0 : offset; cursor <= lastOffset;) {
        const response = await fetch(`/api/home/feed?mode=following&offset=${cursor}`, { cache: 'no-store' });
        if (response.status === 401 || response.status === 403) {
          if (request === sequence.current) { setPosts([]); setPage(null); pageRef.current = null; }
          throw new Error('Following feed access denied');
        }
        if (!response.ok) throw new Error('Following feed unavailable');
        const payload = await response.json();
        if (!payload.ok || !Array.isArray(payload.posts) || !payload.page || Number(payload.page.offset) !== cursor || !(payload.page.limit > 0)) throw new Error('Invalid feed');
        if (request !== sequence.current) return;
        pages.push(...payload.posts);
        finalPage = payload.page;
        if (!refresh || !payload.page.hasMore) break;
        cursor += payload.page.limit;
      }
      if (request !== sequence.current || !finalPage) return;
      setPosts((previous) => {
        const prior = refresh || offset === 0 ? [] : previous;
        const seen = new Set(prior.map((post) => String(post.id)));
        const added = [];
        for (const post of pages) {
          if (!post?.id || seen.has(String(post.id))) continue;
          seen.add(String(post.id));
          added.push(post);
        }
        return [...prior, ...added];
      });
      pageRef.current = finalPage;
      setPage(finalPage);
    } catch {
      if (request === sequence.current) setError(true);
    } finally {
      if (request === sequence.current) { inFlight.current = false; setBusy(false); }
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const refresh = (event) => {
      if (event?.reason === 'removed' && Array.isArray(event.postIds)) {
        const removed = new Set(event.postIds.map(String));
        setPosts((current) => current.filter((post) => !removed.has(String(post.id))));
      }
      void load(0, { refresh: true });
    };
    const onFollow = (event) => {
      const { profileId, following } = event.detail || {};
      if (profileId && following === false) setPosts((current) => current.filter((post) => post.author_id !== profileId));
      refresh();
    };
    window.addEventListener('campus:follow-change', onFollow);
    const unsubscribe = subscribe(refresh);
    return () => { sequence.current += 1; inFlight.current = false; window.removeEventListener('campus:follow-change', onFollow); unsubscribe(); };
  }, [load, subscribe]);

  // Require a new intersection after every automatic request; the button is
  // retained for keyboard users and for a sentinel that stays in view.
  useEffect(() => {
    const target = sentinel.current;
    if (!target || !page?.hasMore || error || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) armed.current = true;
        else if (armed.current && !inFlight.current) {
          armed.current = false;
          void load(pageRef.current.offset + pageRef.current.limit);
        }
      }
    }, { rootMargin: '200px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [error, load, page?.hasMore]);

  return (
    <section className="flex flex-col gap-4" aria-label="Following feed" aria-busy={busy}>
      {busy && !page ? <p role="status" className="text-sm text-muted">Loading your Following feed…</p> : null}
      {error ? <div><Notice tone="warning" icon="flag">The Following feed could not be loaded.</Notice><Button variant="secondary" size="sm" onClick={() => { void load(retryRef.current.offset, { refresh: retryRef.current.refresh }); }}>Try again</Button></div> : null}
      {page && !posts.length && !busy && !error ? (
        <EmptyState className="home-feed-empty" icon="sparkle" title="Your Following feed is empty." description="Follow students and discover what they're sharing on campus." action={<Link href="/explore" className="text-xs font-semibold text-accent-ink hover:underline">Explore →</Link>} />
      ) : null}
      <div className="home-stream">
        {posts.map((post, index) => (
          <StreamSlot key={post.id} kind={post.kind} order={index}>
            <PostCard variant="stream" showFollow={false} post={{ ...post, following_by_me: true }} currentUserId={currentUserId} canModerate={canModerate} reactions={{ count: post.reaction_count || 0, mine: Boolean(post.reacted_by_me) }} poll={post.poll} />
          </StreamSlot>
        ))}
      </div>
      {page?.hasMore ? <div ref={sentinel} aria-hidden="true" /> : null}
      {page?.hasMore ? <Button variant="secondary" size="sm" disabled={busy} onClick={() => { void load(page.offset + page.limit); }}>{busy ? 'Loading more…' : 'Show more'}</Button> : null}
    </section>
  );
}
