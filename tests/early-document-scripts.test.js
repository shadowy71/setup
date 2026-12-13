import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const callbacks = vi.hoisted(() => []);
vi.mock('next/navigation', () => ({ useServerInsertedHTML: (callback) => callbacks.push(callback) }));
import { EarlyDocumentScripts } from '@/components/layout/EarlyDocumentScripts';

describe('early document scripts', () => {
  beforeEach(() => { callbacks.length = 0; });

  it('does not render scripts into the React tree and inserts them only once during server flushes', () => {
    expect(renderToStaticMarkup(createElement(EarlyDocumentScripts))).toBe('');
    expect(callbacks).toHaveLength(1);
    const markup = renderToStaticMarkup(callbacks[0]());
    expect(markup).toContain('id="campusplus-theme"');
    expect(markup).toContain('id="campusplus-install-capture"');
    expect(markup).toContain('campusplus:theme-v1');
    expect(markup).toContain('beforeinstallprompt');
    expect(callbacks[0]()).toBeNull();
  });
});
