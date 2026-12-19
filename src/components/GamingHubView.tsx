import React, { useMemo, useRef, useState } from 'react';
import { Gamepad2, RotateCcw, Trophy, Users, Video, Zap } from 'lucide-react';
import { Community, Post, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, UserBadges } from './Avatar';

interface GamingHubViewProps {
  users: UserProfile[];
  posts: Post[];
  groups: Community[];
  onOpenProfile: (uid: string) => void;
  onOpenGroup: (groupId: string) => void;
  onViewPost: (postId: string) => void;
}

type GamingTab = 'videos' | 'creators' | 'groups' | 'games';

function ReactionGame() {
  const { language, formatNumber } = useLanguage();
  const isBn = language === 'bn';
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'ready' | 'done' | 'early'>('idle');
  const [ms, setMs] = useState<number | null>(null);
  const [bestMs, setBestMs] = useState<number | null>(() => {
    try {
      const saved = Number(localStorage.getItem('bm_reflex_best_ms'));
      return saved > 0 ? saved : null;
    } catch {
      return null;
    }
  });
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const start = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setPhase('waiting');
    setMs(null);
    const delay = 1400 + Math.floor(Math.random() * 2200);
    timerRef.current = window.setTimeout(() => {
      startRef.current = performance.now();
      setPhase('ready');
    }, delay);
  };

  const handleTap = () => {
    if (phase === 'idle' || phase === 'done' || phase === 'early') {
      start();
      return;
    }
    if (phase === 'waiting') {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setPhase('early');
      return;
    }
    if (phase === 'ready') {
      const score = Math.max(1, Math.round(performance.now() - startRef.current));
      setMs(score);
      setPhase('done');
      if (bestMs === null || score < bestMs) {
        setBestMs(score);
        try {
          localStorage.setItem('bm_reflex_best_ms', String(score));
        } catch {
          // ignore
        }
      }
    }
  };

  const bgClass =
    phase === 'ready'
      ? 'bg-emerald-600 text-white'
      : phase === 'waiting'
        ? 'bg-amber-600 text-white'
        : phase === 'early'
          ? 'bg-rose-600 text-white'
          : 'bg-slate-900 dark:bg-[#081220] text-white';

  return (
    <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-500" />
          <span>{isBn ? 'রিফ্লেক্স স্পিড টেস্ট' : 'Reflex Speed Test'}</span>
        </h3>
        {bestMs !== null && (
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            {isBn ? `সেরা: ${formatNumber(bestMs)}ms` : `Best: ${formatNumber(bestMs)}ms`}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleTap}
        className={`w-full h-36 rounded-2xl font-bold text-base sm:text-lg transition-colors flex flex-col items-center justify-center gap-1 ${bgClass}`}
      >
        {phase === 'idle' && (
          <span>{isBn ? 'শুরু করতে ট্যাপ করুন' : 'Tap to Start'}</span>
        )}
        {phase === 'waiting' && (
          <span>{isBn ? 'সবুজ হওয়ার জন্য অপেক্ষা করুন...' : 'Wait for green...'}</span>
        )}
        {phase === 'ready' && <span>{isBn ? 'এখনই ক্লিক করুন!' : 'TAP NOW!'}</span>}
        {phase === 'early' && (
          <span>{isBn ? 'খুব তাড়াতাড়ি! আবার চেষ্টা করুন' : 'Too early! Tap to retry'}</span>
        )}
        {phase === 'done' && ms !== null && (
          <>
            <span>{formatNumber(ms)} ms</span>
            <span className="text-xs font-medium opacity-80">
              {isBn ? 'আবার খেলতে ট্যাপ করুন' : 'Tap to play again'}
            </span>
          </>
        )}
      </button>
    </div>
  );
}

const MEMORY_SYMBOLS = ['🎮', '🏆', '⚡', '🔥', '🎯', '🚀'];

function MemoryMatchGame() {
  const { language, formatNumber } = useLanguage();
  const isBn = language === 'bn';

  const makeDeck = () =>
    [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]
      .sort(() => Math.random() - 0.5)
      .map((symbol, idx) => ({ id: idx, symbol }));

  const [deck, setDeck] = useState(makeDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const reset = () => {
    setDeck(makeDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  const handleFlip = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return;
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      if (deck[next[0]].symbol === deck[next[1]].symbol) {
        setMatched((m) => [...m, next[0], next[1]]);
        setFlipped([]);
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const won = matched.length === deck.length;

  return (
    <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {isBn ? 'মেমোরি ম্যাচ' : 'Memory Match'}
        </h3>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>{isBn ? `চাল: ${formatNumber(moves)}` : `Moves: ${formatNumber(moves)}`}</span>
          <button
            type="button"
            onClick={reset}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#142338] text-slate-600 dark:text-slate-300"
            title="Reset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {deck.map((card, idx) => {
          const open = flipped.includes(idx) || matched.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`h-14 rounded-xl text-xl font-bold border transition-all ${
                open
                  ? 'bg-blue-50 dark:bg-[#122b4d] border-blue-300 dark:border-[#224675]'
                  : 'bg-slate-100 dark:bg-[#142338] border-slate-200 dark:border-[#1c2c42] hover:border-blue-400'
              }`}
            >
              {open ? card.symbol : '?'}
            </button>
          );
        })}
      </div>

      {won && (
        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 text-center">
          {isBn
            ? `অভিনন্দন! ${formatNumber(moves)} চালে জিতেছেন!`
            : `You won in ${formatNumber(moves)} moves!`}
        </p>
      )}
    </div>
  );
}

export function GamingHubView({
  users,
  posts,
  groups,
  onOpenProfile,
  onOpenGroup,
  onViewPost,
}: GamingHubViewProps) {
  const { language, formatNumber, formatTime } = useLanguage();
  const isBn = language === 'bn';
  const [tab, setTab] = useState<GamingTab>('games');

  const gamingCreators = useMemo(
    () => users.filter((u) => !u.isSample && u.badgeType === 'gaming'),
    [users],
  );

  const gamingGroups = useMemo(
    () =>
      groups.filter((g) => {
        const txt = `${g.name} ${g.category} ${g.description}`.toLowerCase();
        return txt.includes('game') || txt.includes('gaming') || txt.includes('esport') || txt.includes('গেম');
      }),
    [groups],
  );

  const gamingPosts = useMemo(
    () =>
      posts.filter((p) => {
        if (p.visibility === 'draft') return false;
        const txt = `${p.text}`.toLowerCase();
        return (
          txt.includes('game') ||
          txt.includes('gaming') ||
          txt.includes('pubg') ||
          txt.includes('free fire') ||
          txt.includes('valorant') ||
          txt.includes('গেম')
        );
      }),
    [posts],
  );

  const tabs: { id: GamingTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'games', label: isBn ? 'ইনস্ট্যান্ট গেমস' : 'Instant Games', icon: Gamepad2 },
    { id: 'creators', label: isBn ? 'গেমিং ক্রিয়েটর' : 'Gaming Creators', icon: Trophy },
    { id: 'videos', label: isBn ? 'গেমিং পোস্ট/ভিডিও' : 'Gaming Feed', icon: Video },
    { id: 'groups', label: isBn ? 'গেমিং গ্রুপ' : 'Gaming Groups', icon: Users },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'গেমিং হাব' : 'Gaming Hub'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'ইনস্ট্যান্ট গেম খেলুন, ভেরিফায়েড গেমার ও গেমিং গ্রুপ খুঁজুন'
                : 'Play instant games, follow verified gamers, and explore gaming groups'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border ${
                  tab === item.id
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'games' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ReactionGame />
          <MemoryMatchGame />
        </div>
      )}

      {tab === 'creators' && (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3">
          {gamingCreators.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              {isBn
                ? 'এখনো কোনো গেমিং ব্যাজধারী ক্রিয়েটর নেই।'
                : 'No verified Gaming Badge creators yet. Apply from Creator Dashboard!'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {gamingCreators.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => onOpenProfile(u.uid)}
                  className="p-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] hover:bg-slate-50 dark:hover:bg-[#142338] flex items-center gap-3 text-left"
                >
                  <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1 truncate">
                      <span className="truncate">{u.displayName}</span>
                      <UserBadges user={u} size="xs" />
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatNumber(u.followersCount || 0)} {isBn ? 'ফলোয়ার' : 'followers'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'groups' && (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-2.5">
          {gamingGroups.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              {isBn ? 'কোনো গেমিং গ্রুপ পাওয়া যায়নি।' : 'No gaming groups created yet.'}
            </p>
          ) : (
            gamingGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onOpenGroup(g.id)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] hover:bg-slate-50 dark:hover:bg-[#142338] flex items-center justify-between text-left"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {g.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {g.description || g.category}
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-[#60a5fa] shrink-0">
                  {formatNumber(g.members?.length || 0)} {isBn ? 'সদস্য' : 'members'}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'videos' && (
        <div className="space-y-3">
          {gamingPosts.length === 0 ? (
            <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {isBn ? 'কোনো গেমিং পোস্ট পাওয়া যায়নি।' : 'No gaming posts yet.'}
            </div>
          ) : (
            gamingPosts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onViewPost(p.id)}
                className="w-full bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 text-left space-y-1.5 hover:border-blue-500/40"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {p.authorName}{' '}
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    · {formatTime(p.createdAtMs)}
                  </span>
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-3">{p.text}</p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
