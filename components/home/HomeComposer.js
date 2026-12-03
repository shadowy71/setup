'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PostComposer } from '@/components/posts/PostComposer';
import { Notice } from '@/components/ui';

/** The sidebar's Create shortcuts open the same composer used on Home. */
export function HomeComposer({ canPost = true, authorName, authorUsername, onCreated }) {
  const [requestedKind, setRequestedKind] = useState(null);
  const [scrolledAway, setScrolledAway] = useState(false);
  const engaged = useRef(false);
  const root = useRef(null);
  const params = useSearchParams();
  const compose = params.get('compose');
  const hidden = canPost && scrolledAway;
  useEffect(() => {
    let lastY = window.scrollY;
    let direction = 0;
    let travel = 0;
    let lockedUntil = 0;
    let isHidden = false;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      lastY = y;
      if (engaged.current) return;
      if (y <= 80) {
        direction = 0;
        travel = 0;
        if (isHidden) { isHidden = false; setScrolledAway(false); lockedUntil = Date.now() + 280; }
        return;
      }
      if (Date.now() < lockedUntil) return;
      const nextDirection = Math.sign(delta);
      if (!nextDirection) return;
      if (direction !== nextDirection) { direction = nextDirection; travel = 0; }
      travel += Math.abs(delta);
      if (travel < 32) return;
      travel = 0;
      const shouldHide = nextDirection > 0;
      if ((!shouldHide || y > 120) && isHidden !== shouldHide) {
        isHidden = shouldHide;
        setScrolledAway(shouldHide);
        // Ignore scroll anchoring caused by the collapse itself, avoiding oscillation.
        lockedUntil = Date.now() + 280;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!canPost || !['post', 'poll', 'discussion'].includes(compose)) return;
    engaged.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setScrolledAway(false);
    setRequestedKind({ kind: compose });
    const timer = window.setTimeout(() => {
      root.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      root.current?.querySelector(compose === 'post' ? '#post-body' : '#post-title')?.focus({ preventScroll: true });
      // Clear the one-shot intent so selecting the same action again still works.
      const url = new URL(window.location.href);
      url.searchParams.delete('compose');
      window.history.replaceState(window.history.state, '', url);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [compose, canPost]);
  return (
    <div className="home-composer" ref={root} data-scroll-hidden={hidden} inert={hidden} onFocusCapture={() => { engaged.current = true; }} onClickCapture={() => { engaged.current = true; }} onChangeCapture={() => { engaged.current = true; }}>
      <div className="home-composer__collapse"><div className="home-composer__content">
      {!canPost ? <Notice tone="neutral" icon="lock">Your account cannot publish posts right now.</Notice> : (
        <PostComposer authorName={authorName} authorUsername={authorUsername} onCreated={onCreated} defaultKind={requestedKind?.kind || 'post'} requestedKind={requestedKind} />
      )}
      </div></div>
    </div>
  );
}
