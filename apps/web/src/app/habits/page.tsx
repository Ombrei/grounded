'use client';

import React, { useState } from 'react';
import { Archive, Edit3, Plus, Trash2 } from 'lucide-react';
import { Habit } from '@grounded/shared';
import { HabitFormModal } from '@/components/HabitFormModal';
import { useGrounded } from '@/lib/store';

export default function HabitsManagerPage() {
  const { state, upsertHabit, deleteHabit } = useGrounded();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Habit Blueprint</h1>
          <p className="text-xs text-slate-400">
            Every habit has a tiny Minimum version and a 2-minute first step so you never freeze.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          className="tactile-btn flex items-center gap-2 rounded-2xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400"
        >
          <Plus className="h-4 w-4" />
          New Habit
        </button>
      </div>

      <div className="space-y-3">
        {state.habits.map((habit) => (
          <div
            key={habit.id}
            className={`glass-card flex flex-col justify-between gap-3 rounded-3xl p-4 sm:flex-row sm:items-center ${
              habit.archived ? 'opacity-50' : ''
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-wider">
                <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-indigo-300">
                  {habit.timeBucket}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-slate-300">
                  {habit.scheduleType.replace('_', ' ')}
                </span>
                {habit.kind === 'avoid' && (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-300">
                    Avoid & Replace
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-base font-semibold text-white">{habit.title}</h2>
              <p className="mt-1 text-xs text-slate-300">
                <span className="text-teal-300">Min:</span> {habit.minimumLabel} •{' '}
                <span className="text-indigo-300">Std:</span> {habit.standardLabel}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setEditingHabit(habit);
                  setModalOpen(true);
                }}
                className="tactile-btn rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:bg-white/10"
                title="Edit"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                onClick={() =>
                  upsertHabit({
                    ...habit,
                    archived: !habit.archived,
                  })
                }
                className="tactile-btn rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:bg-white/10"
                title={habit.archived ? 'Restore' : 'Archive'}
              >
                <Archive className="h-4 w-4" />
              </button>
              <button
                onClick={() => deleteHabit(habit.id)}
                className="tactile-btn rounded-xl border border-white/15 bg-white/5 p-2 text-rose-300 hover:bg-rose-500/20"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <HabitFormModal
        open={modalOpen}
        initialHabit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={upsertHabit}
      />
    </div>
  );
}
