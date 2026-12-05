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

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import OptionWheel from '@/components/layout/option-wheel/OptionWheel';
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

// These destinations mirror the existing Campus hub and Explore sections.
const CAMPUS_WHEEL = [
  { label: 'Campus overview', href: ROUTES.campus },
  { label: 'Noticeboard', href: ROUTES.noticeboard },
  { label: 'Events', href: ROUTES.events },
  { label: 'Clubs', href: ROUTES.clubs },
  { label: 'Lost & found', href: ROUTES.lostFound },
  { label: 'Housing', href: '/campus/housing' },
  { label: 'Rides', href: '/campus/rides' },
  { label: 'Team finder', href: ROUTES.teams },
  { label: 'Study finder', href: ROUTES.study, institutionalOnly: true },
  { label: 'Campus utilities', href: '/campus/utilities' },
];
const EXPLORE_WHEEL = [
  { label: 'Explore overview', href: ROUTES.explore },
  { label: 'Clubs', href: ROUTES.clubs },
  { label: 'Events', href: ROUTES.events },
  { label: 'Resources', href: '/explore/resources' },
  { label: 'Projects', href: '/explore/projects' },
  { label: 'Opportunities', href: '/explore/opportunities' },
  { label: 'Communities', href: ROUTES.communities },
];

function MenuWheel({ primary, timetableHref, institutional, canModerate, canAdmin, onNavigate }) {
  const router = useRouter();
  const [group, setGroup] = useState('menu');
  const [selected, setSelected] = useState(2);
  const items = useMemo(() => {
    if (group === 'campus') return CAMPUS_WHEEL.filter((item) => institutional || !item.institutionalOnly);
    if (group === 'explore') return EXPLORE_WHEEL;
    return [...primary.map((item) => ({ ...item, group: item.href === ROUTES.campus ? 'campus' : item.href === ROUTES.explore ? 'explore' : undefined })),
      { label: 'Gigs', href: ROUTES.gigs }, { label: 'Messages', href: ROUTES.chat },
      ...(institutional ? [{ label: 'Study finder', href: ROUTES.study }] : []),
      { label: 'Notifications', href: ROUTES.notifications }, { label: 'Settings', href: ROUTES.settings },
      ...(canModerate ? [{ label: 'Moderation', href: ROUTES.moderator }] : []),
      ...(canAdmin ? [{ label: 'Admin', href: ROUTES.admin }] : [])];
  }, [group, primary, institutional, canModerate, canAdmin]);
  const labels = useMemo(() => items.map((item) => item.label), [items]);
  const activate = (index) => {
    const item = items[index]; if (!item) return;
    if (item.group) { setSelected(0); setGroup(item.group); return; }
    onNavigate();
    if (item.href === timetableHref) window.location.assign(item.href);
    else router.push(item.href);
  };
  const current = items[selected] || items[0];
  return <section className="mobile-menu-wheel" aria-label="Wheel navigation">
    <div className="mobile-menu-wheel__heading">
      {group !== 'menu' ? <button type="button" className="mobile-menu-wheel__back" onClick={() => { setSelected(2); setGroup('menu'); }}>← Back to menu</button> : <span>Navigate Campus+</span>}
      <span className="mobile-menu-wheel__context">{group === 'menu' ? 'MENU' : group.toUpperCase()} <span aria-hidden="true">·</span> {String(selected + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
    </div>
    <OptionWheel key={group} items={labels} defaultSelected={group === 'menu' ? 2 : 0} fade={0.13} minOpacity={0.35} ariaLabel={group === 'menu' ? 'Menu destinations' : `${group} destinations`} onChange={(index) => setSelected(index)} onActivate={activate} />
    <p className="mobile-menu-wheel__hint"><span aria-hidden="true">↕</span> Swipe to explore <span aria-hidden="true">·</span> Tap to open</p>
    {current?.group ? <button type="button" className="mobile-menu-wheel__action" onClick={() => activate(selected)}>Open {current.label} options →</button> : current ? <Link href={current.href} className="mobile-menu-wheel__action" onClick={onNavigate}>{current.label} →</Link> : null}
  </section>;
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
  const primary = useMemo(() => primaryNavigation(timetableHref), [timetableHref]);

  return (
    <>
      <MenuWheel primary={primary} timetableHref={timetableHref} institutional={institutional} canModerate={canModerate} canAdmin={canAdmin} onNavigate={onNavigate} />
      <details className="mobile-menu-wheel__fallback mt-3"><summary>All destinations &amp; quick actions</summary><AnimatedMenuList key="menu">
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
      </AnimatedMenuList></details>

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

      <Sheet open={open} onClose={close} title={view === 'create' ? 'Create' : 'Menu'} size="sm" className="mobile-menu-sheet">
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
