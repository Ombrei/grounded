'use client';

import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useGrounded } from '@/lib/store';

export function BrainDumpPanel({ compact = false }: { compact?: boolean }) {
  const { state, addBrainDump, toggleBrainDumpDone, removeBrainDump } = useGrounded();
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addBrainDump(draft);
    setDraft('');
  };

  const items = compact ? state.brainDump.slice(0, 4) : state.brainDump;

  return (
    <section className="surface-card rounded-2xl p-5">
      <div
        className="flex items-baseline justify-between border-b pb-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <h2
          className="font-display text-lg font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          Brain Dump
        </h2>
        <span className="text-xs" style={{ color: 'var(--text-soft)' }}>
          Park distractions here
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-3.5 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Capture a fleeting thought..."
          className="w-full rounded-xl border px-3 py-2 text-sm outline-none transition-colors"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-inset)',
            color: 'var(--text-main)',
          }}
        />
        <button
          type="submit"
          className="tactile-btn flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--sand-soft)',
            color: 'var(--sand)',
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Park
        </button>
      </form>

      {items.length > 0 && (
        <ul className="mt-3 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 py-2.5 text-sm"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                onClick={() => toggleBrainDumpDone(item.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                  style={{
                    borderColor: item.done ? 'var(--sage)' : 'var(--border-strong)',
                    backgroundColor: item.done ? 'var(--sage)' : 'transparent',
                    color: 'var(--sage-ink)',
                  }}
                >
                  {item.done && <Check className="h-3 w-3" />}
                </span>
                <span
                  className={`truncate ${item.done ? 'line-through' : ''}`}
                  style={{ color: item.done ? 'var(--text-soft)' : 'var(--text-main)' }}
                >
                  {item.text}
                </span>
              </button>
              <button
                onClick={() => removeBrainDump(item.id)}
                className="rounded-md p-1 opacity-60 hover:opacity-100"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Remove note"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
