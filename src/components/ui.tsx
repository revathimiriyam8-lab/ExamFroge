import React from 'react';
import {X} from 'lucide-react';
import type {Difficulty, QuestionType} from '../types';

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toLocalInputValue(iso?: string): string {
  if (!iso) {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const shifted = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 16);
}

export function questionTypeLabel(type: QuestionType): string {
  switch (type) {
    case 'mcq':
      return 'Multiple Choice';
    case 'true_false':
      return 'True / False';
    case 'short_answer':
      return 'Short Answer';
    case 'long_answer':
      return 'Long Answer';
    case 'fill_blank':
      return 'Fill in Blank';
  }
}

export function difficultyLabel(diff: Difficulty): string {
  return diff.charAt(0).toUpperCase() + diff.slice(1);
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D0D1B]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`w-full ${maxWidth} max-h-[90vh] overflow-hidden rounded-xl border border-[#E6DCD0] bg-white shadow-2xl flex flex-col`}>
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DCD0] bg-[#FDFBF8] px-6 py-4">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-semibold text-[#2B1428]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-sm text-[#635160]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#635160] transition-colors hover:bg-[#F3ECE2] hover:text-[#2B1428]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function FeedbackBanner({
  kind,
  message,
  onDismiss,
}: {
  kind: 'error' | 'success' | 'info';
  message: string;
  onDismiss?: () => void;
}) {
  const styles =
    kind === 'error'
      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
      : kind === 'success'
        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
        : 'border-[#E6DCD0] bg-[#FFF7ED] text-[#9A3412]';
