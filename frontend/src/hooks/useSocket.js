import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { mergeMessages } from '../lib/chatMessages';
import { ask, getSocket } from '../services/socketService';
import authService from '../services/authService';

const TYPING_TIMEOUT_MS = 6000;
const defaultAvatar = (gender) => (gender === 'female' ? '/user2.png' : '/user.jpg');

/**
 * Live chat for one group at a time.
 * `status` is the state of the message history: idle, loading, ready or error.
 */
export default function useSocket(groupName) {
  const [me, setMe] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('idle');
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [reload, setReload] = useState(0);

  const groupRef = useRef(groupName);
  const meRef = useRef(null);
  const typingTimers = useRef(new Map());

  useEffect(() => {
    let active = true;
    authService
      .getProfile()
      .then((user) => {
        if (!active) return;
        meRef.current = {
          userId: user._id,
          sender: user.fullName || 'Anonymous',
          avatar: user.profilePhoto || defaultAvatar(user.gender),
        };
        setMe(meRef.current);
      })
      .catch((err) => active && setConnectionError(err.message));
    return () => { active = false; };
  }, []);

  const load = useCallback(async (group, before) => {
    const data = await api.get('/api/messages', { groupName: group, before });
    return {
      hasMore: data.hasMore,
      list: data.messages.map((m) => ({ ...m, avatar: data.avatars[m.senderId] || '/user.jpg' })),
    };
  }, []);

  const removeTyping = useCallback((userId) => {
    clearTimeout(typingTimers.current.get(userId));
    typingTimers.current.delete(userId);
    setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
  }, []);

  // Connection state and live events
  useEffect(() => {
    const socket = getSocket();
    const timers = typingTimers.current;
    const inGroup = (data) => data.groupName === groupRef.current;

    const events = {
      connect: () => { setIsConnected(true); setConnectionError(null); },
      disconnect: () => { setIsConnected(false); setTypingUsers([]); },
      connect_error: (err) => { setIsConnected(false); setConnectionError(err.message); },
      receive_message: (data) => {
        if (!inGroup(data)) return;
        setMessages((prev) => mergeMessages(prev, [{ ...data, pending: false }]));
        removeTyping(data.senderId);
      },
      message_deleted: (data) => inGroup(data) && setMessages((prev) => prev.filter((m) => m.id !== data.id)),
      user_typing: (data) => {
        if (!inGroup(data)) return;
        setTypingUsers((prev) => (prev.some((u) => u.userId === data.userId) ? prev : [...prev, data]));
        clearTimeout(timers.get(data.userId));
        timers.set(data.userId, setTimeout(() => removeTyping(data.userId), TYPING_TIMEOUT_MS));
      },
      user_stopped_typing: (data) => inGroup(data) && removeTyping(data.userId),
    };
    Object.entries(events).forEach(([name, fn]) => socket.on(name, fn));
    setIsConnected(socket.connected);
    if (!socket.connected) socket.connect();

    return () => {
      Object.entries(events).forEach(([name, fn]) => socket.off(name, fn));
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, [removeTyping]);

  // Start clean when the group changes
  useEffect(() => {
    groupRef.current = groupName;
    setMessages([]);
    setTypingUsers([]);
    setHasMore(false);
    setStatus(groupName ? 'loading' : 'idle');
  }, [groupName]);

  // Join, then load history. Runs again after a reconnect to pick up anything missed.
  useEffect(() => {
    if (!groupName || !isConnected) return undefined;
    let active = true;
    (async () => {
      const joined = await ask('joinGroup', { groupName });
      if (!joined.ok) throw new Error(joined.error);
      const page = await load(groupName);
      if (!active) return;
      setMessages((prev) => mergeMessages(prev, page.list));
      setHasMore(page.hasMore);
      setStatus('ready');
    })().catch((err) => {
      if (!active) return;
      setConnectionError(err.message);
      setStatus('error');
    });
    return () => {
      active = false;
      const socket = getSocket();
      if (socket.connected) socket.emit('leaveGroup', { groupName });
    };
  }, [groupName, isConnected, load, reload]);

  const retry = useCallback(() => { setStatus('loading'); setReload((n) => n + 1); }, []);

  const oldestId = messages.find((m) => !m.pending)?.id;
  const loadOlder = useCallback(async () => {
    if (loadingOlder || !oldestId) return;
    setLoadingOlder(true);
    try {
      const page = await load(groupName, oldestId);
      if (groupRef.current !== groupName) return;
      setMessages((prev) => mergeMessages(prev, page.list));
      setHasMore(page.hasMore);
    } finally {
      setLoadingOlder(false);
    }
  }, [groupName, load, loadingOlder, oldestId]);

  /** Shows the message at once, then confirms it. Resolves to { ok, error }. */
  const sendMessage = useCallback(async (group, text) => {
    const message = text.trim();
    if (!message || !meRef.current) return { ok: false, error: 'Your profile is still loading.' };
    const tempId = `temp_${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`;
    const pending = {
      id: tempId, groupName: group, message, pending: true,
      senderId: meRef.current.userId, sender: meRef.current.sender, avatar: meRef.current.avatar,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, pending]);
    const reply = await ask('sendMessage', { groupName: group, message, clientTempId: tempId });
    if (groupRef.current === group) {
      setMessages((prev) => (reply.ok ? mergeMessages(prev, [{ ...reply.message, pending: false }]) : prev.filter((m) => m.id !== tempId)));
    }
    return reply;
  }, []);

  const startTyping = useCallback((group) => { getSocket().volatile.emit('startTyping', { groupName: group }); }, []);
  const stopTyping = useCallback((group) => { getSocket().volatile.emit('stopTyping', { groupName: group }); }, []);

  return {
    me, isConnected, connectionError, messages, status, hasMore, loadingOlder,
    typingUsers, loadOlder, retry, sendMessage, startTyping, stopTyping,
  };
}
