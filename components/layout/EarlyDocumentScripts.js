'use client';

import { useRef } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
import { THEME_PREHYDRATION_SCRIPT } from '@/lib/theme';
import { LANDING_THEME_SCRIPT } from '@/lib/landing-theme';
import { HOME_INSTALL_CAPTURE_SCRIPT } from '@/lib/install/home-install';
import { DOUBLE_SLASH_NORMALIZE_SCRIPT } from '@/lib/url-normalize';

// Insert parser-executed scripts into the initial document only. React must not
// try to create script elements during a client render: they would not execute.
export function EarlyDocumentScripts() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <>
        <script id="campusplus-path-normalize">{DOUBLE_SLASH_NORMALIZE_SCRIPT}</script>
        <script id="campusplus-theme">{THEME_PREHYDRATION_SCRIPT}</script>
        <script id="campusplus-landing-theme">{LANDING_THEME_SCRIPT}</script>
        <script id="campusplus-install-capture">{HOME_INSTALL_CAPTURE_SCRIPT}</script>
      </>
    );
  });
  return null;
}
