'use client';

import Link from 'next/link';
import { ROUTES } from '@/lib/constants';
import Carousel from './Carousel';

// The Home stream mixes posts with notices, events and other entries. Use only
// already-loaded, visible feed data, with the same destinations as StreamItem.
function highlight(item) {
  const post = item.post;
  if (post) {
    if (!post.id || ['deleted', 'hidden', 'removed'].includes(post.status) || !(post.title || post.body)) return null;
    return { key: `post:${post.id}`, href: ROUTES.post(post.id), author: post.author_display_name || (post.author_username ? `@${post.author_username}` : 'Campus post'), text: post.title || post.body };
  }
  if (!item.id || !(item.title || item.body)) return null;
  const destinations = { notice: ROUTES.notice, event: ROUTES.event, listing: ROUTES.listing, deal: ROUTES.listing, opportunity: ROUTES.opportunity, resource: ROUTES.resource, project: ROUTES.project };
  const destination = destinations[item.type];
  if (!destination) return null;
  const labels = { notice: 'Notice', event: 'Event', listing: 'Marketplace', deal: 'Marketplace', opportunity: 'Opportunity', resource: 'Resource', project: 'Project' };
  return { key: `${item.type}:${item.id}`, href: destination(item.id), author: labels[item.type], text: item.title || item.body };
}

export function RecentPostsCarousel({ feed }) {
  const candidates = feed.map(highlight).filter(Boolean);
  // Start with a post when available; keep the remaining loaded entries in feed order.
  const firstPost = candidates.findIndex((item) => item.key.startsWith('post:'));
  if (firstPost > 0) candidates.unshift(...candidates.splice(firstPost, 1));
  const items = candidates.slice(0, 8).map((item) => ({ key: item.key, content: (
    <Link href={item.href} prefetch={false} className="home-carousel__post">
      <span className="home-carousel__author">{item.author}</span>
      <span className="home-carousel__text">{item.text}</span>
    </Link>
  ) }));
  return items.length > 1 ? <Carousel items={items} label="Campus feed highlights" /> : null;
}
