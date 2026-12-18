import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
  WriteBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { LIMITS, UserProfile } from '../types/social';

export const CASCADE_BATCH_MAX_OPS = 450;

export interface CascadeCommunityDoc {
  id: string;
  collectionName: 'pages' | 'groups';
  name: string;
  type: 'page' | 'group';
  members: string[];
  admins: string[];
  editors: string[];
  moderators: string[];
  memberCount: number;
}

export interface CascadeExternalCommentRef {
  parentId: string;
  commentPath: string;
  currentCommentCount: number;
}

export interface CascadeDeletePlan {
  uid: string;
  userDocExists: boolean;
  privateDocPaths: string[];
  profileCreatorSettingsExists: boolean;
  personalPostIds: string[];
  ownedCommunityPostIds: string[];
  personalPostSubcollectionPaths: string[];
  ownedCommunityPostSubcollectionPaths: string[];
  shortIds: string[];
  shortSubcollectionPaths: string[];
  externalPostComments: CascadeExternalCommentRef[];
  externalShortComments: CascadeExternalCommentRef[];
  marketplaceIds: string[];
  ownedPages: CascadeCommunityDoc[];
  ownedGroups: CascadeCommunityDoc[];
  pageCreatorSettingsIds: string[];
}

export interface CascadeDeleteProgress {
  phase: 'subcollections' | 'documents';
  completedOps: number;
  totalOps: number;
  batchIndex: number;
  totalBatches: number;
}

export interface CascadeDeleteOptions {
  includeMarketplace: boolean;
  communityAction: 'transfer' | 'delete';
  transferToUser?: UserProfile | null;
  onProgress?: (progress: CascadeDeleteProgress) => void;
}

export interface CascadeDeleteSummary {
  deletedDocsCount: number;
  transferredCommunitiesCount: number;
  batchesCommitted: number;
}

function mapCommunitySnap(
  id: string,
  collectionName: 'pages' | 'groups',
  data: Record<string, unknown>,
): CascadeCommunityDoc {
  return {
    id,
    collectionName,
    name: String(data.name || ''),
    type: collectionName === 'pages' ? 'page' : 'group',
    members: Array.isArray(data.members) ? (data.members as string[]) : [],
    admins: Array.isArray(data.admins) ? (data.admins as string[]) : [],
    editors: Array.isArray(data.editors) ? (data.editors as string[]) : [],
    moderators: Array.isArray(data.moderators) ? (data.moderators as string[]) : [],
    memberCount: Number(data.memberCount || 0),
  };
}

export function getCascadeCounts(
  plan: CascadeDeletePlan,
  includeMarketplace: boolean,
  communityAction: 'transfer' | 'delete',
) {
  const deletedPostIds = new Set(
    communityAction === 'delete'
      ? [...plan.personalPostIds, ...plan.ownedCommunityPostIds]
      : plan.personalPostIds,
  );
  const postsToDeleteCount = deletedPostIds.size;

  const commentPaths = new Set<string>();
  const reactionPaths = new Set<string>();

  plan.personalPostSubcollectionPaths.forEach((p) => {
    if (p.includes('/comments/')) commentPaths.add(p);
    else reactionPaths.add(p);
  });

  if (communityAction === 'delete') {
    plan.ownedCommunityPostSubcollectionPaths.forEach((p) => {
      if (p.includes('/comments/')) commentPaths.add(p);
      else reactionPaths.add(p);
    });
  }

  plan.shortSubcollectionPaths.forEach((p) => {
    if (p.includes('/comments/')) commentPaths.add(p);
    else reactionPaths.add(p);
  });

  plan.externalPostComments.forEach((item) => commentPaths.add(item.commentPath));
  plan.externalShortComments.forEach((item) => commentPaths.add(item.commentPath));

  const commentsToDeleteCount = commentPaths.size;
  const reactionsAndLikesCount = reactionPaths.size;

  const userDocsCount = plan.userDocExists ? 1 : 0;
  const shortsCount = plan.shortIds.length;
  const marketplaceCount = includeMarketplace ? plan.marketplaceIds.length : 0;
  const pagesCount = plan.ownedPages.length;
  const groupsCount = plan.ownedGroups.length;
  const preservedCommunityPostsCount =
    communityAction === 'transfer' ? plan.ownedCommunityPostIds.length : 0;

  return {
    users: userDocsCount,
    posts: postsToDeleteCount,
    shorts: shortsCount,
    comments: commentsToDeleteCount,
    reactionsAndLikes: reactionsAndLikesCount,
    marketplace: marketplaceCount,
    totalMarketplaceAvailable: plan.marketplaceIds.length,
    pages: pagesCount,
    groups: groupsCount,
    preservedCommunityPostsCount,
    totalAffectedDocs:
      userDocsCount +
      plan.privateDocPaths.length +
      postsToDeleteCount +
      shortsCount +
      commentsToDeleteCount +
      reactionsAndLikesCount +
      marketplaceCount +
      (communityAction === 'delete'
        ? pagesCount + groupsCount + plan.pageCreatorSettingsIds.length
        : 0) +
      (plan.profileCreatorSettingsExists ? 1 : 0),
  };
}

export async function scanUserCascadeData(uid: string): Promise<CascadeDeletePlan> {
  try {
    const [
      userSnap,
      privateSnap,
      profileSettingsSnap,
      ownedPagesSnap,
      ownedGroupsSnap,
      userPostsSnap,
      userShortsSnap,
      userMarketplaceSnap,
      postsWithCommentsSnap,
      shortsWithCommentsSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDocs(query(collection(db, `users/${uid}/private`), limit(20))),
      getDoc(doc(db, 'creatorSettings', uid)),
      getDocs(query(collection(db, 'pages'), where('creatorId', '==', uid), limit(200))),
      getDocs(query(collection(db, 'groups'), where('creatorId', '==', uid), limit(200))),
      getDocs(query(collection(db, 'posts'), where('authorId', '==', uid), limit(500))),
      getDocs(query(collection(db, 'shorts'), where('authorId', '==', uid), limit(500))),
      getDocs(query(collection(db, 'marketplace'), where('sellerId', '==', uid), limit(500))),
      getDocs(query(collection(db, 'posts'), where('commentCount', '>', 0), limit(200))),
      getDocs(query(collection(db, 'shorts'), where('commentCount', '>', 0), limit(150))),
    ]);

    const ownedPages = ownedPagesSnap.docs.map((d) =>
      mapCommunitySnap(d.id, 'pages', d.data() as Record<string, unknown>),
    );
    const ownedGroups = ownedGroupsSnap.docs.map((d) =>
      mapCommunitySnap(d.id, 'groups', d.data() as Record<string, unknown>),
    );

    const ownedCommunities = [...ownedPages, ...ownedGroups];
    const ownedCommunityIdSet = new Set(ownedCommunities.map((c) => c.id));

    // Fetch all posts inside owned pages/groups + page creatorSettings docs
    const communityPostSnaps = await Promise.all(
      ownedCommunities.map((comm) =>
        getDocs(query(collection(db, 'posts'), where('communityId', '==', comm.id), limit(500))),
      ),
    );
    const pageSettingsSnaps = await Promise.all(
      ownedPages.map((p) => getDoc(doc(db, 'creatorSettings', p.id))),
    );

    const pageCreatorSettingsIds = ownedPages
      .filter((_, idx) => pageSettingsSnaps[idx]?.exists())
      .map((p) => p.id);

    const ownedCommunityPostIdSet = new Set<string>();
    communityPostSnaps.forEach((snap) => {
      snap.docs.forEach((d) => ownedCommunityPostIdSet.add(d.id));
    });

    const personalPostIdSet = new Set<string>();
    userPostsSnap.docs.forEach((d) => {
      const commId = String(d.data().communityId || '');
      if (!commId || !ownedCommunityIdSet.has(commId)) {
        personalPostIdSet.add(d.id);
      }
    });

    const personalPostIds = Array.from(personalPostIdSet);
    const ownedCommunityPostIds = Array.from(ownedCommunityPostIdSet);
    const shortIds = userShortsSnap.docs.map((d) => d.id);
    const marketplaceIds = userMarketplaceSnap.docs.map((d) => d.id);

    // Fetch subcollections (comments + reactions) for personal posts
    const personalPostSubcollectionPaths: string[] = [];
    const personalCommentSeen = new Set<string>();
    await Promise.all(
      personalPostIds.map(async (postId) => {
        const [cmtsSnap, reactsSnap] = await Promise.all([
          getDocs(query(collection(db, `posts/${postId}/comments`), limit(500))),
          getDocs(query(collection(db, `posts/${postId}/reactions`), limit(500))),
        ]);
        cmtsSnap.docs.forEach((c) => {
          const path = `posts/${postId}/comments/${c.id}`;
          personalCommentSeen.add(path);
          personalPostSubcollectionPaths.push(path);
        });
        reactsSnap.docs.forEach((r) => {
          personalPostSubcollectionPaths.push(`posts/${postId}/reactions/${r.id}`);
        });
      }),
    );

    // Fetch subcollections (comments + reactions) for owned community posts (excluding already-scanned personal posts)
    const ownedCommunityPostSubcollectionPaths: string[] = [];
    const communityCommentAuthorMap = new Map<string, { postId: string; count: number }>();
    await Promise.all(
      ownedCommunityPostIds.map(async (postId) => {
        if (personalPostIdSet.has(postId)) return;
        const [cmtsSnap, reactsSnap] = await Promise.all([
          getDocs(query(collection(db, `posts/${postId}/comments`), limit(500))),
          getDocs(query(collection(db, `posts/${postId}/reactions`), limit(500))),
        ]);
        cmtsSnap.docs.forEach((c) => {
          const path = `posts/${postId}/comments/${c.id}`;
          ownedCommunityPostSubcollectionPaths.push(path);
          if (String(c.data().authorId || '') === uid) {
            const existing = communityCommentAuthorMap.get(postId) || {
              postId,
              count: cmtsSnap.docs.length,
            };
            communityCommentAuthorMap.set(postId, existing);
          }
        });
        reactsSnap.docs.forEach((r) => {
          ownedCommunityPostSubcollectionPaths.push(`posts/${postId}/reactions/${r.id}`);
        });
      }),
    );

    // Fetch subcollections (comments + likes) for user shorts
    const shortSubcollectionPaths: string[] = [];
    const shortIdSet = new Set(shortIds);
    await Promise.all(
      shortIds.map(async (shortId) => {
        const [cmtsSnap, likesSnap] = await Promise.all([
          getDocs(query(collection(db, `shorts/${shortId}/comments`), limit(500))),
          getDocs(query(collection(db, `shorts/${shortId}/likes`), limit(500))),
        ]);
        cmtsSnap.docs.forEach((c) => {
          shortSubcollectionPaths.push(`shorts/${shortId}/comments/${c.id}`);
        });
        likesSnap.docs.forEach((l) => {
          shortSubcollectionPaths.push(`shorts/${shortId}/likes/${l.id}`);
        });
      }),
    );

    // Fetch comments authored by uid on OTHER posts (surviving posts)
    const externalPostComments: CascadeExternalCommentRef[] = [];
    const otherPostDocs = postsWithCommentsSnap.docs.filter((d) => !personalPostIdSet.has(d.id));
    await Promise.all(
      otherPostDocs.map(async (postDoc) => {
        const currentCount = Number(postDoc.data().commentCount || 0);
        const cmtsSnap = await getDocs(
          query(
            collection(db, `posts/${postDoc.id}/comments`),
            where('authorId', '==', uid),
            limit(500),
          ),
        );
        cmtsSnap.docs.forEach((c) => {
          const path = `posts/${postDoc.id}/comments/${c.id}`;
          if (!personalCommentSeen.has(path)) {
            externalPostComments.push({
              parentId: postDoc.id,
              commentPath: path,
              currentCommentCount: currentCount,
            });
          }
        });
      }),
    );

    // Fetch comments authored by uid on OTHER shorts
    const externalShortComments: CascadeExternalCommentRef[] = [];
    const otherShortDocs = shortsWithCommentsSnap.docs.filter((d) => !shortIdSet.has(d.id));
    await Promise.all(
      otherShortDocs.map(async (shortDoc) => {
        const currentCount = Number(shortDoc.data().commentCount || 0);
        const cmtsSnap = await getDocs(
          query(
            collection(db, `shorts/${shortDoc.id}/comments`),
            where('authorId', '==', uid),
            limit(500),
          ),
        );
        cmtsSnap.docs.forEach((c) => {
          externalShortComments.push({
            parentId: shortDoc.id,
            commentPath: `shorts/${shortDoc.id}/comments/${c.id}`,
            currentCommentCount: currentCount,
          });
        });
      }),
    );

    return {
      uid,
      userDocExists: userSnap.exists(),
      privateDocPaths: privateSnap.docs.map((d) => `users/${uid}/private/${d.id}`),
      profileCreatorSettingsExists: profileSettingsSnap.exists(),
      personalPostIds,
      ownedCommunityPostIds,
      personalPostSubcollectionPaths,
      ownedCommunityPostSubcollectionPaths,
      shortIds,
      shortSubcollectionPaths,
      externalPostComments,
      externalShortComments,
      marketplaceIds,
      ownedPages,
      ownedGroups,
      pageCreatorSettingsIds,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }
}

type BatchOp = (batch: WriteBatch) => void;

export async function executeCascadeDelete(
  plan: CascadeDeletePlan,
  options: CascadeDeleteOptions,
): Promise<CascadeDeleteSummary> {
  const { uid } = plan;
  const { includeMarketplace, communityAction, transferToUser, onProgress } = options;

  const ownedCommunities = [...plan.ownedPages, ...plan.ownedGroups];
  if (ownedCommunities.length > 0 && communityAction === 'transfer' && !transferToUser) {
    throw new Error('New owner is required when transferring Pages/Groups ownership.');
  }

  // Phase 1: Subcollection deletions (MUST commit before parent doc deletions so exists(parent) rules pass)
  const phase1Ops: BatchOp[] = [];
  const phase1Paths = new Set<string>();

  const addPhase1Delete = (docPath: string) => {
    if (phase1Paths.has(docPath)) return;
    phase1Paths.add(docPath);
    phase1Ops.push((batch) => batch.delete(doc(db, docPath)));
  };

  plan.privateDocPaths.forEach(addPhase1Delete);
  plan.personalPostSubcollectionPaths.forEach(addPhase1Delete);
  plan.shortSubcollectionPaths.forEach(addPhase1Delete);

  if (communityAction === 'delete') {
    plan.ownedCommunityPostSubcollectionPaths.forEach(addPhase1Delete);
  } else {
    // Only delete comments authored by uid on surviving external/community posts
    plan.externalPostComments.forEach((item) => addPhase1Delete(item.commentPath));
  }

  // When deleting communities, still delete uid's comments on posts OUTSIDE owned communities
  if (communityAction === 'delete') {
    const ownedCommPostSet = new Set(plan.ownedCommunityPostIds);
    plan.externalPostComments.forEach((item) => {
      if (!ownedCommPostSet.has(item.parentId)) {
        addPhase1Delete(item.commentPath);
      }
    });
  }

  plan.externalShortComments.forEach((item) => addPhase1Delete(item.commentPath));

  // Phase 2: Parent doc deletes + surviving commentCount decrements + community transfers
  const phase2Ops: BatchOp[] = [];
  const phase2DeletePaths = new Set<string>();

  const addPhase2Delete = (docPath: string) => {
    if (phase2DeletePaths.has(docPath)) return;
    phase2DeletePaths.add(docPath);
    phase2Ops.push((batch) => batch.delete(doc(db, docPath)));
  };

  plan.personalPostIds.forEach((postId) => addPhase2Delete(`posts/${postId}`));
  if (communityAction === 'delete') {
    plan.ownedCommunityPostIds.forEach((postId) => addPhase2Delete(`posts/${postId}`));
  }

  plan.shortIds.forEach((shortId) => addPhase2Delete(`shorts/${shortId}`));

  if (includeMarketplace) {
    plan.marketplaceIds.forEach((itemId) => addPhase2Delete(`marketplace/${itemId}`));
  }

  // Adjust commentCount on surviving posts where uid's comments were deleted
  const postDeleteCountMap = new Map<string, { current: number; removed: number }>();
  const deletedPostIdSet = new Set(
    communityAction === 'delete'
      ? [...plan.personalPostIds, ...plan.ownedCommunityPostIds]
      : plan.personalPostIds,
  );

  plan.externalPostComments.forEach((item) => {
    if (deletedPostIdSet.has(item.parentId)) return;
    const prev = postDeleteCountMap.get(item.parentId) || {
      current: item.currentCommentCount,
      removed: 0,
    };
    prev.removed += 1;
    postDeleteCountMap.set(item.parentId, prev);
  });

  postDeleteCountMap.forEach((info, postId) => {
    const nextCount = Math.max(0, Math.round(info.current - info.removed));
    phase2Ops.push((batch) =>
      batch.update(doc(db, 'posts', postId), {
        commentCount: nextCount,
        updatedAt: serverTimestamp(),
      }),
    );
  });

  const shortDeleteCountMap = new Map<string, { current: number; removed: number }>();
  const deletedShortIdSet = new Set(plan.shortIds);
  plan.externalShortComments.forEach((item) => {
    if (deletedShortIdSet.has(item.parentId)) return;
    const prev = shortDeleteCountMap.get(item.parentId) || {
      current: item.currentCommentCount,
      removed: 0,
    };
    prev.removed += 1;
    shortDeleteCountMap.set(item.parentId, prev);
  });

  shortDeleteCountMap.forEach((info, shortId) => {
    const nextCount = Math.max(0, Math.round(info.current - info.removed));
    phase2Ops.push((batch) =>
      batch.update(doc(db, 'shorts', shortId), {
        commentCount: nextCount,
        updatedAt: serverTimestamp(),
      }),
    );
  });

  let transferredCommunitiesCount = 0;

  if (ownedCommunities.length > 0) {
    if (communityAction === 'delete') {
      plan.ownedPages.forEach((p) => addPhase2Delete(`pages/${p.id}`));
      plan.ownedGroups.forEach((g) => addPhase2Delete(`groups/${g.id}`));
      plan.pageCreatorSettingsIds.forEach((id) => addPhase2Delete(`creatorSettings/${id}`));
    } else if (transferToUser) {
      transferredCommunitiesCount = ownedCommunities.length;
      const newCreatorName = (transferToUser.displayName || 'Member').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX,
      );

      ownedCommunities.forEach((comm) => {
        const filteredMembers = comm.members.filter((m) => m !== uid);
        const nextMembers = filteredMembers.includes(transferToUser.uid)
          ? filteredMembers.slice(0, 500)
          : [transferToUser.uid, ...filteredMembers].slice(0, 500);

        const filteredAdmins = comm.admins.filter((a) => a !== uid);
        const nextAdmins = filteredAdmins.includes(transferToUser.uid)
          ? filteredAdmins.slice(0, 50)
          : [transferToUser.uid, ...filteredAdmins].slice(0, 50);

        const nextEditors = comm.editors.filter((e) => e !== uid).slice(0, 50);
        const nextModerators = comm.moderators.filter((m) => m !== uid).slice(0, 50);

        const removedCreatorWasMember = comm.members.includes(uid) ? 1 : 0;
        const newOwnerWasMember = comm.members.includes(transferToUser.uid) ? 0 : 1;
        const nextMemberCount = Math.max(
          nextMembers.length,
          Math.round(comm.memberCount - removedCreatorWasMember + newOwnerWasMember),
        );

        phase2Ops.push((batch) =>
          batch.update(doc(db, comm.collectionName, comm.id), {
            creatorId: transferToUser.uid,
            creatorName: newCreatorName,
            admins: nextAdmins,
            editors: nextEditors,
            moderators: nextModerators,
            members: nextMembers,
            memberCount: nextMemberCount,
            updatedAt: serverTimestamp(),
          }),
        );
      });

      plan.pageCreatorSettingsIds.forEach((pageId) => {
        phase2Ops.push((batch) =>
          batch.update(doc(db, 'creatorSettings', pageId), {
            ownerId: transferToUser.uid,
            updatedAt: serverTimestamp(),
          }),
        );
      });
    }
  }

  if (plan.profileCreatorSettingsExists) {
    addPhase2Delete(`creatorSettings/${uid}`);
  }
  if (plan.userDocExists) {
    addPhase2Delete(`users/${uid}`);
  }

  // Split each phase into chunks of max 450 ops per writeBatch
  const chunkOps = (ops: BatchOp[]): BatchOp[][] => {
    const chunks: BatchOp[][] = [];
    for (let i = 0; i < ops.length; i += CASCADE_BATCH_MAX_OPS) {
      chunks.push(ops.slice(i, i + CASCADE_BATCH_MAX_OPS));
    }
    return chunks;
  };

  const phase1Chunks = chunkOps(phase1Ops);
  const phase2Chunks = chunkOps(phase2Ops);
  const totalBatches = Math.max(1, phase1Chunks.length + phase2Chunks.length);
  const totalOps = phase1Ops.length + phase2Ops.length;
  let completedOps = 0;
  let batchIndex = 0;

  try {
    for (const chunk of phase1Chunks) {
      batchIndex += 1;
      const batch = writeBatch(db);
      chunk.forEach((fn) => fn(batch));
      await batch.commit();
      completedOps += chunk.length;
      onProgress?.({
        phase: 'subcollections',
        completedOps,
        totalOps,
        batchIndex,
        totalBatches,
      });
    }

    for (const chunk of phase2Chunks) {
      batchIndex += 1;
      const batch = writeBatch(db);
      chunk.forEach((fn) => fn(batch));
      await batch.commit();
      completedOps += chunk.length;
      onProgress?.({
        phase: 'documents',
        completedOps,
        totalOps,
        batchIndex,
        totalBatches,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  return {
    deletedDocsCount: phase1Paths.size + phase2DeletePaths.size,
    transferredCommunitiesCount,
    batchesCommitted: batchIndex,
  };
}
