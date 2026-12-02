'use client';

import React, { useState } from 'react';
import { CheckCircle2, Plus, StickyNote, Trash2 } from 'lucide-react';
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
    <section className="glass-card rounded-3xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-amber-300" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-100">
            Quick Brain Dump
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Park distracting thoughts safely
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Got a random thought? Drop it here & return to focus..."
          className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-indigo-400"
        />
        <button
          type="submit"
          className="tactile-btn flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500/85 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" />
          Park
        </button>
      </form>

      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm"
            >
              <button
                onClick={() => toggleBrainDumpDone(item.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    item.done ? 'text-teal-400' : 'text-slate-500'
                  }`}
                />
                <span
                  className={`truncate ${
                    item.done ? 'text-slate-400 line-through' : 'text-slate-100'
                  }`}
                >
                  {item.text}
                </span>
              </button>
              <button
                onClick={() => removeBrainDump(item.id)}
                className="rounded-lg p-1 text-slate-500 hover:bg-white/10 hover:text-rose-300"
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
