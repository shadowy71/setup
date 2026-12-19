import { ImageResponse } from 'next/og';
import { wrappedPalette as palette } from '@/lib/wrapped/palette';
export const alt = 'Campus+ Wrapped — The First Chapter';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default function Image() {
  return new ImageResponse(<div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', overflow: 'hidden', background: `linear-gradient(130deg, ${palette.background}, ${palette.socialEnd})`, color: palette.white, fontFamily: 'sans-serif' }}>
    <div style={{ position: 'absolute', width: 720, height: 720, border: `2px solid ${palette.accent}`, opacity: 0.22, borderRadius: '50%', right: -150, top: -220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 530, height: 530, border: `2px solid ${palette.accent}`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 340, height: 340, border: `2px solid ${palette.accent}`, borderRadius: '50%' }} /></div>
    </div>
    <div style={{ position: 'absolute', left: 72, right: 72, top: 55, bottom: 48, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 23, fontWeight: 700, letterSpacing: 3 }}><span>CAMPUS+</span><span style={{ color: palette.accent, fontSize: 17 }}>WRAPPED / 2026</span></div>
      <div style={{ display: 'flex', flexDirection: 'column' }}><div style={{ fontSize: 18, letterSpacing: 4, color: palette.accent, marginBottom: 18 }}>OCTOBER — DECEMBER</div><div style={{ display: 'flex', flexDirection: 'column', fontSize: 106, fontWeight: 800, letterSpacing: -5, lineHeight: 0.96 }}><span>THE FIRST</span><span style={{ color: palette.accent }}>CHAPTER.</span></div></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: `1px solid ${palette.accent}`, paddingTop: 22 }}><div style={{ fontSize: 23 }}>Three months. One campus. A thousand little moments.</div><div style={{ fontSize: 17, color: palette.accent }}>pccoe.in/wrapped</div></div>
    </div>
  </div>, size);
}
