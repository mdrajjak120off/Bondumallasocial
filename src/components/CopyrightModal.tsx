import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { CopyrightTargetType } from '../types/social';
import { useLanguage } from '../lib/i18n';

export interface CopyrightTarget {
  targetType: CopyrightTargetType;
  targetId: string;
  accusedUserId: string;
  accusedUserName: string;
  targetPreview: string;
  targetMediaUrl?: string;
}

interface CopyrightModalProps {
  target: CopyrightTarget | null;
  onClose: () => void;
  onSubmit: (payload: {
    target: CopyrightTarget;
    originalProofUrl: string;
    reason: string;
    ownershipDeclaration: boolean;
  }) => Promise<void>;
}

export function CopyrightModal({ target, onClose, onSubmit }: CopyrightModalProps) {
  const { t } = useLanguage();
  const [originalProofUrl, setOriginalProofUrl] = useState('');
  const [reason, setReason] = useState('');
  const [declaration, setDeclaration] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!originalProofUrl.trim()) {
      setError(t('copyrightProofRequired'));
      return;
    }
    if (!reason.trim()) {
      setError(t('copyrightReasonRequired'));
      return;
    }
    if (!declaration) {
      setError(t('copyrightDeclarationRequired'));
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        target,
        originalProofUrl: originalProofUrl.trim(),
        reason: reason.trim(),
        ownershipDeclaration: declaration,
      });
      setOriginalProofUrl('');
      setReason('');
      setDeclaration(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#111f33] rounded-2xl border border-slate-200 dark:border-[#1c2c42] shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-[#1c2c42] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('copyrightReportTitle')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {target.targetType.toUpperCase()} · ID: {target.targetId.slice(0, 14)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-1">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {t('copyrightAccusedContent')}
            </p>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {target.accusedUserName}
            </p>
            {target.targetPreview && (
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                {target.targetPreview}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('copyrightProofUrlLabel')} *
            </label>
            <input
              type="url"
              value={originalProofUrl}
              onChange={(e) => setOriginalProofUrl(e.target.value)}
              placeholder="https://example.com/original-work"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('copyrightReasonLabel')} *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('copyrightReasonPlaceholder')}
              maxLength={600}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 p-3">
            <input
              type="checkbox"
              checked={declaration}
              onChange={(e) => setDeclaration(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded text-rose-600 shrink-0"
            />
            <span className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
              {t('copyrightDeclarationText')}
            </span>
          </label>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[38px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? t('saving') : t('copyrightSubmitClaimBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
