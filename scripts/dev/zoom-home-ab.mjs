#!/usr/bin/env node
/**
 * Temporary CSS experiments against the development-only Home fixture.
 * Device metrics emulate viewport/DPR changes, NOT native Chrome page zoom.
 * No experiment modifies application source. See FINAL-PRODUCT-QUALITY-AUDIT.md.
 * Requires the optional Chromium package used by browser.mjs.
 */
import { writeFile } from 'node:fs/promises';
import { launchBrowser } from './browser.mjs';

const base = process.env.ZOOM_BASE_URL || 'http://127.0.0.1:3000';
const output = process.env.ZOOM_AB_PATH || '/tmp/campus-home-zoom-ab.json';
const variants = {
  baseline: '',
  // Tests whether a completed route entrance animation creates a problematic layer.
  routeEntrance: '.shell-main > * { animation: none !important; }',
  // Tests the moving full-screen background without touching other motion.
  backdropMotion: '.background-beams__svg, .parallax-stars__layer { animation: none !important; }',
  // Diagnostic only: removing these effects is not an acceptable default fix.
  homeBackdropFilters: '.home-stage .island, .home-stage .stream-card, .home-stage .home-composer__content > form { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }',
  islandTransforms: '.home-stage .island { transform: none !important; }',
};
const names = Object.keys(variants);
const browser = await launchBrowser();
const results = [];
try {
  const rounds = Number(process.env.ZOOM_AB_ROUNDS || 3);
  for (let round = 0; round < rounds; round++) {
    // Rotate ordering to reduce systematic warmup/order bias.
    for (let i = 0; i < names.length; i++) {
      const name = names[(i + round) % names.length];
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const cdp = await page.context().newCDPSession(page);
      try {
        await page.goto(`${base}/home-preview`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForSelector('.home-pulse__name');
        if (variants[name]) await page.addStyleTag({ content: variants[name] });
        await page.waitForTimeout(1200);
        const initial = await page.evaluate(() => {
          const selectors = ['.home-stage', '.home-pulse__name', '.home-pulse__stats', '.home-composer', '.home-stream', '.home-body__rail'];
          window.__zoomTestNodes = Object.fromEntries(selectors.map((selector) => [selector, document.querySelector(selector)]));
          const style = (selector) => {
            const element = document.querySelector(selector);
            if (!element) return null;
            const css = getComputedStyle(element);
            return { animation: css.animationName, transform: css.transform, backdropFilter: css.backdropFilter };
          };
          return { shellChild: style('.shell-main > *'), home: style('.home-stage'), beam: style('.background-beams__svg'), island: style('.home-body__rail .island'), card: style('.stream-card') };
        });
        let events = [];
        const collect = ({ value }) => events.push(...value);
        cdp.on('Tracing.dataCollected', collect);
        const finished = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
        await cdp.send('Tracing.start', { categories: 'devtools.timeline', options: 'record-as-much-as-possible' });
        await page.waitForTimeout(500);
        const samples = [];
        for (const scale of [1.25, 1.5, 1.75, 1]) {
          await cdp.send('Emulation.setDeviceMetricsOverride', { width: Math.round(1440 / scale), height: Math.round(900 / scale), deviceScaleFactor: scale, mobile: false });
          await page.waitForTimeout(400);
          samples.push(await page.evaluate((value) => ({
            scale: value,
            width: innerWidth,
            nodes: Object.fromEntries(Object.entries(window.__zoomTestNodes).map(([selector, initialNode]) => {
              const element = document.querySelector(selector);
              if (!element) return [selector, { present: false }];
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              return [selector, { present: true, same: element === initialNode, opacity: style.opacity, display: style.display, visibility: style.visibility, width: Math.round(rect.width), height: Math.round(rect.height) }];
            })),
          }), scale));
        }
        await page.evaluate(() => scrollBy(0, 350));
        await page.waitForTimeout(500);
        await cdp.send('Tracing.end');
        await finished;
        cdp.off('Tracing.dataCollected', collect);
        const counts = {};
        const paintNodes = {};
        for (const event of events) {
          if (['Paint', 'Layout', 'UpdateLayoutTree', 'RasterTask'].includes(event.name)) counts[event.name] = (counts[event.name] || 0) + 1;
          if (event.name === 'Paint') {
            const node = event.args?.data?.nodeName || 'unknown';
            paintNodes[node] = (paintNodes[node] || 0) + 1;
          }
        }
        results.push({ round: round + 1, name, initial, counts, paintNodes, samples });
        await writeFile(output, JSON.stringify({ method: 'CDP device-metrics emulation; NOT native page zoom', results }, null, 2));
        console.log(JSON.stringify({ round: round + 1, name, counts }));
      } finally {
        await page.close();
      }
    }
  }
  await writeFile(output, JSON.stringify({ method: 'CDP device-metrics emulation; NOT native page zoom', results }, null, 2));
  console.log(`Results written to ${output}`);
} finally {
  await browser.close();
}
