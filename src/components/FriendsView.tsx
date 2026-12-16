import React, { useState } from 'react';
import { Check, MessageCircle, UserCheck, UserMinus, UserPlus, X } from 'lucide-react';
import { Friendship, UserProfile } from '../types/social';
import { getPairId, toBanglaDigits } from '../lib/bangla';
import { UserAvatar } from './Avatar';

interface FriendsViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  friendships: Friendship[];
  blockedIds: Set<string>;
  onOpenProfile: (uid: string) => void;
  onOpenChat: (uid: string) => void;
  onSendRequest: (targetUser: UserProfile) => Promise<void>;
  onAcceptRequest: (friendship: Friendship) => Promise<void>;
  onRemoveFriendship: (friendship: Friendship) => Promise<void>;
}

export function FriendsView({
  currentUser,
  users,
  friendships,
  blockedIds,
  onOpenProfile,
  onOpenChat,
  onSendRequest,
  onAcceptRequest,
  onRemoveFriendship,
}: FriendsViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [segment, setSegment] = useState<'all' | 'requests' | 'suggestions'>('all');

  const friendshipByOtherId = new Map<string, Friendship>();
  friendships.forEach((f) => {
    const otherId = f.users.find((id) => id !== currentUser.uid);
    if (otherId) friendshipByOtherId.set(otherId, f);
  });

  const incomingRequests = friendships.filter(
    (f) => f.status === 'pending' && f.recipientId === currentUser.uid && !blockedIds.has(f.requesterId),
  );

  const outgoingRequests = friendships.filter(
    (f) => f.status === 'pending' && f.requesterId === currentUser.uid && !blockedIds.has(f.recipientId),
  );

  const acceptedFriends = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => {
      const otherId = f.users.find((id) => id !== currentUser.uid) || '';
      const userObj = users.find((u) => u.uid === otherId);
      const name =
        userObj?.displayName ||
        (f.requesterId === currentUser.uid ? f.recipientName : f.requesterName);
      const photo =
        userObj?.photoUrl ||
        (f.requesterId === currentUser.uid ? f.recipientPhoto : f.requesterPhoto);
      return {
        friendship: f,
        uid: otherId,
        displayName: name,
        photoUrl: photo,
        city: userObj?.city || '',
      };
    })
    .filter((item) => item.uid && !blockedIds.has(item.uid));

  const suggestions = users.filter(
    (u) =>
      u.uid !== currentUser.uid &&
      !u.isBlocked &&
      !blockedIds.has(u.uid) &&
      !friendshipByOtherId.has(u.uid),
  );

  const wrapAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">বন্ধু তালিকা</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {toBanglaDigits(acceptedFriends.length)} জন বন্ধু · {toBanglaDigits(incomingRequests.length)}টি অনুরোধ
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSegment('all')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              segment === 'all' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            সব বন্ধু ({toBanglaDigits(acceptedFriends.length)})
          </button>
          <button
            type="button"
            onClick={() => setSegment('requests')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              segment === 'requests' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            অনুরোধ ({toBanglaDigits(incomingRequests.length)})
          </button>
          <button
            type="button"
            onClick={() => setSegment('suggestions')}
            className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              segment === 'suggestions' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            নতুন বন্ধু খুঁজুন
          </button>
        </div>
      </div>

      {/* Incoming Friend Requests */}
      {(segment === 'requests' || (segment === 'all' && incomingRequests.length > 0)) && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">আগত বন্ধু অনুরোধ</h3>
          {incomingRequests.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">এই মুহূর্তে কোনো নতুন অনুরোধ নেই।</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {incomingRequests.map((req) => (
                <div key={req.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(req.requesterId)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <UserAvatar name={req.requesterName} photoUrl={req.requesterPhoto} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {req.requesterName}
                      </p>
                      <p className="text-xs text-slate-500">আপনাকে বন্ধু হতে অনুরোধ করেছেন</p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => wrapAction(req.id, () => onAcceptRequest(req))}
                      className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>গ্রহণ</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => wrapAction(req.id, () => onRemoveFriendship(req))}
                      className="min-h-[40px] px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>বাতিল</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {segment === 'requests' && outgoingRequests.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h4 className="text-xs font-semibold text-slate-500">আপনার পাঠানো অনুরোধ</h4>
              {outgoingRequests.map((req) => (
                <div key={req.id} className="flex items-center justify-between gap-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(req.recipientId)}
                    className="flex items-center gap-2.5 min-w-0 text-left"
                  >
                    <UserAvatar name={req.recipientName} photoUrl={req.recipientPhoto} size="sm" />
                    <span className="text-sm font-medium text-slate-800 truncate">
                      {req.recipientName}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => wrapAction(req.id, () => onRemoveFriendship(req))}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 text-slate-600 text-xs font-medium hover:bg-slate-200"
                  >
                    অনুরোধ বাতিল
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Accepted Friends */}
      {segment === 'all' && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">আপনার বন্ধুরা</h3>
          {acceptedFriends.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              এখনো কোনো বন্ধু যুক্ত হয়নি। নিচের তালিকা থেকে নতুন বন্ধু অনুরোধ পাঠান!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {acceptedFriends.map((friend) => (
                <div
                  key={friend.uid}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(friend.uid)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <UserAvatar name={friend.displayName} photoUrl={friend.photoUrl} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {friend.displayName}
                      </p>
                      {friend.city && (
                        <p className="text-xs text-slate-500 truncate">{friend.city}</p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenChat(friend.uid)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>মেসেজ</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === friend.friendship.id}
                      onClick={() =>
                        wrapAction(friend.friendship.id, () => onRemoveFriendship(friend.friendship))
                      }
                      aria-label="বন্ধুত্ব বাতিল"
                      className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-slate-100 hover:text-rose-600 flex items-center justify-center"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Suggestions */}
      {(segment === 'suggestions' || segment === 'all') && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">পরিচিত হতে পারেন</h3>
          {suggestions.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">নতুন কোনো পরামর্শ এই মুহূর্তে নেই।</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {suggestions.map((person) => {
                const pairId = getPairId(currentUser.uid, person.uid);
                return (
                  <div
                    key={person.uid}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProfile(person.uid)}
                      className="flex items-center gap-3 min-w-0 text-left"
                    >
                      <UserAvatar name={person.displayName} photoUrl={person.photoUrl} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {person.displayName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {person.city ? `${person.city} · ` : ''}
                          {person.bio || 'বন্ধুমেলা সদস্য'}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === pairId || currentUser.isBlocked}
                        onClick={() => wrapAction(pairId, () => onSendRequest(person))}
                        className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>বন্ধু যোগ</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {segment === 'suggestions' && outgoingRequests.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>মোট {toBanglaDigits(outgoingRequests.length)} জনকে অনুরোধ পাঠানো হয়েছে।</span>
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
