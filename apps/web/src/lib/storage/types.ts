import { GroundedState } from '@grounded/shared';

export type StorageMode = 'local' | 'supabase';

export interface AuthResult {
  error?: string;
  needsConfirmation?: boolean;
}

export interface StorageAdapter {
  mode: StorageMode;
  load(): Promise<GroundedState>;
  save(state: GroundedState): Promise<void>;
  subscribe(onChange: (state: GroundedState) => void): () => void;
  getSessionEmail?(): Promise<string | null>;
  signIn?(email: string, password: string): Promise<AuthResult>;
  signUp?(email: string, password: string): Promise<AuthResult>;
  signOut?(): Promise<void>;
  onAuthChange?(cb: (email: string | null) => void): () => void;
  pushToCloud?(state: GroundedState): Promise<{
    error?: string;
    counts?: { habits: number; logs: number; brainDump: number };
  }>;
}
