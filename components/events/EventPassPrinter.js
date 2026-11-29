// From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/friendly-cow-59
// MIT License, Copyright (c) dexter-st
'use client';
import { useEffect, useRef, useState } from 'react';

export function EventPassPrinter({ children }) {
  const [cycle, setCycle] = useState(0);
  const [printing, setPrinting] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  function replay() {
    clearTimeout(timer.current);
    setCycle((value) => value + 1);
    setPrinting(true);
    timer.current = setTimeout(() => setPrinting(false), 1750);
  }
  return <div className="event-pass-layout">
    <div className="event-pass-printer">
      <div className="event-pass-printer__machine" aria-hidden="true" />
      <div className="event-pass-printer__display" aria-live="polite">{printing ? 'Printing...' : 'Your event pass'}</div>
      <button type="button" className="event-pass-printer__button" onClick={replay} aria-label="Replay ticket printing animation" title="Replay ticket printing animation">🖨</button>
      <div key={cycle} className={`event-pass-printer__paper${cycle ? ' event-pass-printer__paper--animate' : ''}`}>{children}</div>
    </div>
    <button type="button" className="event-pass-print btn btn-secondary btn-md" onClick={() => window.print()}>Print or save pass</button>
  </div>;
}
