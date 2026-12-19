import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Supabase reuses channels with identical topics until the previous leave
// has completed. Queue replacements, including React StrictMode remounts.
const leaving = new Map<string, Promise<unknown>>();

function release(topic: string, channel: RealtimeChannel) {
  const pending = supabase.removeChannel(channel).catch(() => undefined);
  leaving.set(topic, pending);
  void pending.finally(() => {
    if (leaving.get(topic) === pending) leaving.delete(topic);
  });
}

export function subscribePrivateChannel(
  topic: string,
  bind: (channel: RealtimeChannel, isActive: () => boolean) => void,
  onError: () => void,
) {
  let disposed = false;
  let channel: RealtimeChannel | undefined;
  void Promise.resolve().then(async () => {
    await leaving.get(topic);
    if (disposed) return;
    try {
      channel = supabase.channel(topic, { config: { private: true, broadcast: { self: false } } });
      bind(channel, () => !disposed);
    } catch {
      if (channel) {
        release(topic, channel);
        channel = undefined;
      }
      if (!disposed) onError();
    }
  });
  return () => {
    disposed = true;
    if (channel) {
      release(topic, channel);
      channel = undefined;
    }
  };
}
