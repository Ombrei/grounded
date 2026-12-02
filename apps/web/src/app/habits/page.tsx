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
    <div className="space-y-6">
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <div
            className="font-mono-num text-[11px] uppercase tracking-widest"
            style={{ color: 'var(--blue)' }}
          >
            Habit Blueprint
          </div>
          <h1
            className="font-display mt-1 text-3xl font-medium"
            style={{ color: 'var(--text-main)' }}
          >
            All Habits
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Every habit includes a low-battery minimum and a tiny 2-minute first step.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          className="tactile-btn flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
        >
          <Plus className="h-4 w-4" />
          New Habit
        </button>
      </div>

      <div
        className="surface-card divide-y rounded-2xl px-5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {state.habits.map((habit) => (
          <div
            key={habit.id}
            className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center ${
              habit.archived ? 'opacity-50' : ''
            }`}
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <div
                className="font-mono-num flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider"
                style={{ color: 'var(--text-soft)' }}
              >
                <span style={{ color: 'var(--blue)' }}>{habit.timeBucket}</span>
                <span>·</span>
                <span>{habit.scheduleType.replace('_', ' ')}</span>
                {habit.kind === 'avoid' && (
                  <>
                    <span>·</span>
                    <span style={{ color: 'var(--sand)' }}>avoid & replace</span>
                  </>
                )}
              </div>
              <h2
                className="mt-1 text-base font-semibold"
                style={{ color: 'var(--text-main)' }}
              >
                {habit.title}
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--sage)' }}>Min:</span> {habit.minimumLabel} ·{' '}
                <span style={{ color: 'var(--blue)' }}>Std:</span> {habit.standardLabel}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setEditingHabit(habit);
                  setModalOpen(true);
                }}
                className="tactile-btn rounded-lg border p-2"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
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
                className="tactile-btn rounded-lg border p-2"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
                title={habit.archived ? 'Restore' : 'Archive'}
              >
                <Archive className="h-4 w-4" />
              </button>
              <button
                onClick={() => deleteHabit(habit.id)}
                className="tactile-btn rounded-lg border p-2"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--spark)',
                }}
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
