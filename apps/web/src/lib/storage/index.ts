import { LocalStorageAdapter } from './localAdapter';
import { isSupabaseConfigured, SupabaseStorageAdapter } from './supabaseAdapter';
import { StorageAdapter } from './types';

export type { AuthResult, StorageAdapter, StorageMode } from './types';

let cachedAdapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;
  cachedAdapter = isSupabaseConfigured()
    ? new SupabaseStorageAdapter()
    : new LocalStorageAdapter();
  return cachedAdapter;
}
