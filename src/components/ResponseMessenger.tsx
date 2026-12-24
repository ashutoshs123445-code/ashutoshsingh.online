import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  Briefcase,
  Check,
  CheckCheck,
  Heart,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mic,
  Pause,
  Play,
  Reply,
  Send,
  ShieldCheck,
  Smile,
  Square,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { OWNER_EMAIL, PROFILE } from '../data/portfolioData';
import {
  base64ToBlobUrl,
  blobToBase64,
  compressImageToDataUrl,
  computeSafetyCode,
  decryptPayload,
  encryptPayload,
  generateAesThreadKey,
  getOrCreateIdentityKeyPair,
  unwrapAesKeyWithEcdh,
  unwrapAesKeyWithPassphrase,
  wrapAesKeyWithEcdh,
  wrapAesKeyWithPassphrase,
  type IdentityKeyBundle,
} from '../lib/e2eCrypto';
import {
  auth,
  completeRedirectSignIn,
  db,
  FIREBASE_PROJECT_ID,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from '../lib/firebase';

type ChannelType = 'professional' | 'personal';
type MsgType = 'text' | 'image' | 'audio';

interface OwnerConfigDoc {
  ownerUid: string;
  ownerName: string;
  publicKeyJwk: string;
  isOnline: boolean;
  lastSeen?: Timestamp;
  updatedAt?: Timestamp;
}

interface ThreadDoc {
  id: string;
  visitorUid: string;
  visitorName: string;
  visitorPhoto?: string;
  channel: ChannelType;
  visitorPublicKeyJwk: string;
  visitorWrappedKey: string;
  ownerWrappedKey?: string;
  passphraseWrappedKey?: string;
  passphraseSalt?: string;
  lastMessageType: 'none' | MsgType;
  unreadByOwner: number;
  unreadByVisitor: number;
  visitorTyping: boolean;
  ownerTyping: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface RawMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  msgType: MsgType;
  ciphertext: string;
  iv: string;
  mimeType?: string;
  durationSec?: number;
  replyToId?: string;
  replyToLabel?: string;
  reactions?: Record<string, string>;
  readByRecipient: boolean;
  deleted: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface DecryptedMessage extends RawMessageDoc {
  decryptedText?: string;
  decryptedMediaUrl?: string;
  decryptionError?: boolean;
}

interface DecryptedTextPayload {
  text: string;
}

interface DecryptedImagePayload {
  dataUrl: string;
  caption?: string;
}

interface DecryptedAudioPayload {
  base64: string;
  mimeType: string;
}

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '🙏', '🚀'];
const COMPOSER_EMOJIS = ['😊', '👋', '🔥', '🚀', '💡', '🙏', '❤️', '🎉', '👏', '🤝', '✨', '⚡'];
const MAX_VOICE_SECONDS = 60;

function formatClockTime(ts?: Timestamp): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatLastSeen(ts?: Timestamp, isOnline?: boolean): string {
  if (isOnline) return 'Online · End-to-End Encrypted';
  if (!ts) return 'Offline · End-to-End Encrypted';
  try {
    const date = ts.toDate();
    return `Last seen ${date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    })} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return 'End-to-End Encrypted';
  }
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function VoiceNotePlayer({
  src,
  durationSec,
  isMine,
}: {
  src: string;
  durationSec?: number;
  isMine: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(durationSec ?? 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setProgress(0);
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  return (
    <div className="flex min-w-[200px] max-w-[260px] items-center gap-3 py-1">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
          isMine
            ? 'bg-[#0b8ea6] text-white shadow-sm hover:bg-[#09778b]'
            : 'bg-[#6f52d9] text-white shadow-sm hover:bg-[#5c40c4]'
        }`}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-900/10">
          <div
            className={`h-full rounded-full transition-[width] duration-150 ${
              isMine ? 'bg-[#0b8ea6]' : 'bg-[#6f52d9]'
            }`}
            style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-medium text-[#5f6878]">
          <span className="font-mono-code">Voice note</span>
          <span className="font-mono-code">{formatDuration(duration)}</span>
        </div>
      </div>
    </div>
  );
}

export function ResponseMessenger() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [identity, setIdentity] = useState<IdentityKeyBundle | null>(null);
  const [ownerConfig, setOwnerConfig] = useState<OwnerConfigDoc | null>(null);

  const [threads, setThreads] = useState<ThreadDoc[]>([]);
  const [activeChannel, setActiveChannel] = useState<ChannelType>('professional');
  const [ownerSelectedThreadId, setOwnerSelectedThreadId] = useState<string>('');

  const [unlockedKeys, setUnlockedKeys] = useState<Record<string, CryptoKey>>({});
  const [rawMessages, setRawMessages] = useState<RawMessageDoc[]>([]);
  const [decryptedMessages, setDecryptedMessages] = useState<DecryptedMessage[]>([]);

  const [composerText, setComposerText] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<{
    dataUrl: string;
    mimeType: string;
  } | null>(null);
  const [replyTo, setReplyTo] = useState<{ id: string; label: string } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);

  const [sending, setSending] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [safetyCode, setSafetyCode] = useState<string>('');
  const [passphraseInput, setPassphraseInput] = useState('');
  const [unlockPassphraseInput, setUnlockPassphraseInput] = useState('');
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastTypingSentRef = useRef<number>(0);
  const typingClearTimerRef = useRef<number | null>(null);
  const sealedOwnerThreadsRef = useRef<Set<string>>(new Set());
  const markReadInFlightRef = useRef<Set<string>>(new Set());
  const activeBlobUrlsRef = useRef<string[]>([]);

  const isOwner = Boolean(
    user?.emailVerified && user?.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()
  );

  // Determine the active thread ID
  const activeThreadId = useMemo(() => {
    if (!user) return '';
    if (isOwner) {
      return ownerSelectedThreadId || threads[0]?.id || '';
    }
    return `${user.uid}_${activeChannel}`;
  }, [user, isOwner, ownerSelectedThreadId, threads, activeChannel]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [threads, activeThreadId]
  );

  const activeAesKey = activeThreadId ? unlockedKeys[activeThreadId] : undefined;

  // Test Firestore connection and finalize any redirect login once on mount
  useEffect(() => {
    void testConnection();
    void completeRedirectSignIn();
  }, []);

  // Auth state listener + local ECDH keypair setup
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        const bundle = await getOrCreateIdentityKeyPair(nextUser.uid);
        setIdentity(bundle);
      } else {
        setIdentity(null);
        setThreads([]);
        setRawMessages([]);
        setDecryptedMessages([]);
        setUnlockedKeys({});
      }
    });
    return () => unsub();
  }, []);

  // Publish user profile & owner encryption public key upon sign-in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !identity) return;

    const syncIdentity = async () => {
      try {
        const userPayload: Record<string, unknown> = {
          uid: user.uid,
          displayName: (user.displayName || user.email || 'Visitor').slice(0, 80),
          publicKeyJwk: identity.publicKeyJwkString,
          isOnline: true,
          lastSeen: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (user.photoURL && user.photoURL.length <= 500) {
          userPayload.photoURL = user.photoURL;
        }
        await setDoc(doc(db, 'users', user.uid), userPayload, { merge: true });

        if (user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
          await setDoc(
            doc(db, 'ownerConfig', 'encryption'),
            {
              ownerUid: user.uid,
              ownerName: PROFILE.fullName,
              publicKeyJwk: identity.publicKeyJwkString,
              isOnline: true,
              lastSeen: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
      } catch (err) {
        console.error('Failed to publish identity keys:', err);
      }
    };

    void syncIdentity();
  }, [authReady, user, identity]);

  // Listen to ownerConfig/encryption once signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const ref = doc(db, 'ownerConfig', 'encryption');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setOwnerConfig(snap.data() as OwnerConfigDoc);
        } else {
          setOwnerConfig(null);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'ownerConfig/encryption');
        } catch (wrapped) {
          setErrorNotice(
            wrapped instanceof Error
              ? wrapped.message
              : 'Unable to load encryption configuration.'
          );
        }
      }
    );
    return () => unsub();
  }, [authReady, user]);

  // Listen to user's threads (visitor sees own 2 channels; owner sees all threads)
  useEffect(() => {
    if (!authReady || !user) return;

    const threadsRef = collection(db, 'threads');
    const q = isOwner
      ? query(threadsRef, orderBy('updatedAt', 'desc'), limit(50))
      : query(threadsRef, where('visitorUid', '==', user.uid), limit(10));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const nextThreads: ThreadDoc[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ThreadDoc, 'id'>),
        }));
        setThreads(nextThreads);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'threads');
        } catch (wrapped) {
          setErrorNotice(
            wrapped instanceof Error
              ? wrapped.message
              : 'Unable to load conversations.'
          );
        }
      }
    );
    return () => unsub();
  }, [authReady, user, isOwner]);

  // Unwrap AES thread key automatically whenever activeThread changes
  useEffect(() => {
    if (!activeThread || !identity || !user) return;
    if (unlockedKeys[activeThread.id]) return;

    let cancelled = false;
    const unlock = async () => {
      try {
        if (isOwner) {
          if (activeThread.ownerWrappedKey) {
            const key = await unwrapAesKeyWithEcdh(
              activeThread.ownerWrappedKey,
              identity.privateKey,
              activeThread.visitorPublicKeyJwk
            );
            if (!cancelled) {
              setUnlockedKeys((prev) => ({ ...prev, [activeThread.id]: key }));
            }
          }
        } else {
          const key = await unwrapAesKeyWithEcdh(
            activeThread.visitorWrappedKey,
            identity.privateKey,
            activeThread.visitorPublicKeyJwk
          );
          if (!cancelled) {
            setUnlockedKeys((prev) => ({ ...prev, [activeThread.id]: key }));
          }
        }
      } catch {
        // Key mismatch (e.g., new browser/cleared localStorage); handled gracefully in UI
      }
    };

    void unlock();
    return () => {
      cancelled = true;
    };
  }, [activeThread, identity, user, isOwner, unlockedKeys]);

  // Auto-seal ownerWrappedKey once owner publishes publicKeyJwk (for visitor threads)
  useEffect(() => {
    if (
      isOwner ||
      !activeThread ||
      !activeAesKey ||
      !identity ||
      !ownerConfig?.publicKeyJwk ||
      activeThread.ownerWrappedKey ||
      sealedOwnerThreadsRef.current.has(activeThread.id)
    ) {
      return;
    }

    sealedOwnerThreadsRef.current.add(activeThread.id);
    const sealForOwner = async () => {
      try {
        const ownerWrappedKey = await wrapAesKeyWithEcdh(
          activeAesKey,
          identity.privateKey,
          ownerConfig.publicKeyJwk
        );
        await updateDoc(doc(db, 'threads', activeThread.id), {
          ownerWrappedKey,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        sealedOwnerThreadsRef.current.delete(activeThread.id);
        console.error('Failed to seal key for owner:', err);
      }
    };

    void sealForOwner();
  }, [isOwner, activeThread, activeAesKey, identity, ownerConfig]);

  // Subscribe to messages for activeThread
  useEffect(() => {
    if (!authReady || !user || !activeThread) {
      setRawMessages([]);
      return;
    }

    const msgQuery = query(
      collection(db, 'threads', activeThread.id, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(80)
    );

    const unsub = onSnapshot(
      msgQuery,
      (snapshot) => {
        const list: RawMessageDoc[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RawMessageDoc, 'id'>),
        }));
        setRawMessages(list);
      },
      (err) => {
        try {
          handleFirestoreError(
            err,
            OperationType.LIST,
            `threads/${activeThread.id}/messages`
          );
        } catch (wrapped) {
          setErrorNotice(
            wrapped instanceof Error
              ? wrapped.message
              : 'Unable to load messages.'
          );
        }
      }
    );

    return () => unsub();
  }, [authReady, user, activeThread]);

  // Decrypt incoming messages client-side
  useEffect(() => {
    let cancelled = false;
    activeBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    activeBlobUrlsRef.current = [];

    const runDecrypt = async () => {
      const results: DecryptedMessage[] = await Promise.all(
        rawMessages.map(async (msg) => {
          if (msg.deleted) {
            return { ...msg, decryptedText: 'This message was deleted' };
          }
          if (!activeAesKey) {
            return { ...msg, decryptionError: true };
          }
          try {
            const plain = await decryptPayload(activeAesKey, msg.ciphertext, msg.iv);
            if (msg.msgType === 'text') {
              const parsed = JSON.parse(plain) as DecryptedTextPayload;
              return { ...msg, decryptedText: parsed.text };
            }
            if (msg.msgType === 'image') {
              const parsed = JSON.parse(plain) as DecryptedImagePayload;
              return {
                ...msg,
                decryptedMediaUrl: parsed.dataUrl,
                decryptedText: parsed.caption,
              };
            }
            if (msg.msgType === 'audio') {
              const parsed = JSON.parse(plain) as DecryptedAudioPayload;
              const blobUrl = base64ToBlobUrl(
                parsed.base64,
                parsed.mimeType || msg.mimeType || 'audio/webm'
              );
              activeBlobUrlsRef.current.push(blobUrl);
              return { ...msg, decryptedMediaUrl: blobUrl };
            }
            return { ...msg };
          } catch {
            return { ...msg, decryptionError: true };
          }
        })
      );
      if (!cancelled) {
        setDecryptedMessages(results);
      }
    };

    void runDecrypt();

    return () => {
      cancelled = true;
    };
  }, [rawMessages, activeAesKey]);

  // Scroll to bottom when messages update
  useEffect(() => {
    const el = messagesScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [decryptedMessages.length, activeThreadId]);

  // Mark incoming messages as read & clear unread count (outside onSnapshot)
  useEffect(() => {
    if (!user || !activeThread) return;

    const isSelfThread = activeThread.visitorUid === user.uid;
    const unreadIncoming = rawMessages.filter(
      (m) =>
        m.senderUid !== user.uid &&
        !m.readByRecipient &&
        !markReadInFlightRef.current.has(m.id)
    );
    const needsThreadReset = isSelfThread
      ? activeThread.unreadByOwner > 0 || activeThread.unreadByVisitor > 0
      : isOwner
        ? activeThread.unreadByOwner > 0
        : activeThread.unreadByVisitor > 0;

    if (unreadIncoming.length === 0 && !needsThreadReset) return;

    const markRead = async () => {
      try {
        for (const msg of unreadIncoming.slice(0, 15)) {
          markReadInFlightRef.current.add(msg.id);
          await updateDoc(
            doc(db, 'threads', activeThread.id, 'messages', msg.id),
            {
              readByRecipient: true,
              updatedAt: serverTimestamp(),
            }
          );
        }
        if (needsThreadReset) {
          await updateDoc(doc(db, 'threads', activeThread.id), {
            ...(isSelfThread
              ? { unreadByOwner: 0, unreadByVisitor: 0 }
              : isOwner
                ? { unreadByOwner: 0 }
                : { unreadByVisitor: 0 }),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Failed to update read receipts:', err);
      }
    };

    void markRead();
  }, [rawMessages, activeThread, user, isOwner]);

  // Compute E2E Safety Fingerprint when security modal opens
  useEffect(() => {
    if (!showSecurityModal || !identity) return;
    let cancelled = false;
    const peerJwk = isOwner
      ? activeThread?.visitorPublicKeyJwk
      : ownerConfig?.publicKeyJwk;
    void computeSafetyCode(identity.publicKeyJwkString, peerJwk).then((code) => {
      if (!cancelled) setSafetyCode(code);
    });
    return () => {
      cancelled = true;
    };
  }, [showSecurityModal, identity, isOwner, activeThread, ownerConfig]);

  // Ensure thread & AES key exist before sending (also lets owner start a Saved Notes / Self-Test thread)
  const ensureThreadAndKey = useCallback(async (): Promise<{
    threadId: string;
    aesKey: CryptoKey;
  }> => {
    if (!user || !user.emailVerified || !identity) {
      throw new Error('Please sign in with a verified Google account first.');
    }

    if (isOwner && activeThread) {
      if (!activeAesKey) {
        throw new Error(
          'Unlock this visitor thread with the shared passphrase first.'
        );
      }
      return { threadId: activeThread.id, aesKey: activeAesKey };
    }

    const threadId = `${user.uid}_${activeChannel}`;
    const existingSelfThread = threads.find((t) => t.id === threadId);
    const existingSelfKey = unlockedKeys[threadId];
    if (existingSelfThread && existingSelfKey) {
      if (isOwner) setOwnerSelectedThreadId(threadId);
      return { threadId, aesKey: existingSelfKey };
    }

    // Create new thread with fresh AES-256-GCM key
    const aesKey = await generateAesThreadKey();
    const visitorWrappedKey = await wrapAesKeyWithEcdh(
      aesKey,
      identity.privateKey,
      identity.publicKeyJwkString
    );

    const threadPayload: Record<string, unknown> = {
      visitorUid: user.uid,
      visitorName: (
        isOwner
          ? `${PROFILE.fullName} (Self Notes)`
          : user.displayName || user.email || 'Visitor'
      ).slice(0, 80),
      channel: activeChannel,
      visitorPublicKeyJwk: identity.publicKeyJwkString,
      visitorWrappedKey,
      lastMessageType: 'none',
      unreadByOwner: 0,
      unreadByVisitor: 0,
      visitorTyping: false,
      ownerTyping: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (user.photoURL && user.photoURL.length <= 500) {
      threadPayload.visitorPhoto = user.photoURL;
    }

    const ownerPubJwk = isOwner
      ? identity.publicKeyJwkString
      : ownerConfig?.publicKeyJwk;

    if (ownerPubJwk) {
      threadPayload.ownerWrappedKey = await wrapAesKeyWithEcdh(
        aesKey,
        identity.privateKey,
        ownerPubJwk
      );
    }

    try {
      await setDoc(doc(db, 'threads', threadId), threadPayload);
      setUnlockedKeys((prev) => ({ ...prev, [threadId]: aesKey }));
      if (isOwner) {
        setOwnerSelectedThreadId(threadId);
      }
      return { threadId, aesKey };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `threads/${threadId}`);
    }
  }, [
    user,
    identity,
    isOwner,
    activeThread,
    activeAesKey,
    activeChannel,
    ownerConfig,
    threads,
    unlockedKeys,
  ]);

  // Debounced typing indicator (never fires on every keystroke)
  const updateTypingState = useCallback(
    async (isTyping: boolean) => {
      if (!user || !activeThread) return;
      const now = Date.now();
      if (isTyping && now - lastTypingSentRef.current < 1800) {
        return;
      }
      lastTypingSentRef.current = now;
      try {
        await updateDoc(doc(db, 'threads', activeThread.id), {
          ...(isOwner ? { ownerTyping: isTyping } : { visitorTyping: isTyping }),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore transient typing update errors
      }
    },
    [user, activeThread, isOwner]
  );

  const handleComposerChange = (value: string) => {
    setComposerText(value);
    if (!activeThread) return;
    if (value.trim().length > 0) {
      void updateTypingState(true);
      if (typingClearTimerRef.current) {
        window.clearTimeout(typingClearTimerRef.current);
      }
      typingClearTimerRef.current = window.setTimeout(() => {
        void updateTypingState(false);
      }, 2600);
    } else {
      void updateTypingState(false);
    }
  };

  const sendEncryptedMessage = async (
    msgType: MsgType,
    plaintextJson: string,
    extra?: { mimeType?: string; durationSec?: number }
  ) => {
    if (!user) return;
    setSending(true);
    setErrorNotice(null);

    try {
      const { threadId, aesKey } = await ensureThreadAndKey();
      const { ciphertext, iv } = await encryptPayload(aesKey, plaintextJson);

      if (ciphertext.length > 740000) {
        throw new Error(
          'Encrypted attachment exceeds the 740KB message limit. Try a shorter note or smaller photo.'
        );
      }

      const msgId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const msgPayload: Record<string, unknown> = {
        senderUid: user.uid,
        senderName: (
          (isOwner ? PROFILE.fullName : user.displayName) ||
          user.email ||
          'User'
        ).slice(0, 80),
        msgType,
        ciphertext,
        iv,
        readByRecipient: false,
        deleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (extra?.mimeType) {
        msgPayload.mimeType = extra.mimeType.slice(0, 80);
      }
      if (typeof extra?.durationSec === 'number') {
        msgPayload.durationSec = Math.min(120, Math.max(0, extra.durationSec));
      }
      if (replyTo) {
        msgPayload.replyToId = replyTo.id.slice(0, 128);
        msgPayload.replyToLabel = replyTo.label.slice(0, 80);
      }

      await setDoc(
        doc(db, 'threads', threadId, 'messages', msgId),
        msgPayload
      );

      const isSelfThread = threadId.startsWith(`${user.uid}_`) && isOwner;
      await updateDoc(doc(db, 'threads', threadId), {
        lastMessageType: msgType,
        ...(isSelfThread
          ? { unreadByOwner: 0, unreadByVisitor: 0, ownerTyping: false }
          : isOwner
            ? { unreadByVisitor: increment(1), ownerTyping: false }
            : { unreadByOwner: increment(1), visitorTyping: false }),
        updatedAt: serverTimestamp(),
      });

      setReplyTo(null);
    } catch (err) {
      setErrorNotice(
        err instanceof Error ? err.message : 'Unable to send encrypted message.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendText = async () => {
    const trimmed = composerText.trim();
    if (!trimmed && !pendingPhoto) return;

    if (pendingPhoto) {
      const payload: DecryptedImagePayload = {
        dataUrl: pendingPhoto.dataUrl,
        ...(trimmed ? { caption: trimmed } : {}),
      };
      setPendingPhoto(null);
      setComposerText('');
      await sendEncryptedMessage('image', JSON.stringify(payload), {
        mimeType: pendingPhoto.mimeType,
      });
      return;
    }

    setComposerText('');
    setShowEmojiPicker(false);
    const payload: DecryptedTextPayload = { text: trimmed };
    await sendEncryptedMessage('text', JSON.stringify(payload));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendText();
    }
  };

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorNotice(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPendingPhoto(compressed);
    } catch (err) {
      setErrorNotice(
        err instanceof Error ? err.message : 'Could not process image.'
      );
    }
  };

  const stopRecordingInternal = useCallback((shouldSend: boolean) => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;

    if (!recorder) {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setRecording(false);
      setRecordSeconds(0);
      return;
    }

    if (!shouldSend) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      audioChunksRef.current = [];
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
    } else if (shouldSend) {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const handleStartRecording = async () => {
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorNotice(
        'Voice recording is not supported in this browser. Make sure you opened the site over HTTPS.'
      );
      return;
    }
    setErrorNotice(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;

      let recorder: MediaRecorder;
      try {
        recorder = supportedMime
          ? new MediaRecorder(stream, {
              mimeType: supportedMime,
              audioBitsPerSecond: 32000,
            })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      audioChunksRef.current = [];
      recordStartRef.current = Date.now();
      setRecordSeconds(0);
      setRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;

        const actualMime = recorder.mimeType || supportedMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        audioChunksRef.current = [];
        const elapsed = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        setRecordSeconds(0);
        if (blob.size < 128) {
          setErrorNotice('Voice note was too short — hold/record for at least 1 second.');
          return;
        }
        try {
          const base64 = await blobToBase64(blob);
          const payload: DecryptedAudioPayload = {
            base64,
            mimeType: actualMime,
          };
          await sendEncryptedMessage('audio', JSON.stringify(payload), {
            mimeType: actualMime,
            durationSec: Math.min(MAX_VOICE_SECONDS, elapsed),
          });
        } catch (err) {
          setErrorNotice(
            err instanceof Error ? err.message : 'Unable to send voice note.'
          );
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);

      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordStartRef.current) / 1000);
        setRecordSeconds(secs);
        if (secs >= MAX_VOICE_SECONDS) {
          stopRecordingInternal(true);
        }
      }, 300);
    } catch (err) {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      const errName =
        typeof err === 'object' && err !== null && 'name' in err
          ? String((err as { name?: unknown }).name)
          : '';
      if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setErrorNotice('No microphone was detected on this device.');
      } else if (errName === 'NotAllowedError' || errName === 'SecurityError') {
        setErrorNotice(
          'Microphone permission blocked. Allow Microphone access in your browser site settings and try again.'
        );
      } else {
        setErrorNotice(
          err instanceof Error
            ? `Unable to start microphone: ${err.message}`
            : 'Microphone access failed. Enable mic permissions to record voice notes.'
        );
      }
      setRecording(false);
    }
  };

  const handleToggleReaction = async (msg: DecryptedMessage, emoji: string) => {
    if (!user || !activeThread) return;
    setReactionTargetId(null);
    const current = { ...(msg.reactions ?? {}) };
    if (current[user.uid] === emoji) {
      delete current[user.uid];
    } else {
      current[user.uid] = emoji;
    }

    try {
      await updateDoc(
        doc(db, 'threads', activeThread.id, 'messages', msg.id),
        {
          reactions: current,
          updatedAt: serverTimestamp(),
        }
      );
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `threads/${activeThread.id}/messages/${msg.id}`
      );
    }
  };

  const handleSoftDelete = async (msg: DecryptedMessage) => {
    if (!user || !activeThread) return;
    if (msg.senderUid !== user.uid && !isOwner) return;
    try {
      await updateDoc(
        doc(db, 'threads', activeThread.id, 'messages', msg.id),
        {
          deleted: true,
          updatedAt: serverTimestamp(),
        }
      );
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `threads/${activeThread.id}/messages/${msg.id}`
      );
    }
  };

  const handleSetSharedPassphrase = async () => {
    const phrase = passphraseInput.trim();
    if (phrase.length < 4) {
      setErrorNotice('Passphrase must be at least 4 characters.');
      return;
    }
    try {
      const { threadId, aesKey } = await ensureThreadAndKey();
      const { wrappedKey, salt } = await wrapAesKeyWithPassphrase(aesKey, phrase);
      await updateDoc(doc(db, 'threads', threadId), {
        passphraseWrappedKey: wrappedKey,
        passphraseSalt: salt,
        updatedAt: serverTimestamp(),
      });
      setPassphraseInput('');
      setStatusNotice('Shared E2E backup passphrase saved on this conversation.');
    } catch (err) {
      setErrorNotice(
        err instanceof Error ? err.message : 'Unable to save passphrase.'
      );
    }
  };

  const handleUnlockWithPassphrase = async () => {
    if (!activeThread?.passphraseWrappedKey || !activeThread.passphraseSalt) {
      return;
    }
    const phrase = unlockPassphraseInput.trim();
    if (!phrase) return;
    setErrorNotice(null);
    try {
      const key = await unwrapAesKeyWithPassphrase(
        activeThread.passphraseWrappedKey,
        activeThread.passphraseSalt,
        phrase
      );
      setUnlockedKeys((prev) => ({ ...prev, [activeThread.id]: key }));
      setUnlockPassphraseInput('');
      setStatusNotice('Conversation unlocked with shared E2E passphrase.');

      // Re-wrap key for this device/role so future loads are automatic
      if (identity) {
        if (isOwner) {
          const ownerWrappedKey = await wrapAesKeyWithEcdh(
            key,
            identity.privateKey,
            activeThread.visitorPublicKeyJwk
          );
          await updateDoc(doc(db, 'threads', activeThread.id), {
            ownerWrappedKey,
            updatedAt: serverTimestamp(),
          });
        } else {
          const visitorWrappedKey = await wrapAesKeyWithEcdh(
            key,
            identity.privateKey,
            identity.publicKeyJwkString
          );
          await updateDoc(doc(db, 'threads', activeThread.id), {
            visitorPublicKeyJwk: identity.publicKeyJwkString,
            visitorWrappedKey,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch {
      setErrorNotice('Incorrect passphrase for this conversation.');
    }
  };

  const handleRotateDeviceKey = async () => {
    if (!user || !identity || !activeThread || isOwner) return;
    setErrorNotice(null);
    try {
      const newAesKey = await generateAesThreadKey();
      const visitorWrappedKey = await wrapAesKeyWithEcdh(
        newAesKey,
        identity.privateKey,
        identity.publicKeyJwkString
      );
      const patch: Record<string, unknown> = {
        visitorPublicKeyJwk: identity.publicKeyJwkString,
        visitorWrappedKey,
        updatedAt: serverTimestamp(),
      };
      if (ownerConfig?.publicKeyJwk) {
        patch.ownerWrappedKey = await wrapAesKeyWithEcdh(
          newAesKey,
          identity.privateKey,
          ownerConfig.publicKeyJwk
        );
      }
      await updateDoc(doc(db, 'threads', activeThread.id), patch);
      setUnlockedKeys((prev) => ({ ...prev, [activeThread.id]: newAesKey }));
      setStatusNotice(
        'Generated fresh E2E session key for this device. New messages are encrypted end-to-end.'
      );
    } catch (err) {
      setErrorNotice(
        err instanceof Error ? err.message : 'Failed to rotate device key.'
      );
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setErrorNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname || 'this domain';
        setErrorNotice(
          `Domain "${host}" is not authorized in Firebase Authentication yet. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains (Project: ${FIREBASE_PROJECT_ID}).`
        );
      } else {
        setErrorNotice(
          err instanceof Error
            ? err.message
            : 'Google Sign-In was cancelled or failed.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setErrorNotice(null);
    try {
      if (user?.emailVerified) {
        await updateDoc(doc(db, 'users', user.uid), {
          isOnline: false,
          lastSeen: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
        if (isOwner) {
          await updateDoc(doc(db, 'ownerConfig', 'encryption'), {
            isOnline: false,
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
      }
      await signOutUser();
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Sign-out failed.');
    }
  };

  const peerIsTyping = activeThread
    ? isOwner
      ? activeThread.visitorTyping
      : activeThread.ownerTyping
    : false;

  const peerTitle = isOwner
    ? activeThread?.visitorName || `${PROFILE.fullName} (Self Notes)`
    : PROFILE.fullName;

  const peerSubtitle = isOwner
    ? activeThread
      ? `${activeThread.channel === 'professional' ? 'Professional' : 'Personal'} Channel · E2E Encrypted`
      : 'Type or tap mic to test E2E chat'
    : peerIsTyping
      ? 'typing…'
      : formatLastSeen(ownerConfig?.lastSeen, ownerConfig?.isOnline);

  const needsPassphraseUnlock =
    Boolean(activeThread) &&
    !activeAesKey &&
    Boolean(activeThread?.passphraseWrappedKey);

  const missingOwnerKey =
    Boolean(activeThread) &&
    isOwner &&
    !activeAesKey &&
    !activeThread?.ownerWrappedKey &&
    !activeThread?.passphraseWrappedKey;

  const visitorDeviceMismatch =
    Boolean(activeThread) &&
    !isOwner &&
    !activeAesKey &&
    !activeThread?.passphraseWrappedKey;

  const composerLocked = sending || Boolean(activeThread && !activeAesKey);

  return (
    <section
      id="response"
      className="relative z-[2] mx-auto max-w-[1160px] scroll-mt-24 px-4 pt-20 pb-16 sm:px-7 sm:py-24"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-code mb-2.5 text-[11px] uppercase tracking-[0.14em] text-[#0b8ea6]">
            06 · Direct Response · End-to-End Encrypted
          </p>
          <h2 className="font-display text-[clamp(30px,4vw,44px)] font-bold leading-[1.1] tracking-[-0.025em] text-[#101522]">
            Response Messenger
          </h2>
          <p className="mt-2 max-w-[66ch] text-[15px] leading-[1.6] text-[#5f6878]">
            Reach me directly for <strong className="font-semibold text-[#101522]">Professional</strong>{' '}
            collaborations or <strong className="font-semibold text-[#101522]">Personal</strong>{' '}
            conversations — with encrypted text, photos, voice message notes, replies, reactions, and live receipts.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/45 px-4 py-2 text-xs font-medium text-[#101522] shadow-sm backdrop-blur-xl">
          <Lock className="h-3.5 w-3.5 text-[#0b8ea6]" />
          <span>ECDH P-256 + AES-256-GCM</span>
        </div>
      </div>

      <div className="glass-panel overflow-hidden p-0">
        {!authReady ? (
          <div className="flex min-h-[380px] items-center justify-center p-10 text-sm text-[#5f6878]">
            Initializing encrypted messenger…
          </div>
        ) : !user ? (
          <div className="grid items-center gap-8 p-8 md:grid-cols-[1.15fr_0.85fr] md:p-12">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#0b8ea6]/25 bg-[#0b8ea6]/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0b8ea6]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero-Knowledge Client Encryption
              </div>
              <h3 className="font-display mt-4 text-2xl font-bold tracking-[-0.02em] text-[#101522] md:text-3xl">
                Chat privately with {PROFILE.fullName}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.7] text-[#5f6878]">
                Sign in with Google to generate your browser’s private ECDH encryption keys. Choose{' '}
                <strong className="text-[#101522]">Professional</strong> for internships, projects, and AI work, or{' '}
                <strong className="text-[#101522]">Personal</strong> for direct catch-ups — all encrypted before leaving your device.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authLoading}
                  className="btn-glass-primary inline-flex cursor-pointer items-center gap-2.5 px-6 py-3.5 text-sm font-semibold disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4 text-[#0b8ea6]" />
                  {authLoading ? 'Signing in…' : 'Sign in with Google to Message'}
                </button>
              </div>
              {errorNotice && (
                <div className="mt-3 space-y-1.5 text-xs font-medium text-rose-700">
                  <p>{errorNotice}</p>
                  {errorNotice.includes('Authorized domains') && (
                    <a
                      href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold text-[#0b8ea6] underline"
                    >
                      Open Firebase Authorized Domains →
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="grid gap-3">
              <div className="rounded-2xl border border-white/75 bg-white/45 p-4 backdrop-blur-md">
                <div className="flex items-center gap-2.5 font-semibold text-[#101522]">
                  <Briefcase className="h-4 w-4 text-[#0b8ea6]" />
                  <span>Professional Channel</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5f6878]">
                  Project inquiries, AI architecture, freelance web portals, and collaboration pitches.
                </p>
              </div>
              <div className="rounded-2xl border border-white/75 bg-white/45 p-4 backdrop-blur-md">
                <div className="flex items-center gap-2.5 font-semibold text-[#101522]">
                  <Heart className="h-4 w-4 text-[#6f52d9]" />
                  <span>Personal Channel</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5f6878]">
                  College friends, quick voice notes, encrypted photos, and personal replies.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid md:h-[600px] md:grid-cols-[290px_1fr]">
            {/* Left Sidebar: Channel Switcher (Visitor) or Thread Inbox (Owner) */}
            <aside className="flex flex-col border-b border-white/55 bg-white/30 backdrop-blur-md md:min-h-0 md:border-r md:border-b-0">
              <div className="flex items-center justify-between gap-2 border-b border-white/55 px-3.5 py-2.5 sm:px-4 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="h-8 w-8 rounded-full border border-white/80 object-cover sm:h-9 sm:w-9"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0b8ea6]/15 font-bold text-[#0b8ea6] sm:h-9 sm:w-9">
                      {(user.displayName || 'U').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#101522] sm:text-sm">
                      {user.displayName || user.email}
                    </p>
                    <p className="font-mono-code truncate text-[10px] uppercase tracking-[0.08em] text-[#0b8ea6]">
                      {isOwner ? 'Owner Inbox' : 'Verified Session'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSecurityModal(true)}
                    title="E2E Keys & Backup Passphrase"
                    aria-label="E2E Keys & Backup Passphrase"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/75 bg-white/45 text-[#0b8ea6] transition hover:bg-white/80 md:hidden"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Sign out"
                    aria-label="Sign out"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/75 bg-white/45 text-[#5f6878] transition hover:bg-white/80 hover:text-[#101522]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-[175px] flex-1 overflow-y-auto p-2.5 sm:p-3 md:max-h-none">
                {isOwner ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1.5 py-0.5">
                      <p className="font-mono-code text-[10px] uppercase tracking-[0.12em] text-[#5f6878]">
                        Threads ({threads.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => void ensureThreadAndKey()}
                        className="rounded-full border border-[#0b8ea6]/30 bg-[#0b8ea6]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0b8ea6] transition hover:bg-[#0b8ea6]/20"
                      >
                        + Self Test
                      </button>
                    </div>
                    {threads.length === 0 ? (
                      <div className="rounded-xl border border-white/60 bg-white/35 p-3 text-xs leading-relaxed text-[#5f6878]">
                        No visitor threads yet — type a message or tap the mic below to test E2E chat yourself.
                      </div>
                    ) : (
                      threads.map((t) => {
                        const isSelected = t.id === activeThreadId;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setOwnerSelectedThreadId(t.id)}
                            className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition ${
                              isSelected
                                ? 'border-white bg-white/70 shadow-sm'
                                : 'border-transparent bg-white/25 hover:bg-white/45'
                            }`}
                          >
                            {t.visitorPhoto ? (
                              <img
                                src={t.visitorPhoto}
                                alt={t.visitorName}
                                className="h-9 w-9 shrink-0 rounded-full border border-white/80 object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6f52d9]/15 text-sm font-bold text-[#6f52d9]">
                                {t.visitorName.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-semibold text-[#101522]">
                                  {t.visitorName}
                                </span>
                                {t.unreadByOwner > 0 && (
                                  <span className="rounded-full bg-[#0b8ea6] px-2 py-0.5 text-[10px] font-bold text-white">
                                    {t.unreadByOwner}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#5f6878]">
                                <span className="capitalize">
                                  {t.channel} · {t.lastMessageType === 'none' ? 'Ready' : t.lastMessageType}
                                </span>
                                <span>{formatClockTime(t.updatedAt)}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="font-mono-code px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#5f6878]">
                      Choose Mode
                    </p>
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
                      {(['professional', 'personal'] as ChannelType[]).map((chan) => {
                        const thread = threads.find((t) => t.id === `${user.uid}_${chan}`);
                        const isSelected = activeChannel === chan;
                        const unread = thread?.unreadByVisitor ?? 0;
                        return (
                          <button
                            key={chan}
                            type="button"
                            onClick={() => setActiveChannel(chan)}
                            className={`flex w-full items-start gap-2.5 rounded-2xl border p-2.5 text-left transition sm:p-3.5 ${
                              isSelected
                                ? 'border-white bg-white/75 shadow-sm'
                                : 'border-white/40 bg-white/25 hover:bg-white/45'
                            }`}
                          >
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
                                chan === 'professional'
                                  ? 'bg-[#0b8ea6]/15 text-[#0b8ea6]'
                                  : 'bg-[#6f52d9]/15 text-[#6f52d9]'
                              }`}
                            >
                              {chan === 'professional' ? (
                                <Briefcase className="h-4 w-4" />
                              ) : (
                                <Heart className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="truncate text-xs font-semibold capitalize text-[#101522] sm:text-sm">
                                  {chan}
                                </span>
                                {unread > 0 && (
                                  <span className="rounded-full bg-[#0b8ea6] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    {unread}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 hidden text-xs leading-snug text-[#5f6878] md:block">
                                {chan === 'professional'
                                  ? 'Projects, AI work & hiring'
                                  : 'Direct personal conversation'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden border-t border-white/55 p-3 md:block">
                <button
                  type="button"
                  onClick={() => setShowSecurityModal(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/75 bg-white/45 px-3 py-2 text-xs font-medium text-[#101522] transition hover:bg-white/75"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0b8ea6]" />
                  <span>E2E Keys & Backup Passphrase</span>
                </button>
              </div>
            </aside>

            {/* Right Conversation Area */}
            <div className="flex h-[430px] flex-col bg-white/20 sm:h-[480px] md:h-full md:min-h-0">
              {/* Chat Header */}
              <header className="flex items-center justify-between gap-3 border-b border-white/55 bg-white/35 px-4 py-2.5 backdrop-blur-md sm:px-5 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <img
                    src={
                      isOwner && activeThread?.visitorPhoto
                        ? activeThread.visitorPhoto
                        : PROFILE.portraitUrl
                    }
                    alt={peerTitle}
                    className="h-9 w-9 shrink-0 rounded-full border border-white/85 object-cover object-top sm:h-10 sm:w-10"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display truncate text-sm font-bold text-[#101522] sm:text-base">
                        {peerTitle}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${
                          (activeThread?.channel ?? activeChannel) === 'professional'
                            ? 'bg-[#0b8ea6]/15 text-[#0b8ea6]'
                            : 'bg-[#6f52d9]/15 text-[#6f52d9]'
                        }`}
                      >
                        {activeThread?.channel ?? activeChannel}
                      </span>
                    </div>
                    <p
                      className={`truncate text-[11px] sm:text-xs ${
                        peerIsTyping
                          ? 'font-semibold text-[#0b8ea6]'
                          : 'text-[#5f6878]'
                      }`}
                    >
                      {peerSubtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSecurityModal(true)}
                  title="Verify End-to-End Encryption"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/75 bg-white/55 px-2.5 py-1.5 text-[11px] font-semibold text-[#101522] transition hover:bg-white/85 sm:px-3"
                >
                  <Lock className="h-3 w-3 text-[#0b8ea6]" />
                  <span className="hidden sm:inline">Verified E2E</span>
                </button>
              </header>

              {/* Alerts / Key Recovery Banners */}
              {(errorNotice || statusNotice) && (
                <div
                  className={`flex items-center justify-between gap-2 border-b px-5 py-2 text-xs ${
                    errorNotice
                      ? 'border-rose-200 bg-rose-50/85 text-rose-800'
                      : 'border-emerald-200 bg-emerald-50/85 text-emerald-800'
                  }`}
                >
                  <span>{errorNotice || statusNotice}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorNotice(null);
                      setStatusNotice(null);
                    }}
                    aria-label="Dismiss notice"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {needsPassphraseUnlock && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50/85 px-5 py-3 text-xs text-amber-900">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>
                      Enter this conversation’s shared E2E passphrase to decrypt messages on this device.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      value={unlockPassphraseInput}
                      onChange={(e) => setUnlockPassphraseInput(e.target.value)}
                      placeholder="Shared passphrase"
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs text-[#101522] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleUnlockWithPassphrase}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0b8ea6] px-3 py-1 font-semibold text-white hover:bg-[#09778b]"
                    >
                      <Unlock className="h-3 w-3" />
                      Unlock
                    </button>
                  </div>
                </div>
              )}

              {visitorDeviceMismatch && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/55 px-5 py-3 text-xs text-[#101522]">
                  <span>
                    Previous messages were encrypted on another browser or before clearing storage.
                  </span>
                  <button
                    type="button"
                    onClick={handleRotateDeviceKey}
                    className="rounded-lg bg-[#0b8ea6] px-3 py-1.5 font-semibold text-white hover:bg-[#09778b]"
                  >
                    Activate Key for This Device
                  </button>
                </div>
              )}

              {missingOwnerKey && (
                <div className="border-b border-white/60 bg-white/55 px-5 py-3 text-xs text-[#5f6878]">
                  Waiting for visitor’s device to sync your public encryption key or set a shared E2E passphrase.
                </div>
              )}

              {/* Scrollable Messages Viewport */}
              <div
                ref={messagesScrollRef}
                className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6"
              >
                <div className="mx-auto mb-3 max-w-md rounded-xl border border-white/75 bg-white/55 px-4 py-2 text-center text-[11px] leading-relaxed text-[#5f6878] shadow-xs backdrop-blur-sm">
                  <Lock className="mr-1 inline h-3 w-3 text-[#0b8ea6]" />
                  Messages, photos, and voice notes are encrypted end-to-end on your device before reaching Cloud Firestore.
                </div>

                {decryptedMessages.length === 0 ? (
                  <div className="flex h-44 flex-col items-center justify-center text-center sm:h-52">
                    <p className="font-display text-base font-semibold text-[#101522]">
                      {isOwner && !activeThread
                        ? 'Your E2E Messenger is Ready'
                        : `Start your ${activeThread?.channel ?? activeChannel} conversation`}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-[#5f6878]">
                      Send an encrypted text, attach a compressed photo, or tap the purple mic to record a voice note — just like WhatsApp.
                    </p>
                  </div>
                ) : (
                  decryptedMessages.map((msg) => {
                    const isMine = msg.senderUid === user.uid;
                    const reactionValues = Object.values(msg.reactions ?? {});
                    const canDelete = !msg.deleted && (isMine || isOwner);

                    return (
                      <div
                        key={msg.id}
                        className={`group flex flex-col ${
                          isMine ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`relative max-w-[82%] rounded-2xl border px-3.5 py-2.5 shadow-sm sm:max-w-[70%] ${
                            isMine
                              ? 'rounded-br-sm border-[#0b8ea6]/30 bg-gradient-to-br from-white/85 to-[#dff6fa]/90 text-[#101522]'
                              : 'rounded-bl-sm border-white/80 bg-white/80 text-[#101522]'
                          }`}
                        >
                          {/* Reply-to quote */}
                          {msg.replyToLabel && !msg.deleted && (
                            <div className="mb-2 rounded-lg border-l-2 border-[#0b8ea6] bg-slate-900/5 px-2.5 py-1.5 text-[11px] text-[#5f6878]">
                              {msg.replyToLabel}
                            </div>
                          )}

                          {/* Body */}
                          {msg.deleted ? (
                            <p className="text-xs italic text-[#5f6878]">
                              This message was deleted
                            </p>
                          ) : msg.decryptionError ? (
                            <p className="text-xs italic text-[#5f6878]">
                              Encrypted with another session key
                            </p>
                          ) : msg.msgType === 'image' && msg.decryptedMediaUrl ? (
                            <div className="space-y-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImageUrl(msg.decryptedMediaUrl || null)
                                }
                                className="block overflow-hidden rounded-xl border border-white/75"
                              >
                                <img
                                  src={msg.decryptedMediaUrl}
                                  alt="Encrypted attachment"
                                  className="max-h-64 w-auto rounded-xl object-cover"
                                />
                              </button>
                              {msg.decryptedText && (
                                <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed">
                                  {msg.decryptedText}
                                </p>
                              )}
                            </div>
                          ) : msg.msgType === 'audio' && msg.decryptedMediaUrl ? (
                            <VoiceNotePlayer
                              src={msg.decryptedMediaUrl}
                              durationSec={msg.durationSec}
                              isMine={isMine}
                            />
                          ) : (
                            <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed">
                              {msg.decryptedText}
                            </p>
                          )}

                          {/* Meta Footer: time + WhatsApp checkmarks */}
                          <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-[#5f6878]">
                            <span>{formatClockTime(msg.createdAt)}</span>
                            {isMine && !msg.deleted && (
                              msg.readByRecipient ? (
                                <CheckCheck
                                  className="h-3.5 w-3.5 text-[#0b8ea6]"
                                  aria-label="Read"
                                />
                              ) : (
                                <Check className="h-3.5 w-3.5" aria-label="Sent" />
                              )
                            )}
                          </div>

                          {/* Reactions pill */}
                          {reactionValues.length > 0 && (
                            <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-white bg-white/90 px-2 py-0.5 text-xs shadow-xs">
                              {reactionValues.map((emoji, idx) => (
                                <span key={`${msg.id}-r-${idx}`}>{emoji}</span>
                              ))}
                            </div>
                          )}

                          {/* Hover / Tap Actions */}
                          {!msg.deleted && !msg.decryptionError && (
                            <div
                              className={`mt-1.5 flex items-center gap-1 opacity-85 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 ${
                                isMine ? 'justify-end' : 'justify-start'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyTo({
                                    id: msg.id,
                                    label:
                                      msg.msgType === 'text'
                                        ? (msg.decryptedText || 'Message').slice(0, 75)
                                        : msg.msgType === 'image'
                                          ? 'Encrypted Photo'
                                          : 'Encrypted Voice Note',
                                  })
                                }
                                title="Reply"
                                aria-label="Reply to message"
                                className="rounded-md bg-white/70 p-1 text-[#5f6878] hover:text-[#101522]"
                              >
                                <Reply className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setReactionTargetId((prev) =>
                                    prev === msg.id ? null : msg.id
                                  )
                                }
                                title="React"
                                aria-label="Add reaction"
                                className="rounded-md bg-white/70 p-1 text-[#5f6878] hover:text-[#101522]"
                              >
                                <Smile className="h-3 w-3" />
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleSoftDelete(msg)}
                                  title="Delete message"
                                  aria-label="Delete message"
                                  className="rounded-md bg-white/70 p-1 text-[#5f6878] hover:text-rose-600"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Quick Reaction Popover */}
                          {reactionTargetId === msg.id && (
                            <div className="mt-1.5 flex items-center gap-1 rounded-full border border-white bg-white px-2 py-1 shadow-md">
                              {QUICK_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => void handleToggleReaction(msg, emoji)}
                                  className="rounded-full p-1 text-sm transition hover:scale-125"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Staged Photo or Reply Banner */}
              {(replyTo || pendingPhoto) && (
                <div className="flex items-center justify-between gap-3 border-t border-white/55 bg-white/45 px-5 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {pendingPhoto && (
                      <img
                        src={pendingPhoto.dataUrl}
                        alt="Staged photo"
                        className="h-11 w-11 rounded-lg border border-white object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-mono-code text-[10px] uppercase tracking-[0.1em] text-[#0b8ea6]">
                        {pendingPhoto ? 'Photo Ready (Encrypted)' : 'Replying to'}
                      </p>
                      <p className="truncate text-xs text-[#101522]">
                        {pendingPhoto ? 'Add an optional caption or hit send' : replyTo?.label}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(null);
                      setPendingPhoto(null);
                    }}
                    aria-label="Clear attachment or reply"
                    className="rounded-full p-1 text-[#5f6878] hover:bg-white/70 hover:text-[#101522]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Emoji Picker Bar */}
              {showEmojiPicker && (
                <div className="flex flex-wrap gap-1.5 border-t border-white/55 bg-white/50 px-5 py-2">
                  {COMPOSER_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setComposerText((prev) => `${prev}${em}`)}
                      className="rounded-lg px-2 py-1 text-base transition hover:bg-white/80"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              {/* Composer Bar */}
              <footer className="border-t border-white/60 bg-white/40 px-2.5 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
                {recording ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-3 py-2 sm:px-4 sm:py-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 sm:text-sm">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
                      <span>Recording…</span>
                      <span className="font-mono-code text-xs">
                        {formatDuration(recordSeconds)} / {formatDuration(MAX_VOICE_SECONDS)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => stopRecordingInternal(false)}
                        className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => stopRecordingInternal(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b8ea6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#09778b]"
                      >
                        <Square className="h-3 w-3 fill-current" />
                        Send Note
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={composerLocked}
                      onClick={() => setShowEmojiPicker((prev) => !prev)}
                      aria-label="Emoji picker"
                      title="Insert emoji"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-white/55 text-[#5f6878] transition hover:bg-white/85 hover:text-[#101522] disabled:opacity-50 sm:h-10 sm:w-10"
                    >
                      <Smile className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={composerLocked}
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Attach photo"
                      title="Send encrypted photo"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-white/55 text-[#5f6878] transition hover:bg-white/85 hover:text-[#101522] disabled:opacity-50 sm:h-10 sm:w-10"
                    >
                      <ImageIcon className="h-4 w-4" />
                    </button>

                    <textarea
                      rows={1}
                      value={composerText}
                      onChange={(e) => handleComposerChange(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={composerLocked}
                      placeholder={
                        activeThread
                          ? 'Type a message…'
                          : 'Type a test message…'
                      }
                      className="max-h-24 min-h-[38px] flex-1 resize-none rounded-2xl border border-white/80 bg-white/75 px-3.5 py-2 text-sm leading-5 text-[#101522] placeholder-[#5f6878] outline-none focus:border-[#0b8ea6] disabled:opacity-50 sm:min-h-[40px] sm:px-4"
                    />

                    {composerText.trim() || pendingPhoto ? (
                      <button
                        type="button"
                        disabled={composerLocked}
                        onClick={() => void handleSendText()}
                        aria-label="Send encrypted message"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b8ea6] text-white shadow-sm transition hover:bg-[#09778b] disabled:opacity-50 sm:h-10 sm:w-10"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={composerLocked}
                        onClick={() => void handleStartRecording()}
                        aria-label="Record encrypted voice note"
                        title="Record encrypted voice message"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6f52d9] text-white shadow-sm transition hover:bg-[#5c40c4] disabled:opacity-50 sm:h-10 sm:w-10"
                      >
                        <Mic className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </footer>
            </div>
          </div>
        )}
      </div>

      {/* E2E Security & Backup Passphrase Modal */}
      {showSecurityModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="End-to-End Encryption Details"
          className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-900/45 p-5 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSecurityModal(false);
          }}
        >
          <div className="glass-panel w-full max-w-lg bg-white/88 p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-[#0b8ea6]">
                  Cryptographic Verification
                </p>
                <h3 className="font-display mt-1 text-2xl font-bold text-[#101522]">
                  End-to-End Encryption
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                aria-label="Close security details"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white/75 text-[#101522]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#5f6878]">
              Every message, photo, and voice note is encrypted inside your browser with{' '}
              <strong className="text-[#101522]">AES-256-GCM</strong> and exchanged via{' '}
              <strong className="text-[#101522]">ECDH P-256</strong> key agreement. Only you and Ashutosh hold the keys to decrypt payloads.
            </p>

            {safetyCode && (
              <div className="mt-4 rounded-2xl border border-white bg-white/70 p-4">
                <p className="font-mono-code text-[10px] uppercase tracking-[0.12em] text-[#5f6878]">
                  Session Safety Fingerprint
                </p>
                <p className="font-mono-code mt-2 break-words text-sm font-semibold tracking-wider text-[#101522]">
                  {safetyCode}
                </p>
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-white bg-white/70 p-4">
              <p className="text-xs font-semibold text-[#101522]">
                Optional Shared Backup Passphrase (PBKDF2-SHA256)
              </p>
              <p className="mt-1 text-xs text-[#5f6878]">
                Set a custom passphrase if you want to unlock this thread on another browser or before the other party initializes device keys.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="password"
                  value={passphraseInput}
                  onChange={(e) => setPassphraseInput(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#101522] outline-none focus:border-[#0b8ea6]"
                />
                <button
                  type="button"
                  onClick={() => void handleSetSharedPassphrase()}
                  className="rounded-xl bg-[#0b8ea6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09778b]"
                >
                  Save Lock
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Encrypted photo preview"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 p-5 backdrop-blur-md"
          onClick={() => setLightboxImageUrl(null)}
        >
          <div className="relative max-h-[90vh] max-w-4xl">
            <button
              type="button"
              onClick={() => setLightboxImageUrl(null)}
              aria-label="Close photo"
              className="absolute -top-3 -right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#101522] shadow-lg"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImageUrl}
              alt="Decrypted full size"
              className="max-h-[85vh] w-auto rounded-2xl border border-white/40 object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </section>
  );
}
