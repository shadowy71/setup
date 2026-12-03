'use client';

import Link from 'next/link';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/lib/constants';
import { Icon } from '@/components/ui/icons';
import { BrandLockup, BrandMark, CollegeCrest } from '@/components/brand/Brand';
import { CreateMenu } from '@/components/layout/CreateMenu';
import { getTimetableHref } from '@/lib/timetable/meta';
import { formatUnread } from '@/lib/notifications/format';
import { resolveActiveHref } from '@/lib/navigation/active';
import { primaryNavigation } from '@/lib/navigation/primary';
import { MessageUnreadBadge } from '@/components/layout/MessageUnreadBadge';

// A vertical adaptation of the supplied MagnificationDock. Keep the real
// anchors and Create menu rather than introducing a second navigation model.
function CompactDock({ primary, secondary, current, timetableHref, canModerate, canAdmin, createItems, onNavigate, user }) {
  const [tooltip, setTooltip] = useState(null);
  const reset = (panel) => panel.querySelectorAll('[data-dock-item]').forEach((item) => item.style.removeProperty('--dock-scale'));
  const onPointerMove = (event) => {
    if (event.pointerType === 'touch' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const panel = event.currentTarget;
    panel.querySelectorAll('[data-dock-item]').forEach((item) => {
      const rect = item.getBoundingClientRect();
      const influence = Math.max(0, 1 - Math.abs(event.clientY - (rect.top + rect.height / 2)) / 105);
      item.style.setProperty('--dock-scale', (1 + 0.26 * influence).toFixed(3));
    });
  };
  const showTip = (event) => {
    const item = event.target.closest('[data-dock-label]');
    if (!item || !event.currentTarget.contains(item)) return;
    const rect = item.getBoundingClientRect();
    setTooltip({ label: item.dataset.dockLabel, top: Math.max(20, Math.min(window.innerHeight - 20, rect.top + rect.height / 2)), left: rect.right + 12 });
  };
  const dockLink = (item) => {
    const NavigationLink = item.href === timetableHref ? 'a' : Link;
    return <NavigationLink key={item.href} href={item.href} {...(item.href !== timetableHref && item.href === ROUTES.home ? { prefetch: false } : {})}
      className="compact-dock__item" data-dock-item="" data-dock-label={item.label}
      aria-current={current === item.href ? 'page' : undefined}>
      <Icon name={item.icon} size={20} className="compact-dock__icon" />
      <span className="sr-only">{item.label}</span>
      {item.href === ROUTES.chat ? <MessageUnreadBadge /> : null}
      {item.unread?.visible ? <span className="nav-count" aria-label={item.unread.aria}>{item.unread.text}</span> : null}
    </NavigationLink>;
  };
  const staff = [
    ...(canModerate ? [{ href: ROUTES.moderator, label: 'Moderation', icon: 'shield' }] : []),
    ...(canAdmin ? [{ href: ROUTES.admin, label: 'Admin', icon: 'eye' }] : []),
  ];
  return <aside id="app-sidebar" aria-label="Campus navigation" className="side-panel compact-dock glass-floating"
    onClick={(event) => { if (event.target.closest('a[href]')) onNavigate?.(); }}
    onPointerMove={onPointerMove} onPointerLeave={(event) => { reset(event.currentTarget); setTooltip(null); }}
    onPointerOver={showTip} onPointerOut={(event) => { if (event.target.closest('[data-dock-label]') && !event.relatedTarget?.closest?.('[data-dock-label]')) setTooltip(null); }} onFocus={showTip} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setTooltip(null); }}
    onScroll={() => setTooltip(null)}>
    <span className="side-panel__glow" aria-hidden="true" />
    <div className="compact-dock__brand"><BrandMark size="md" /></div>
    {createItems.length ? <div className="compact-dock__create"><CreateMenu items={createItems} onNavigate={onNavigate} compact /></div> : null}
    <nav aria-label="Primary" className="compact-dock__group">{primary.map(dockLink)}</nav>
    <div className="side-panel__rule compact-dock__rule" aria-hidden="true" />
    <nav aria-label="Secondary" className="compact-dock__group">{secondary.map(dockLink)}{staff.map(dockLink)}</nav>
    {!user ? <div className="compact-dock__group compact-dock__signin">{dockLink({ href: '/login', label: 'Sign in', icon: 'user' })}</div> : null}
    {tooltip ? createPortal(<div className="compact-dock__tooltip" style={{ top: tooltip.top, left: tooltip.left }} aria-hidden="true">{tooltip.label}</div>, document.body) : null}
  </aside>;
}

/**
 * Desktop navigation: a suspended sheet of frosted glass carrying the Campus+
 * identity at the top, one clear primary group, the secondary destinations
 * (messages, notifications and staff panels). Account access lives in the header.
 *
 * The panel floats (it is inset from the viewport edges, with its own rounded
 * corners and shadow) so the ambient teal and sunset light reads *behind* it:
 * the chrome is a layer in the room, not a wall. The material comes from
 * `.glass-floating`; the light inside it from `.side-panel__glow`.
 *
 * It is a client component only because it highlights the active route; it
 * renders no data of its own.
 */
export function Sidebar({ user = null, unreadNotifications = 0, canModerate = false, canAdmin = false, createItems = [], onNavigate, mobile = false, onClose, compact = false }) {
  const pathname = usePathname();

  const unread = formatUnread(unreadNotifications);
  const secondary = [
    { href: ROUTES.chat, label: 'Messages', icon: 'chat' },
    { href: ROUTES.notifications, label: 'Notifications', icon: 'bell', unread },
  ];
  const timetableHref = getTimetableHref(user?.division);
  // One ordered list of campus destinations. The order
  // lives in `primaryNavigation()` so it is asserted once and reused.
  const primary = primaryNavigation(timetableHref);

  // One pass over every destination decides which single row is current. A
  // nested route (`/campus/events/abc`, `/clubs/abc`) lights its own section and nothing
  // else; if two rows ever matched, the more specific one wins.
  const current = resolveActiveHref(pathname, [
    ...primary.map((item) => item.href),
    ...secondary.map((item) => item.href),
    ...(canModerate ? [ROUTES.moderator] : []),
    ...(canAdmin ? [ROUTES.admin] : []),
  ]);
  const active = (href) => current === href;
  if (compact && !mobile) return <CompactDock primary={primary} secondary={secondary} current={current} timetableHref={timetableHref} canModerate={canModerate} canAdmin={canAdmin} createItems={createItems} onNavigate={onNavigate} user={user} />;

  return (
    <aside id="app-sidebar" aria-label="Campus navigation" role={mobile ? "dialog" : undefined} aria-modal={mobile ? "true" : undefined} tabIndex={-1} className="side-panel glass-floating fixed inset-y-3 left-3 z-50 flex w-[15.5rem] flex-col overflow-y-auto" onClick={(event) => {
      if (event.target.closest('a[href]')) onNavigate?.();
    }}>
      <span className="side-panel__glow" aria-hidden="true" />
      {mobile ? <button type="button" className="sidebar-close" aria-label="Close sidebar" onClick={onClose}><Icon name="close" size={18} /></button> : null}
      <BrandLockup className="px-2" />

      <div className="mt-4">
        <CreateMenu items={createItems} onNavigate={onNavigate} />
      </div>

      <nav aria-label="Primary" className="nav-panel mt-4 flex flex-col gap-0.5">
        <p className="nav-group-label mb-1.5">Campus</p>
        {primary.map((item) => (
          <div key={item.href} className="nav-destination">
            {item.href === timetableHref ? (
              <a href={item.href} aria-current={active(item.href) ? 'page' : undefined} className="nav-item">
                <Icon name={item.icon} size={18} className="nav-icon" />
                {item.label}
              </a>
            ) : (
              <Link href={item.href} prefetch={item.href === ROUTES.home ? false : undefined} aria-current={active(item.href) ? 'page' : undefined} className="nav-item">
                <Icon name={item.icon} size={18} className="nav-icon" />
                {item.label}
              </Link>
            )}
          </div>
        ))}
      </nav>

      <div className="side-panel__rule my-3" aria-hidden="true" />

      <nav aria-label="Secondary" className="nav-panel flex flex-col gap-0.5">
        <p className="nav-group-label mb-1.5">Direct</p>
        {secondary.map((item) => (
          <div key={item.href} className="nav-destination">
            <Link href={item.href} aria-current={active(item.href) ? 'page' : undefined} className="nav-item">
              <Icon name={item.icon} size={18} className="nav-icon" />
              <span className="flex-1">{item.label}</span>
              {item.href === ROUTES.chat ? <MessageUnreadBadge /> : null}
              {item.unread?.visible ? (
                <span className="nav-count" aria-label={item.unread.aria}>
                  {item.unread.text}
                </span>
              ) : null}
            </Link>
          </div>
        ))}

        {canModerate || canAdmin ? <p className="nav-group-label mb-1.5 mt-3">Staff</p> : null}

        {canModerate ? (
          <div className="nav-destination">
            <Link href={ROUTES.moderator} aria-current={active(ROUTES.moderator) ? 'page' : undefined} className="nav-item">
              <Icon name="shield" size={18} className="nav-icon" />
              Moderation
            </Link>
          </div>
        ) : null}

        {canAdmin ? (
          <div className="nav-destination">
            <Link href={ROUTES.admin} aria-current={active(ROUTES.admin) ? 'page' : undefined} className="nav-item">
              <Icon name="eye" size={18} className="nav-icon" />
              Admin
            </Link>
          </div>
        ) : null}
      </nav>

      <div className="mt-auto pt-4">
        {!user ? (
          <Link href="/login" className="nav-item">
            Sign in
          </Link>
        ) : null}
        <div className="flex items-start gap-3 px-2 pt-3">
          <CollegeCrest size={44} />
          <p className="text-2xs leading-relaxed text-muted-soft">
            Unofficial student project. Not affiliated with PCCOE.
          </p>
        </div>
      </div>
    </aside>
  );
}
