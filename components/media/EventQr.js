/** Only server-generated QR data URLs are accepted; never load remote media. */
export function EventQr({ dataUrl }) {
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) return null;
  // The data URL is a generated QR, not a network image; optimization is unnecessary.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={dataUrl} alt="Event check-in QR code" width="180" height="180" />;
}
