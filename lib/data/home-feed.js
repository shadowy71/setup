import 'server-only';
import { getCampusFeed } from '@/lib/data/feed';

/** Enrich a feed page without waiting for its independent rail and count reads. */
export async function getCampusFeedWithFollowState(supabase, options) {
  const result = await getCampusFeed(supabase, options);
  const profileId = options.currentProfileId;
  const authorIds = [...new Set(result.items.map((item) => item.post?.author_id).filter((id) => id && id !== profileId))];
  if (!authorIds.length) return result;
  const { data: follows, error } = await supabase.from('user_follows').select('followed_id').eq('follower_id', profileId).in('followed_id', authorIds);
  const following = new Set((follows || []).map((row) => row.followed_id));
  for (const item of result.items) if (item.post && item.post.author_id !== profileId) {
    item.post.following_by_me = error ? null : following.has(item.post.author_id);
  }
  return result;
}
