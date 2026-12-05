'use client';

import { useSyncExternalStore } from 'react';
import { THEME_CHANGE_EVENT } from '@/lib/theme';
import ProfileCard from './ProfileCard';

const subscribe = (listener) => {
  window.addEventListener(THEME_CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => { window.removeEventListener(THEME_CHANGE_EVENT, listener); window.removeEventListener('storage', listener); };
};
const getTheme = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
const serverTheme = () => 'dark';

export function CampusProfileCard({ name, username, children, elevated = false }) {
  const theme = useSyncExternalStore(subscribe, getTheme, serverTheme);
  return <ProfileCard name={name} title="" handle={username} status="" contactText="" portraitUsername={username} theme={theme} enableMobileTilt={false} tiltStrength={3} holo={0.2} glare={0.12} className="profile-card--compact" surfaceClassName={`card p-4${elevated ? ' card-elevated sm:p-5' : ''}`} >{children}</ProfileCard>;
}
