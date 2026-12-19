import { ImageResponse } from 'next/og';
import { wrappedPalette as palette } from '@/lib/wrapped/palette';
export const alt = 'Campus+ Wrapped — The First Chapter';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default function Image() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '65px 80px', background: `linear-gradient(135deg, ${palette.background}, ${palette.socialEnd})`, color: palette.white, fontFamily: 'sans-serif' }}><div style={{ fontSize: 28, letterSpacing: 5 }}>CAMPUS+ / WRAPPED 2026</div><div style={{ display: 'flex', flexDirection: 'column', fontSize: 100, fontWeight: 800, lineHeight: 1 }}><span>THE FIRST</span><span style={{ color: palette.ice }}>CHAPTER.</span></div><div style={{ fontSize: 26 }}>Three months. One campus. A thousand little moments.</div></div>, size);
}
