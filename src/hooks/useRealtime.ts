/**
 * CINEX Universe — Real-time Collaboration
 * Supabase Realtime subscriptions for live script/storyboard/schedule sync
 */
import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';

type RealtimeEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*';

interface UseRealtimeOptions {
  table: string;
  filter?: string; // e.g. "project_id=eq.uuid"
  event?: RealtimeEvent;
  onInsert?: (record: Record<string, unknown>) => void;
  onUpdate?: (record: Record<string, unknown>) => void;
  onDelete?: (record: Record<string, unknown>) => void;
  enabled?: boolean;
}

export function useRealtime({ table, filter, event = '*', onInsert, onUpdate, onDelete, enabled = true }: UseRealtimeOptions) {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const channelName = `cinex:${table}:${filter ?? 'all'}:${Date.now()}`;
    const channel = supabase.channel(channelName);

    channel.on(
      'postgres_changes' as Parameters<typeof channel.on>[0],
      {
        event,
        schema: 'public',
        table,
        filter,
      },
      (payload: { eventType: string; new: Record<string, unknown>; old: Record<string, unknown> }) => {
        if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new);
        if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new);
        if (payload.eventType === 'DELETE' && onDelete) onDelete(payload.old);
      }
    );

    channel.subscribe();
    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, filter, event, enabled]);
}

// Presence — show who's viewing the same page
export function usePresence(roomId: string, userId: string, userName: string) {
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const getChannel = useCallback(() => {
    if (channelRef.current) return channelRef.current;
    const channel = supabase.channel(`presence:${roomId}`, {
      config: { presence: { key: userId } },
    });
    channelRef.current = channel;
    return channel;
  }, [roomId, userId]);

  useEffect(() => {
    const channel = getChannel();

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ user_id: userId, user_name: userName, online_at: new Date().toISOString() });
      }
    });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [roomId, userId, userName, getChannel]);

  return channelRef.current;
}
