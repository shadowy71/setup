'use client';

/**
 * The mobile "everything else" sheet.
 *
 * Uses the same destination list as the desktop rail while retaining the
 * familiar mobile sheet and its account and quick-action shortcuts.
 *
 * It is a real dialog (portalled, focus-managed, Escape and backdrop close) that
 * becomes a bottom sheet on phones. Every link closes it so the destination is
 * not left behind an open sheet.
 *
 * The unread count is *given* to this menu by the shell — the same number the
 * header bell and the sidebar show. The menu never queries it.
 */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';
import { Icon } from '@/components/ui/icons';
import { IdentityMark, Sheet, StaffDot } from '@/components/ui';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { openCommandPalette } from '@/components/search/CommandPalette';
import { getTimetableHref } from '@/lib/timetable/meta';
import { formatUnread } from '@/lib/notifications/format';
import { handleOf } from '@/lib/identity/shell-user';
import { primaryNavigation } from '@/lib/navigation/primary';
import { MessageUnreadBadge } from '@/components/layout/MessageUnreadBadge';

// Adapted from the supplied Animated List: retain the sheet's native links,
// focus trap and scroll container instead of replacing them with listbox UI.
function AnimatedMenuList({ children }) {
  const ref = useRef(null);

  useEffect(() => {
    const list = ref.current;
    const scroller = list;
    if (!scroller) return undefined;
    const rows = [...list.querySelectorAll(':scope > .mobile-menu-list__items > *')];
    const updateEdges = () => {
      list.dataset.topFade = String(scroller.scrollTop > 2);
      list.dataset.bottomFade = String(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 2);
    };
    updateEdges();
    scroller.addEventListener('scroll', updateEdges, { passive: true });
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateEdges);
    resize?.observe(scroller);
    resize?.observe(list.querySelector('.mobile-menu-list__items'));
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle('mobile-menu-list__item--edge', entry.intersectionRatio < 0.5);
    }, { root: scroller, threshold: [0, 0.5] });
    rows.forEach((row) => observer?.observe(row));
    return () => {
      scroller.removeEventListener('scroll', updateEdges);
      observer?.disconnect();
      resize?.disconnect();
    };
  }, [children]);

  const onKeyDown = (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const controls = [...event.currentTarget.querySelectorAll('a[href], button:not(:disabled)')];
    const index = controls.indexOf(document.activeElement);
    if (index < 0) return;
    const next = controls[Math.max(0, Math.min(controls.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))];
    event.preventDefault();
    next?.focus({ preventScroll: true });
    next?.scrollIntoView?.({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return <div ref={ref} className="mobile-menu-list" role="region" aria-label="Menu options" tabIndex={0} onKeyDown={onKeyDown}>
    <div className="mobile-menu-list__fade mobile-menu-list__fade--top" aria-hidden="true" />
    <div className="mobile-menu-list__items flex flex-col gap-1">{children}</div>
    <div className="mobile-menu-list__fade mobile-menu-list__fade--bottom" aria-hidden="true" />
  </div>;
}

function SheetLink({ href, icon, label, unread = null, onNavigate, documentNavigation = false }) {
  const NavigationLink = documentNavigation ? 'a' : Link;
  return (
    <div className="sheet-destination">
      <NavigationLink
        href={href}
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-[0.875rem] font-medium text-ink transition-colors hover:bg-surface-2 hover:no-underline"
      >
        <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] border border-line bg-surface text-muted">
          <Icon name={icon} size={16} />
        </span>
        <span className="flex-1">{label}</span>
        {href === ROUTES.chat ? <MessageUnreadBadge /> : null}
        {unread?.visible ? (
          <span className="nav-count" aria-label={unread.aria}>
            {unread.text}
          </span>
        ) : null}
      </NavigationLink>
    </div>
  );
}

/**
 * The menu's contents, separated from the sheet chrome so it can be rendered
 * and asserted on directly (tests, and any future inline variant).
 */
export function MobileMenuBody({
  user = null,
  unreadNotifications = 0,
  isStaff = false,
  canModerate = false,
  canAdmin = false,
  createItems = [],
  institutional = true,
  onNavigate = () => {},
  onCreate = () => {},
}) {
  const unread = formatUnread(unreadNotifications);
  const close = onNavigate;
  const timetableHref = getTimetableHref(user?.division);
  const primary = primaryNavigation(timetableHref);

  return (
    <>
      <div className="mt-3"><AnimatedMenuList key="menu">
        <button
          type="button"
          onClick={() => {
            close();
            openCommandPalette();
          }}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-[0.875rem] font-medium text-ink transition-colors hover:bg-surface-2"
        >
          <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] border border-line bg-surface text-muted">
            <Icon name="grid" size={16} />
          </span>
          <span className="flex-1">Quick actions</span>
          <span className="text-2xs text-muted-soft">⌘K</span>
        </button>
        {createItems.length ? <button type="button" onClick={onCreate} className="btn btn-primary w-full">Create</button> : null}
        {primary.map((item) => (
          <SheetLink key={item.href} href={item.href} icon={item.icon} label={item.label} onNavigate={close} documentNavigation={item.href === timetableHref} />
        ))}
        <SheetLink href={ROUTES.gigs} icon="briefcase" label="Gigs" onNavigate={close} />
        <SheetLink href={ROUTES.chat} icon="chat" label="Messages" onNavigate={close} />
        {institutional ? (
          <SheetLink href={ROUTES.study} icon="book" label="Study finder" onNavigate={close} />
        ) : null}
        <SheetLink href={ROUTES.notifications} icon="bell" label="Notifications" unread={unread} onNavigate={close} />
        <SheetLink href={ROUTES.settings} icon="settings" label="Settings" onNavigate={close} />
        {canModerate ? <SheetLink href={ROUTES.moderator} icon="shield" label="Moderation" onNavigate={close} /> : null}
        {canAdmin ? <SheetLink href={ROUTES.admin} icon="eye" label="Admin" onNavigate={close} /> : null}
      </AnimatedMenuList></div>

      {user ? (
        <div className="mt-4 border-t border-line pt-3">
          <Link href={ROUTES.profile} onClick={close} className="flex items-center gap-2.5 hover:no-underline">
            <IdentityMark name={user.displayName} username={user.username} size={32} tone="accent" square={false} />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 truncate text-[0.8125rem] font-semibold">
                {user.displayName}
                {isStaff ? <StaffDot label={user.staffLabel || 'Staff member'} /> : null}
              </span>
              <span className="block truncate text-2xs text-muted">{handleOf(user)}</span>
            </span>
          </Link>
          <div className="mt-3">
            <SignOutButton variant="secondary" />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function MobileMenu({
  user = null,
  unreadNotifications = 0,
  isStaff = false,
  canModerate = false,
  canAdmin = false,
  createItems = [],
  institutional = true,
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('menu');
  const close = () => { setOpen(false); setView('menu'); };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="icon-btn lg:hidden">
        <Icon name="dots" size={20} />
      </button>

      <Sheet open={open} onClose={close} title={view === 'create' ? 'Create' : 'Menu'} size="sm">
        {view === 'menu' ? <MobileMenuBody
          user={user}
          unreadNotifications={unreadNotifications}
          isStaff={isStaff}
          canModerate={canModerate}
          canAdmin={canAdmin}
          createItems={createItems}
          institutional={institutional}
          onNavigate={close}
          onCreate={() => setView('create')}
        /> : <div className="mt-3"><AnimatedMenuList key="create">
          <button type="button" onClick={() => setView('menu')} className="btn btn-ghost btn-sm self-start">Back to menu</button>
          {createItems.map((item) => <SheetLink key={item.href} href={item.href} icon={item.icon} label={item.label} onNavigate={close} />)}
        </AnimatedMenuList></div>}
      </Sheet>
    </>
  );
}
