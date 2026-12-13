/** Limit simultaneous near-viewport attachment metadata requests. Owner edits
 * and explicit uploads are not queued. Never cache a permission or response. */
const MAX_CONCURRENT_READS = 4;
let active = 0;
const pending = [];

function drain() {
  while (active < MAX_CONCURRENT_READS && pending.length) {
    const entry = pending.shift();
    if (entry.cancelled) continue;
    active += 1;
    Promise.resolve().then(entry.read).then(finished, finished);
  }
}

function finished() {
  active -= 1;
  drain();
}

/** Returns a cancellation function for work that has not started. */
export function scheduleAttachmentRead(read) {
  const entry = { read, cancelled: false };
  pending.push(entry);
  drain();
  return () => { entry.cancelled = true; };
}
