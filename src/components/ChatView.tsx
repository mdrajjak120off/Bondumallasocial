import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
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
import { db, handleFirestoreError, OperationType, tsToMs } from '../lib/firebase';
import { formatBanglaTime, getPairId } from '../lib/bangla';
import { ChatMessage, ChatThread, LIMITS, UserProfile } from '../types/social';
import { UserAvatar } from './Avatar';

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
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Listen only to chat threads where currentUser is a participant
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
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'chats');
      },
    );
    return unsub;
  }, [currentUser.uid]);

  const activeChatId = selectedOtherUserId
    ? getPairId(currentUser.uid, selectedOtherUserId)
    : null;

  const activeThreadExists = activeChatId
    ? threads.some((t) => t.id === activeChatId)
    : false;

  // Listen to messages only if the chat document exists in Firestore for these two users
  useEffect(() => {
    if (!activeChatId || !activeThreadExists) {
      setMessages([]);
      return;
    }
    const path = `chats/${activeChatId}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(80));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: ChatMessage[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            chatId: String(data.chatId || activeChatId),
            senderId: String(data.senderId || ''),
            text: String(data.text || ''),
            createdAtMs: tsToMs(data.createdAt),
          };
        });
        setMessages(items);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [activeChatId, activeThreadExists]);

  const otherUser = selectedOtherUserId
    ? users.find((u) => u.uid === selectedOtherUserId) || null
    : null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim().slice(0, LIMITS.MESSAGE_TEXT_MAX);
    if (!clean || !selectedOtherUserId || !activeChatId || currentUser.isBlocked) return;
    if (blockedIds.has(selectedOtherUserId)) return;

    const targetName =
      otherUser?.displayName ||
      threads.find((t) => t.id === activeChatId)?.userAName ||
      'সদস্য';
    const targetPhoto = otherUser?.photoUrl || '';

    const [firstId, secondId] = [currentUser.uid, selectedOtherUserId].sort();
    const isCurrentFirst = firstId === currentUser.uid;

    setSending(true);
    try {
      const chatRef = doc(db, 'chats', activeChatId);
      if (!activeThreadExists) {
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
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chats/${activeChatId}/messages`);
    } finally {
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
        : 'ব্যবহারকারী');
    const displayPhoto =
      otherUser?.photoUrl ||
      (threadMeta
        ? threadMeta.userAId === currentUser.uid
          ? threadMeta.userBPhoto
          : threadMeta.userAPhoto
        : '');

    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 flex flex-col h-[72vh] max-h-[680px]">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectThread(null)}
              aria-label="তালিকায় ফিরুন"
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <UserAvatar name={displayName} photoUrl={displayPhoto} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Lock className="w-3 h-3 text-blue-600" />
                <span>কেবল দুজনের ব্যক্তিগত বার্তা</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/60">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
              <MessageCircle className="w-8 h-8 text-blue-300" />
              <p className="text-sm font-medium text-slate-700">
                {displayName}-এর সাথে কথোপকথন শুরু করুন
              </p>
              <p className="text-xs text-slate-500 max-w-xs">
                এই বার্তাগুলো সম্পূর্ণ ব্যক্তিগত এবং শুধুমাত্র আপনারা দুজনেই দেখতে পাবেন।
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
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <p className="break-words">{msg.text}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        mine ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {formatBanglaTime(msg.createdAtMs)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {isBlockedOther || currentUser.isBlocked ? (
          <div className="p-3.5 border-t border-slate-100 text-center text-xs text-rose-600">
            এই কথোপকথনে বার্তা পাঠানো এখন বন্ধ রয়েছে।
          </div>
        ) : (
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-slate-100 flex items-center gap-2 bg-white rounded-b-2xl"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={LIMITS.MESSAGE_TEXT_MAX}
              placeholder="আপনার বার্তা লিখুন..."
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="বার্তা পাঠান"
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
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="ফিরে যান"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-900">ব্যক্তিগত বার্তা</h2>
            <p className="text-xs text-slate-500">১-টু-১ ব্যক্তিগত চ্যাট (কেবল দুজনের জন্য দৃশ্যমান)</p>
          </div>
        </div>
      </div>

      {threads.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-500">সাম্প্রতিক কথোপকথন</h3>
          <div className="divide-y divide-slate-100">
            {threads.map((t) => {
              const otherId = t.userAId === currentUser.uid ? t.userBId : t.userAId;
              if (blockedIds.has(otherId)) return null;
              const u = users.find((x) => x.uid === otherId);
              const name = u?.displayName || (t.userAId === currentUser.uid ? t.userBName : t.userAName);
              const photo = u?.photoUrl || (t.userAId === currentUser.uid ? t.userBPhoto : t.userAPhoto);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectThread(otherId)}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-xl px-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={name} photoUrl={photo} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{name}</p>
                      <p className="text-xs text-slate-500 truncate">{t.lastMessage}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatBanglaTime(t.lastMessageAtMs)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-500">সদস্যদের সাথে বার্তা শুরু করুন</h3>
        <div className="divide-y divide-slate-100">
          {availableContacts.map((person) => (
            <button
              key={person.uid}
              type="button"
              onClick={() => onSelectThread(person.uid)}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-xl px-2 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar name={person.displayName} photoUrl={person.photoUrl} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {person.displayName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{person.city || 'সদস্য'}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-blue-600 shrink-0">চ্যাট করুন</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
