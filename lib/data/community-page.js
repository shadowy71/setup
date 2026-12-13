import 'server-only';
import { getCommunityMembership, listCommunityMembers, listJoinRequests, getCommunityChatConversation } from '@/lib/data/campus';
import { getCommunityPosts } from '@/lib/data/feed';

/** Call only after authenticating and verifying the community is visible. */
export async function loadCommunityPageData(supabase, community, profileId, isStaff) {
  const membershipPromise = getCommunityMembership(supabase, community.id, profileId);
  // Requests remain gated by membership/ownership/staff authorization; do not
  // wait for members, chat, or posts before starting the authorized query.
  const requestsPromise = membershipPromise.then((membership) => {
    const canManage = membership?.role === 'owner' || community.created_by === profileId || membership?.role === 'moderator' || isStaff;
    return canManage ? listJoinRequests(supabase, community.id) : [];
  });
  const [membership, members, chat, posts, requests] = await Promise.all([
    membershipPromise,
    listCommunityMembers(supabase, community.id, { limit: 40 }),
    getCommunityChatConversation(supabase, community.id),
    getCommunityPosts(supabase, community.id, { limit: 20, currentProfileId: profileId }),
    requestsPromise,
  ]);
  return { membership, members, chat, posts, requests };
}
