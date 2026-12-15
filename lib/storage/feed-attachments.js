import 'server-only';
import { getAdminClient } from '@/lib/supabase/admin';

/**
 * Batch feed media metadata only after the viewer's RLS post read AND the same
 * attachment-visibility check used by the individual media endpoint. The
 * privileged tables are never queried for ids that fail either check. A failed
 * read returns null, not an authoritative empty list, so callers can retry via
 * the ordinary protected endpoint. File bytes still use the protected route.
 */
export async function getFeedAttachmentSummaries(viewer, ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const admin = getAdminClient();
  if (!admin) return null;
  try {
    const { data: posts, error } = await viewer.from('posts').select('id,status,deleted_at').in('id', unique);
    if (error) return null;
    const candidates = (posts || []).filter((post) => post.status === 'published' && !post.deleted_at && unique.includes(post.id));
    const checks = await Promise.all(candidates.map((post) => viewer.rpc('can_view_post_attachment', { p_post: post.id })));
    if (checks.some((check) => check.error)) return null;
    const allowed = candidates.filter((_, index) => checks[index].data === true).map((post) => post.id);
    const result = new Map(allowed.map((id) => [id, []]));
    if (!allowed.length) return result;
    const { data: links, error: linkError } = await admin.from('post_attachment_links')
      .select('file_id,post_id,position').in('post_id', allowed).order('position');
    if (linkError) return null;
    if (!links?.length) return result;
    const { data: files, error: fileError } = await admin.from('storage_files')
      .select('id,resource_id,original_name,mime_type,byte_size,checksum')
      .eq('resource_type', 'post_attachment').eq('status', 'ready')
      .in('resource_id', allowed).in('id', links.map((link) => link.file_id));
    if (fileError) return null;
    const byId = new Map((files || []).map((file) => [file.id, file]));
    for (const link of links) {
      const file = byId.get(link.file_id);
      if (!file || file.resource_id !== link.post_id || !result.has(link.post_id)) continue;
      const { resource_id: _resourceId, ...safe } = file;
      result.get(link.post_id).push(safe);
    }
    return result;
  } catch {
    return null;
  }
}

export async function attachFeedSummaries(viewer, posts) {
  const summaries = await getFeedAttachmentSummaries(viewer, posts.map((post) => post.id));
  if (!summaries) return posts;
  return posts.map((post) => summaries.has(post.id) ? { ...post, attachment_summaries: summaries.get(post.id) } : post);
}
