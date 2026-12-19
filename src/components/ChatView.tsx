import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ArrowLeft, Lock, MessageCircle, Send } from 'lucide-react';
import { db, tsToMs } from '../lib/firebase';
import { getPairId } from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import { ChatMessage, ChatThread, LIMITS, UserProfile } from '../types/social';
import { formatPresenceText, isUserActive, UserAvatar, UserBadges } from './Avatar';

interface ChatViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  blockedIds: Set<string>;
  selectedOtherUserId: string | null;
  onSelectThread: (otherUid: string | null) => void;
  onBack: () => void;
}

export function ChatView({
  currentUser,
  users,
  blockedIds,
  selectedOtherUserId,
  onSelectThread,
  onBack,
}: ChatViewProps) {
  const { t, formatTime, language } = useLanguage();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [fetchedOtherUser, setFetchedOtherUser] = useState<UserProfile | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const sendingLockRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Real-time inbox listener for conversations involving currentUser
  useEffect(() => {
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUser.uid),
      limit(40),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatThread[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              participants: data.participants as [string, string],
              userAId: String(data.userAId || ''),
              userAName: String(data.userAName || ''),
              userAPhoto: String(data.userAPhoto || ''),
              userBId: String(data.userBId || ''),
              userBName: String(data.userBName || ''),
              userBPhoto: String(data.userBPhoto || ''),
              lastMessage: String(data.lastMessage || ''),
              lastSenderId: String(data.lastSenderId || ''),
              lastMessageAtMs: tsToMs(data.lastMessageAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs);
        setThreads(list);
      },
      () => {
        setSendError(t('chatLoadThreadsErr'));
      },
    );
    return unsub;
  }, [currentUser.uid, t]);

  const activeChatId = selectedOtherUserId
    ? getPairId(currentUser.uid, selectedOtherUserId)
    : null;

  const [threadConfirmedInDb, setThreadConfirmedInDb] = useState(false);

  // Check if selected other user exists in prop or fetch from Firestore
  useEffect(() => {
    setFetchedOtherUser(null);
    setSendError('');
    if (!selectedOtherUserId) return;
    const found = users.find((u) => u.uid === selectedOtherUserId);
    if (found) return;

    let active = true;
    getDoc(doc(db, 'users', selectedOtherUserId))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const data = snap.data();
        setFetchedOtherUser({
          uid: snap.id,
          displayName: String(data.displayName || t('memberLabel')),
          nameLower: String(data.nameLower || ''),
          bio: String(data.bio || ''),
          city: String(data.city || ''),
          photoUrl: String(data.photoUrl || ''),
          coverUrl: String(data.coverUrl || ''),
          isBlocked: Boolean(data.isBlocked),
          isSample: Boolean(data.isSample),
          isVerified: Boolean(data.isVerified),
          isModerator: Boolean(data.isModerator),
          isPopular: Boolean(data.isPopular),
          role: (data.role || 'user') as UserProfile['role'],
          isOnline: Boolean(data.isOnline),
          lastSeenMs: tsToMs(data.lastSeen),
          settings: (data.settings || undefined) as UserProfile['settings'],
          createdAtMs: tsToMs(data.createdAt),
          updatedAtMs: tsToMs(data.updatedAt),
        });
      })
      .catch(() => {
        // fallback handled by thread metadata
      });

    return () => {
      active = false;
    };
  }, [selectedOtherUserId, users]);

  const activeThreadExists = activeChatId
    ? threads.some((t) => t.id === activeChatId) || threadConfirmedInDb
    : false;

  // Verify thread existence directly on reload when deep-linking into a room
  useEffect(() => {
    setThreadConfirmedInDb(false);
    if (!activeChatId) return;
    let active = true;
    getDoc(doc(db, 'chats', activeChatId))
      .then((snap) => {
        if (active && snap.exists()) {
          setThreadConfirmedInDb(true);
        }
      })
      .catch(() => {
        // Ignore if not yet created
      });
    return () => {
      active = false;
    };
  }, [activeChatId]);

  // Real-time messages listener ordered desc & sorted asc client-side so newest 80 messages are always shown
  useEffect(() => {
    if (!activeChatId || !activeThreadExists) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    setLoadingMessages(true);
    const path = `chats/${activeChatId}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: ChatMessage[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              chatId: String(data.chatId || activeChatId),
              senderId: String(data.senderId || ''),
              text: String(data.text || ''),
              createdAtMs: tsToMs(data.createdAt),
            };
          })
          .sort((a, b) => a.createdAtMs - b.createdAtMs);
        setMessages(items);
        setLoadingMessages(false);
        setSendError('');
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      },
      () => {
        setLoadingMessages(false);
        setSendError(t('chatLoadMsgsErr'));
      },
    );
    return unsub;
  }, [activeChatId, activeThreadExists, t]);

  const otherUser = selectedOtherUserId
    ? users.find((u) => u.uid === selectedOtherUserId) || fetchedOtherUser
    : null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingLockRef.current) return;

    const clean = text.trim().slice(0, LIMITS.MESSAGE_TEXT_MAX);
    if (!clean || !selectedOtherUserId || !activeChatId || currentUser.isBlocked) return;
    if (blockedIds.has(selectedOtherUserId)) {
      setSendError(t('chatBlockedSendErr'));
      return;
    }

    const threadMeta = threads.find((t) => t.id === activeChatId);
    const targetName =
      otherUser?.displayName ||
      (threadMeta
        ? threadMeta.userAId === currentUser.uid
          ? threadMeta.userBName
          : threadMeta.userAName
        : t('memberLabel'));
    const targetPhoto =
      otherUser?.photoUrl ||
      (threadMeta
        ? threadMeta.userAId === currentUser.uid
          ? threadMeta.userBPhoto
          : threadMeta.userAPhoto
        : '');

    const [firstId, secondId] = [currentUser.uid, selectedOtherUserId].sort();
    const isCurrentFirst = firstId === currentUser.uid;

    sendingLockRef.current = true;
    setSending(true);
    setSendError('');

    try {
      const chatRef = doc(db, 'chats', activeChatId);
      const chatSnap = await getDoc(chatRef);

      if (!chatSnap.exists()) {
        await setDoc(chatRef, {
          participants: [firstId, secondId],
          userAId: firstId,
          userAName: isCurrentFirst ? currentUser.displayName : targetName,
          userAPhoto: isCurrentFirst ? currentUser.photoUrl : targetPhoto,
          userBId: secondId,
          userBName: isCurrentFirst ? targetName : currentUser.displayName,
          userBPhoto: isCurrentFirst ? targetPhoto : currentUser.photoUrl,
          lastMessage: clean,
          lastSenderId: currentUser.uid,
          lastMessageAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setThreadConfirmedInDb(true);
      } else {
        await updateDoc(chatRef, {
          lastMessage: clean,
          lastSenderId: currentUser.uid,
          lastMessageAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const msgPath = `chats/${activeChatId}/messages`;
      await addDoc(collection(db, msgPath), {
        chatId: activeChatId,
        senderId: currentUser.uid,
        text: clean,
        createdAt: serverTimestamp(),
      });

      setText('');
    } catch {
      setSendError(t('chatSendErr'));
    } finally {
      sendingLockRef.current = false;
      setSending(false);
    }
  };

  if (selectedOtherUserId) {
    const isBlockedOther = blockedIds.has(selectedOtherUserId);
    const threadMeta = threads.find((t) => t.id === activeChatId);
    const displayName =
      otherUser?.displayName ||
      (threadMeta
        ? threadMeta.userAId === currentUser.uid
          ? threadMeta.userBName
          : threadMeta.userAName
        : t('memberLabel'));
    const displayPhoto =
      otherUser?.photoUrl ||
      (threadMeta
        ? threadMeta.userAId === currentUser.uid
          ? threadMeta.userBPhoto
          : threadMeta.userAPhoto
        : '');

    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col h-[72vh] max-h-[680px]">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectThread(null)}
              aria-label={t('back')}
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <UserAvatar
              name={displayName}
              photoUrl={displayPhoto}
              size="sm"
              online={isUserActive(otherUser)}
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                <span className="truncate">{displayName}</span>
                <UserBadges user={otherUser} size="xs" />
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span
                  className={
                    isUserActive(otherUser)
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : ''
                  }
                >
                  {formatPresenceText(otherUser, language, formatTime)}
                </span>
                <span aria-hidden="true">·</span>
                <Lock className="w-3 h-3 text-blue-600" />
                <span>{t('chatPrivateSubtitle')}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/60 dark:bg-slate-950/60">
          {loadingMessages ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              {t('chatLoadingMsgs')}
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
              <MessageCircle className="w-8 h-8 text-blue-300" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {t('chatStartWith', { name: displayName })}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                {t('chatPrivateEmptyHint')}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const mine = msg.senderId === currentUser.uid;
              return (
                <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      mine
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    <p className="break-words">{msg.text}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        mine ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {formatTime(msg.createdAtMs)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {sendError && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/60 border-t border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {sendError}
          </div>
        )}

        {isBlockedOther || currentUser.isBlocked ? (
          <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-rose-600">
            {t('chatSendDisabled')}
          </div>
        ) : (
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900 rounded-b-2xl"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={LIMITS.MESSAGE_TEXT_MAX}
              placeholder={t('chatInputPlaceholder')}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label={t('sendBtn')}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    );
  }

  const availableContacts = users.filter(
    (u) => u.uid !== currentUser.uid && !u.isBlocked && !blockedIds.has(u.uid),
  );

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('back')}
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('chatTitle')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('chatSubtitle')}</p>
          </div>
        </div>
      </div>

      {sendError && (
        <div className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-2xl px-4 py-3 text-xs text-rose-700 dark:text-rose-300 font-medium">
          {sendError}
        </div>
      )}

      {threads.length > 0 && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">{t('chatRecentTitle')}</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {threads.map((item) => {
              const otherId = item.userAId === currentUser.uid ? item.userBId : item.userAId;
              if (blockedIds.has(otherId)) return null;
              const u = users.find((x) => x.uid === otherId);
              const name =
                u?.displayName || (item.userAId === currentUser.uid ? item.userBName : item.userAName);
              const photo =
                u?.photoUrl || (item.userAId === currentUser.uid ? item.userBPhoto : item.userAPhoto);
              const lastPrefix = item.lastSenderId === currentUser.uid ? t('chatYouPrefix') : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectThread(otherId)}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl px-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      name={name}
                      photoUrl={photo}
                      size="md"
                      online={isUserActive(u)}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                        <span className="truncate">{name}</span>
                        <UserBadges user={u} size="xs" />
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {lastPrefix}
                        {item.lastMessage}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatTime(item.lastMessageAtMs)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">{t('chatStartMembersTitle')}</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {availableContacts.map((person) => (
            <button
              key={person.uid}
              type="button"
              onClick={() => onSelectThread(person.uid)}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl px-2 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar
                  name={person.displayName}
                  photoUrl={person.photoUrl}
                  size="sm"
                  online={isUserActive(person)}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate flex items-center gap-1">
                    <span className="truncate">{person.displayName}</span>
                    <UserBadges user={person} size="xs" />
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {isUserActive(person)
                      ? language === 'bn'
                        ? 'এখন সক্রিয়'
                        : 'Active now'
                      : formatPresenceText(person, language, formatTime)}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">{t('chatNowBtn')}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
