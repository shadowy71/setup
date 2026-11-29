'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Button, Field, Input, Notice } from '@/components/ui';
import { checkInEventTicket } from '@/lib/actions/event-checkin';

export function EventCheckIn({ eventId }) {
  const [code,setCode]=useState(''); const [result,setResult]=useState(null); const [error,setError]=useState('');
  const [camera,setCamera]=useState(false); const [pending,startTransition]=useTransition(); const video=useRef(null); const stream=useRef(null);
  function submit(value) {
    setCamera(false); setError(''); setResult(null);
    startTransition(async()=>{const r=await checkInEventTicket(eventId,value.trim()); if(r.ok) setResult(r.result); else setError(r.error||'Check-in failed.');});
  }
  useEffect(()=>{
    if(!camera) return undefined;
    let stopped=false, frame;
    async function scan() {
      if(!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { setError('Camera QR scanning is not supported in this browser. Enter the ticket code instead.'); setCamera(false); return; }
      try {
        const detector=new window.BarcodeDetector({formats:['qr_code']});
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
        if(stopped){media.getTracks().forEach(t=>t.stop());return;} stream.current=media;
        if(video.current){video.current.srcObject=media; await video.current.play();}
        const loop=async()=>{if(stopped)return; try {const codes=await detector.detect(video.current); if(codes[0]?.rawValue){submit(codes[0].rawValue);return;}} catch {} frame=requestAnimationFrame(loop);};
        frame=requestAnimationFrame(loop);
      } catch { if(!stopped){setError('Camera unavailable. Allow camera access or enter the ticket code.');setCamera(false);} }
    }
    scan(); return ()=>{stopped=true;cancelAnimationFrame(frame);stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;};
    // Scanner runs only while camera is active; submit uses stable event ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[camera,eventId]);
  return <div className="flex flex-col gap-4"><p className="text-sm text-muted">Scan a participant’s QR code or enter the private ticket code printed below it. Checking a valid ticket records entry immediately.</p>
    <div><Button type="button" variant="secondary" onClick={()=>setCamera(!camera)}>{camera?'Stop camera':'Scan QR with camera'}</Button></div>
    {camera?<video ref={video} playsInline muted className="w-full max-w-md rounded-xl" aria-label="QR scanner camera"/>:null}
    <form className="flex flex-col gap-3" onSubmit={e=>{e.preventDefault();submit(code);}}><Field label="Manual ticket code" htmlFor="ticket-code"><Input id="ticket-code" value={code} onChange={e=>setCode(e.target.value)} maxLength={68} autoComplete="off" /></Field><div><Button type="submit" disabled={pending}>{pending?'Checking…':'Check in'}</Button></div></form>
    {error?<Notice tone="warning">{error}</Notice>:null}
    {result?<Notice tone={result.result==='checked_in'?'success':'warning'}>{result.result==='checked_in'?`Checked in: ${result.participant || 'participant'}`:result.result.replaceAll('_',' ')}{result.checked_at?` · ${new Date(result.checked_at).toLocaleString()}`:''}</Notice>:null}
  </div>;
}
