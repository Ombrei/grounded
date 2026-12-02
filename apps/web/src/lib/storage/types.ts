import { GroundedState } from '@grounded/shared';

export type StorageMode = 'local' | 'supabase';

export interface StorageAdapter {
  mode: StorageMode;
  load(): Promise<GroundedState>;
  save(state: GroundedState): Promise<void>;
  subscribe(onChange: (state: GroundedState) => void): () => void;
}
