import {
  createDefaultFocusTimer,
  createDefaultProgress,
  createInitialGroundedState,
  GroundedState,
} from '@grounded/shared';
import { StorageAdapter } from './types';

const STORAGE_KEY = 'grounded_state_v1';
const CHANNEL_NAME = 'grounded-sync';

export function readLocalGroundedState(): GroundedState {
  if (typeof window === 'undefined') {
    return createInitialGroundedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialGroundedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as GroundedState;
    if (!parsed || !Array.isArray(parsed.habits) || !parsed.progress) {
      return createInitialGroundedState();
    }
    parsed.progress = {
      ...createDefaultProgress(),
      ...parsed.progress,
    };
    parsed.focusTimer = {
      ...createDefaultFocusTimer(),
      ...(parsed.focusTimer || {}),
    };
    if (!Array.isArray(parsed.focusSessions)) {
      parsed.focusSessions = [];
    }
    return parsed;
  } catch {
    return createInitialGroundedState();
  }
}

export class LocalStorageAdapter implements StorageAdapter {
  mode = 'local' as const;
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
    }
  }

  async load(): Promise<GroundedState> {
    return readLocalGroundedState();
  }

  async save(state: GroundedState): Promise<void> {
    if (typeof window === 'undefined') return;
    const stamped: GroundedState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    this.channel?.postMessage({ type: 'state-updated', state: stamped });
  }

  subscribe(onChange: (state: GroundedState) => void): () => void {
    if (typeof window === 'undefined') return () => {};

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          onChange(JSON.parse(ev.newValue) as GroundedState);
        } catch {
          // ignore malformed storage event
        }
      }
    };

    const onBroadcast = (ev: MessageEvent) => {
      if (ev.data?.type === 'state-updated' && ev.data?.state) {
        onChange(ev.data.state as GroundedState);
      }
    };

    window.addEventListener('storage', onStorage);
    this.channel?.addEventListener('message', onBroadcast);

    return () => {
      window.removeEventListener('storage', onStorage);
      this.channel?.removeEventListener('message', onBroadcast);
    };
  }
}
