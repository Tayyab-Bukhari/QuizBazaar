import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { withAccountWrite } from '@/services/accountDeletionGuard';

export type NotificationKind = 'reward' | 'decay' | 'rank' | 'leaderboard' | 'general';
export interface GameNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: number;
  read: boolean;
}
interface NotificationValue {
  notifications: GameNotification[];
  unreadCount: number;
  addNotification: (entry: Omit<GameNotification, 'id' | 'createdAt' | 'read'>, id?: string) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
}
const Context = createContext<NotificationValue | null>(null);
const keyFor = (uid: string) => `quizbazaar:notifications:v1:${uid}`;

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const uid = status === 'verified' && user ? user.uid : null;
  const [stored, setStored] = useState<{ uid: string | null; items: GameNotification[] }>({ uid: null, items: [] });
  const loadedUid = stored.uid;
  const notifications = useMemo(() => stored.uid === uid ? stored.items : [], [stored, uid]);
  useEffect(() => {
    let alive = true;
    if (!uid) return () => { alive = false; };
    AsyncStorage.getItem(keyFor(uid)).then((raw) => {
      if (!alive) return;
      try { setStored({ uid, items: raw ? JSON.parse(raw) as GameNotification[] : [] }); }
      catch { setStored({ uid, items: [] }); }
    }).catch(() => { if (alive) setStored({ uid, items: [] }); });
    return () => { alive = false; };
  }, [uid]);
  useEffect(() => {
    if (uid && loadedUid === uid) {
      void withAccountWrite(uid, () => AsyncStorage.setItem(keyFor(uid), JSON.stringify(stored.items))).catch(() => undefined);
    }
  }, [uid, loadedUid, stored.items]);
  const addNotification = useCallback((entry: Omit<GameNotification, 'id' | 'createdAt' | 'read'>, id?: string) => {
    if (!uid || loadedUid !== uid) return;
    const now = Date.now();
    const next: GameNotification = { ...entry, id: id ?? `${now}-${Math.random().toString(36).slice(2, 8)}`, createdAt: now, read: false };
    setStored((current) => {
      const items = current.uid === uid ? current.items : [];
      return items.some((item) => item.id === next.id) ? current : { uid, items: [next, ...items].slice(0, 100) };
    });
  }, [uid, loadedUid]);
  const markAllRead = useCallback(() => setStored((current) => ({ ...current, items: current.items.map((item) => ({ ...item, read: true })) })), []);
  const clearNotifications = useCallback(() => setStored((current) => ({ ...current, items: [] })), []);
  const value = useMemo(() => ({ notifications, unreadCount: notifications.filter((n) => !n.read).length, addNotification, markAllRead, clearNotifications }), [notifications, addNotification, markAllRead, clearNotifications]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useNotifications(): NotificationValue {
  const value = useContext(Context);
  if (!value) throw new Error('useNotifications must be used inside <NotificationProvider>');
  return value;
}
