/* eslint-disable @next/next/no-img-element */
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Modal } from '@/components/ui';
import { AttachmentPickerDialog, attachmentRejectionMessage, validateAttachmentSelection } from '@/components/posts/DraftAttachments';
import { scheduleAttachmentRead } from '@/lib/media/attachment-read-queue';

/** Reuse the pixels already displayed while the authorized full-size image loads. */
export function snapshotThumbnail(image) {
  if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d'); if (!context) return null;
    context.drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp');
  } catch { return null; }
}
export function FullImage({ postId, file, preview, basePath = '/api/storage/posts' }) {
  const [state, setState] = useState('loading');
  const url = `${basePath}/${postId}/${file.id}`;
  return <>
    <div className="relative mx-auto mt-3 flex min-h-40 w-fit max-w-full items-center justify-center">
      <img src={preview || `${url}?size=thumb`} alt="" aria-hidden="true" className="block max-h-[70vh] max-w-full rounded object-contain" />
      <img src={url} alt={file.original_name} onLoad={() => setState('loaded')} onError={() => setState('error')}
        className={`absolute inset-0 h-full w-full rounded object-contain ${state === 'loaded' ? 'opacity-100' : 'opacity-0'}`} />
    </div>
    {state !== 'loaded' ? <p role="status" className="mt-2 text-xs text-muted">{state === 'error' ? 'Full image could not be loaded. The preview is shown.' : 'Loading full-quality image…'}</p> : null}
  </>;
}

/** The owner editor uses the same add-files interaction as the composer. */
export function EditAttachmentPicker({ open, disabled, onOpen, onClose, onChoose, error, items = [], maxItems = 8, onRemove }) {
  return <>
    <Button type="button" variant="ghost" size="sm" icon="paperclip" aria-expanded={open} onClick={onOpen} disabled={disabled}>Add files</Button>
    <AttachmentPickerDialog open={open} onClose={onClose} scope="post-edit" disabled={disabled}
      items={items} maxItems={maxItems} onRemove={onRemove} onFiles={onChoose} error={error} />
  </>;
}

/** Post-scoped images and PDFs; the endpoint applies RLS on every request. */
export function PostAttachments({ postId, manage = false, initialAttachments = null }) {
  const [files, setFiles] = useState(() => initialAttachments || []); const [canUpload, setCanUpload] = useState(false);
  const [selected, setSelected] = useState([]); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false); const closePicker = useCallback(() => setPickerOpen(false), []);
  const [lightbox, setLightbox] = useState(null); const closeLightbox = useCallback(() => setLightbox(null), []); const root = useRef(null); const [visible, setVisible] = useState(manage);
  const load = useCallback(async () => { try { const response = await fetch(`/api/storage/posts/${postId}`, { cache: 'no-store' }); if (!response.ok) return; const data = await response.json(); setFiles(data.attachments || []); setCanUpload(data.canUpload === true); return data.attachments || []; } catch { /* keep existing view */ } return null; }, [postId]);
  // Feed metadata is already authorized and bundled; detail/edit still revalidates.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!manage && Array.isArray(initialAttachments)) setFiles(initialAttachments); }, [initialAttachments, manage]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!manage && Array.isArray(initialAttachments)) return undefined; if (visible) { if (manage) { load(); return; } return scheduleAttachmentRead(load); } const target = root.current; if (!target) return; if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; } const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setVisible(true); observer.disconnect(); } }, { rootMargin: '300px' }); observer.observe(target); return () => observer.disconnect(); }, [visible, load, manage, initialAttachments]);
  const previews = useRef(new Set());
  useEffect(() => () => { for (const url of previews.current) URL.revokeObjectURL(url); previews.current.clear(); }, []);
  function release(item) { if (item.preview) { URL.revokeObjectURL(item.preview); previews.current.delete(item.preview); } }
  function choose(incoming, replaceId = null) {
    const remaining = Math.max(0, 8 - files.length - selected.length);
    const { accepted, rejected } = validateAttachmentSelection(incoming, { imagesOnly: Boolean(replaceId), remaining });
    if (accepted.length) {
      const added = accepted.map((file) => { const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : null; if (preview) previews.current.add(preview); return { file, id: crypto.randomUUID(), preview, progress: 0, replaceId }; });
      setSelected((old) => [...old, ...added]);
    }
    setMessage(attachmentRejectionMessage(rejected, { imagesOnly: Boolean(replaceId), maxItems: 8, remaining }));
  }
  function removeSelected(item) { release(item); setSelected((old) => old.filter((entry) => entry.id !== item.id)); }
  async function upload(item) {
    setBusy(true); setMessage('');
    const result = await new Promise((resolve) => { const xhr = new XMLHttpRequest(); xhr.open('POST', `/api/storage/posts/${postId}`); xhr.setRequestHeader('Content-Type', item.file.type); xhr.setRequestHeader('X-File-Name', encodeURIComponent(item.file.name)); xhr.setRequestHeader('X-Upload-Id', item.id);
      xhr.upload.onprogress = (event) => { if (event.lengthComputable) setSelected((old) => old.map((entry) => entry.id === item.id ? { ...entry, progress: Math.round(event.loaded / event.total * 100) } : entry)); };
      xhr.onload = () => { let body = {}; try { body = JSON.parse(xhr.responseText); } catch {} resolve({ ok: xhr.status >= 200 && xhr.status < 300, error: body.error }); }; xhr.onerror = () => resolve({ ok: false }); xhr.send(item.file); });
    if (result.ok) {
      if (item.replaceId) {
        try {
          const removal = await fetch(`/api/storage/posts/${postId}/${item.replaceId}`, { method: 'DELETE' });
          if (!removal.ok) { const current = await load(); if (!current || current.some((file) => file.id === item.replaceId)) throw Error(); }
        } catch { setMessage('New image uploaded, but the old image could not be removed. Retry replacement.'); await load(); setBusy(false); return; }
      }
      release(item); setSelected((old) => old.filter((entry) => entry.id !== item.id)); await load();
    } else setMessage(result.error || 'Upload failed. Retry the same file.');
    setBusy(false);
  }
  async function move(index, delta) {
    const next = [...files]; const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true); setMessage('');
    try {
      const response = await fetch(`/api/storage/posts/${postId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ files: next.map((file) => file.id) }) });
      if (!response.ok) throw Error();
      setFiles(next);
    } catch { setMessage('Could not reorder attachments. Refresh and retry.'); await load(); } finally { setBusy(false); }
  }
  function openImage(file) {
    const image = root.current?.querySelector(`img[data-attachment-id="${file.id}"]`);
    setLightbox({ file, preview: snapshotThumbnail(image) });
  }
  async function remove(file) { setBusy(true); try { const response = await fetch(`/api/storage/posts/${postId}/${file.id}`, { method: 'DELETE' }); if (!response.ok) throw Error(); await load(); } catch { setMessage('Removal failed. Please retry.'); } finally { setBusy(false); } }
  return <div ref={root} className={files.length || (manage && canUpload) ? 'mt-3' : ''}>
    {files.length ? <div className={files.length === 1 ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'}>{files.map((file, index) => <div key={file.id} className="min-w-0 rounded border border-line p-1">
      {file.mime_type.startsWith('image/') ? <button type="button" onClick={() => openImage(file)} aria-label={`View ${file.original_name}`} className="block aspect-[4/3] w-full max-h-96 overflow-hidden"><img data-attachment-id={file.id} src={`/api/storage/posts/${postId}/${file.id}?size=thumb`} alt={file.original_name} decoding="async" className="block h-full w-full rounded object-contain" /></button> : <a className="block break-all p-2 text-sm underline" href={`/api/storage/posts/${postId}/${file.id}`}>{file.original_name} · {(file.byte_size / 1024).toFixed(0)} KiB</a>}
      {manage ? <div className="flex flex-wrap gap-2 text-xs">{file.mime_type.startsWith('image/') ? <label className="p-1 underline">Replace<input aria-label={`Replace ${file.original_name}`} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { const incoming = Array.from(event.target.files || []); event.target.value = ''; choose(incoming, file.id); }} className="sr-only" /></label> : null}<button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} className="p-1 underline">Earlier</button><button type="button" disabled={busy || index === files.length - 1} onClick={() => move(index, 1)} className="p-1 underline">Later</button><button type="button" disabled={busy} onClick={() => remove(file)} className="p-1 text-muted underline">Remove</button></div> : null}
    </div>)}</div> : null}
    {manage && canUpload ? <div className="mt-2"><EditAttachmentPicker open={pickerOpen} disabled={busy} onOpen={() => { setMessage(''); setPickerOpen(true); }} onClose={closePicker} onChoose={choose} error={message} items={selected} maxItems={Math.max(0, 8 - files.length)} onRemove={removeSelected} /></div> : null}
    {selected.map((item) => <div key={item.id} className="mt-2 flex items-center gap-2 text-xs">{item.preview ? <img src={item.preview} alt="" className="h-10 w-10 rounded object-cover" /> : null}<span className="min-w-0 truncate">{item.file.name}</span><button type="button" disabled={busy} onClick={() => upload(item)} className="underline">Upload {item.progress ? `${item.progress}%` : ''}</button><button type="button" disabled={busy} onClick={() => removeSelected(item)} className="underline">Cancel</button></div>)}
    {message && !pickerOpen ? <p role="status" className="mt-2 text-xs text-danger">{message}</p> : null}
    <Modal open={Boolean(lightbox)} onClose={closeLightbox} title={lightbox?.file.original_name || 'Image'} size="lg">
      {lightbox ? <FullImage key={lightbox.file.id} postId={postId} file={lightbox.file} preview={lightbox.preview} /> : null}
      {lightbox && files.filter((file) => file.mime_type.startsWith('image/')).length > 1 ? <div className="mt-2 flex justify-between text-sm">
        <button type="button" onClick={() => { const images = files.filter((file) => file.mime_type.startsWith('image/')); const index = images.findIndex((file) => file.id === lightbox.file.id); openImage(images[(index - 1 + images.length) % images.length]); }}>Previous</button>
        <button type="button" onClick={() => { const images = files.filter((file) => file.mime_type.startsWith('image/')); const index = images.findIndex((file) => file.id === lightbox.file.id); openImage(images[(index + 1) % images.length]); }}>Next</button>
      </div> : null}
    </Modal>
  </div>;
}
