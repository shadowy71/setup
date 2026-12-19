'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { chapters } from '@/lib/wrapped/data';
import { scenes } from './Scenes';
import { shareWrappedLink, WRAPPED_SHARE_URL } from './share';

export default function WrappedExperience() {
  const [index, setIndex] = useState(0); const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true); const [soundReady, setSoundReady] = useState(false);
  const [reduced, setReduced] = useState(false); const [sharing, setSharing] = useState(false); const [message, setMessage] = useState(''); const [manualLink, setManualLink] = useState(false);
  const progress = useRef(null); const stage = useRef(null); const audio = useRef(null); const touch = useRef(null);
  const clock = useRef({ elapsed: 0, last: null }); const indexRef = useRef(0);
  const go = useCallback((next) => {
    const n = Math.max(0, Math.min(chapters.length - 1, next));
    indexRef.current = n; clock.current = { elapsed: 0, last: null }; setIndex(n); setRun((v) => v + 1); setMessage('');
    if (progress.current) progress.current.style.transform = 'scaleX(0)';
  }, []);
  const next = useCallback(() => go(indexRef.current + 1), [go]);
  const prev = useCallback(() => go(indexRef.current - 1), [go]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { setReduced(mq.matches); };
    sync(); mq.addEventListener('change', sync); return () => mq.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    let raf; clock.current.last = null;
    const counters = [...(stage.current?.querySelectorAll('[data-count]') || [])];
    if (!playing || !chapters[index].duration) {
      if (!chapters[index].duration && progress.current) progress.current.style.transform = 'scaleX(1)';
      counters.forEach((el) => { el.textContent = `${Number(el.dataset.count).toLocaleString('en-IN')}${el.dataset.suffix || ''}`; });
      return;
    }
    const tick = (now) => {
      const c = clock.current;
      if (playing && !document.hidden && chapters[index].duration) {
        if (c.last !== null) c.elapsed += Math.min(now - c.last, 100);
        c.last = now;
        const amount = Math.min(c.elapsed / chapters[index].duration, 1);
        if (progress.current) progress.current.style.transform = `scaleX(${amount})`;
        if (amount >= 1) { next(); return; }
      } else c.last = null;
      counters.forEach((el) => {
        const target = Number(el.dataset.count); const p = reduced || !playing ? 1 : Math.min(c.elapsed / 1600, 1); const value = Math.round(target * (1 - Math.pow(1 - p, 3)));
        el.textContent = `${value.toLocaleString('en-IN')}${el.dataset.suffix || ''}`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [index, run, playing, reduced, next]);
  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      else if (e.code === 'Space' && !/^(BUTTON|A)$/.test(e.target.tagName)) { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);
  // Browsers require a user gesture to unlock sound. Start at the first
  // interaction, then keep the subtle chapter cues on by default.
  useEffect(() => {
    const unlock = () => {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) { removeListeners(); return; }
        audio.current ||= new Audio();
        void audio.current.resume().then(() => setSoundReady(true)).catch(() => {});
        removeListeners();
      } catch { removeListeners(); }
    };
    const removeListeners = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => { removeListeners(); if (audio.current) void audio.current.close(); };
  }, []);
  useEffect(() => {
    if (!soundReady || !audio.current || !playing) return;
    const ctx = audio.current; const oscillator = ctx.createOscillator(); const gain = ctx.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = 320 + index * 22; gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.05); gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65); oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime + 0.7);
    return () => { try { oscillator.stop(); } catch {} oscillator.disconnect(); gain.disconnect(); };
  }, [index, run, soundReady, playing]);
  const share = async () => {
    setSharing(true); setMessage(''); setManualLink(false);
    try {
      const result = await shareWrappedLink(navigator);
      if (result === 'copied') setMessage('Link copied. Paste it into a message to share.');
      if (result === 'manual') { setManualLink(true); setMessage('Copy the link below to share.'); }
    } finally { setSharing(false); }
  };
  const Scene = scenes[index];
  return <main className="wrapped-page" data-playing={playing} data-reduced={reduced} data-chapter={index}>
    <div className="w-desktop-copy" aria-hidden="true"><span>AN INDEPENDENT STUDENT INITIATIVE</span><strong>THE FIRST<br /><i>CHAPTER.</i></strong><p>OCT — DEC 2026<br />CAMPUS+ WRAPPED</p></div>
    <div className="w-stage" ref={stage} onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }} onTouchEnd={(e) => { if (!touch.current) return; const dx = e.changedTouches[0].clientX - touch.current.x; const dy = e.changedTouches[0].clientY - touch.current.y; touch.current = null; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2) { if (dx < 0) next(); else prev(); } }}>
      <div className="w-atmosphere" aria-hidden="true"><i /><i /></div>
      <div className="w-progress" aria-label="Choose a chapter">{chapters.map((chapter, i) => <button type="button" key={chapter.id} aria-label={`Chapter ${i + 1}: ${chapter.title}`} aria-current={i === index ? 'step' : undefined} onClick={() => go(i)}><span className="w-progress-track"><span ref={i === index ? progress : null} className="w-progress-fill" style={{ transform: i < index ? 'scaleX(1)' : 'scaleX(0)' }} /></span></button>)}</div>
      <header className="w-top"><Link href="/" aria-label="Exit Wrapped and return to Campus+">← <span>EXIT</span></Link><span>CAMPUS+ / WRAPPED</span><span>{String(index + 1).padStart(2, '0')} / 09</span></header>
      <div className="w-scene" key={`${index}-${run}`}><Scene onReplay={() => { go(0); setPlaying(true); }} onShare={share} sharing={sharing} /></div>
      <div className="w-tap-zones"><button type="button" aria-label="Previous chapter" onClick={prev} /><button type="button" aria-label="Next chapter" onClick={next} /></div>
      <div className="w-controls"><button onClick={prev} aria-label="Previous chapter" type="button">←</button><button onClick={next} aria-label="Next chapter" type="button">→</button><span className="w-control-spacer" /><button className="w-share-control" onClick={share} disabled={sharing} type="button" aria-label="Share the Wrapped link">SHARE ↗</button></div>
      <div className="w-feedback" role="status">{message}</div>
      {manualLink && <div className="w-manual-link"><label htmlFor="wrapped-share-url">Wrapped link</label><input id="wrapped-share-url" value={WRAPPED_SHARE_URL} readOnly onFocus={(event) => event.currentTarget.select()} /><button type="button" onClick={() => setManualLink(false)} aria-label="Close share link">×</button></div>}
    </div>
    <div className="w-desktop-aside" aria-hidden="true"><span>VOLUME 01</span><div className="w-aside-line" /><p>A campus has a thousand stories.<br />We built a place for them to meet.</p><small>USE ← → TO NAVIGATE<br />SPACE TO PAUSE</small></div>
  </main>;
}
