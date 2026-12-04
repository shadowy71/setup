#!/usr/bin/env node
/**
 * Preliminary rendering trace for the development Home fixture.
 * Device-metrics emulation is NOT native browser page zoom; see
 * docs/FINAL-PRODUCT-QUALITY-AUDIT.md before interpreting the results.
 * Requires the optional Chromium package used by browser.mjs.
 */
import { writeFile } from 'node:fs/promises';
import { launchBrowser } from './browser.mjs';

const base = process.env.ZOOM_BASE_URL || 'http://127.0.0.1:3000';
const output = process.env.ZOOM_TRACE_PATH || '/tmp/campus-zoom-trace.json';
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  await page.goto(`${base}/home-preview`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.compact-dock');
  await page.waitForTimeout(1200);

  await cdp.send('Tracing.start', {
    categories: 'devtools.timeline,disabled-by-default-devtools.timeline.frame',
    transferMode: 'ReturnAsStream',
  });
  await page.waitForTimeout(500);
  for (const scale of [1.25, 1.5, 1]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: Math.round(1440 / scale),
      height: Math.round(900 / scale),
      deviceScaleFactor: scale,
      mobile: false,
    });
    await page.waitForTimeout(700);
  }
  await page.evaluate(() => scrollBy(0, 500));
  await page.waitForTimeout(500);
  const completed = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  const { stream } = await completed;
  let json = '';
  while (true) {
    const chunk = await cdp.send('IO.read', { handle: stream });
    json += chunk.data;
    if (chunk.eof) break;
  }
  await cdp.send('IO.close', { handle: stream });
  await writeFile(output, json);
  const counts = {};
  for (const event of JSON.parse(json).traceEvents) {
    if (['Paint', 'Layout', 'UpdateLayoutTree', 'RasterTask', 'CompositeLayers', 'DrawFrame', 'FireAnimationFrame'].includes(event.name)) {
      counts[event.name] = (counts[event.name] || 0) + 1;
    }
  }
  console.log(JSON.stringify({ output, counts }));
} finally {
  await browser.close();
}
