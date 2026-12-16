import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { LIMITS } from '../types/social';

interface ReportModalProps {
  target: {
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    postId: string;
    targetAuthorId: string;
    targetPreview: string;
  } | null;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
}

const PRESET_REASONS = [
  'অশালীন বা আপত্তিকর বিষয়বস্তু',
  'স্প্যাম বা প্রতারণামূলক তথ্য',
  'ঘৃণামূলক বক্তব্য বা হয়রানি',
  'ভুয়া তথ্য বা গুজব',
];

export function ReportModal({ target, onClose, onSubmit }: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!target) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = (customReason.trim() || selectedReason).slice(0, LIMITS.REPORT_REASON_MAX);
    if (!finalReason) return;
    setSubmitting(true);
    try {
      await onSubmit(finalReason);
      setCustomReason('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900">
            <Flag className="w-5 h-5 text-amber-600" />
            <h3 className="text-base font-bold">রিপোর্ট জমা দিন</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 line-clamp-2">
          {target.targetPreview}
        </p>

        <form onSubmit={handleConfirm} className="space-y-3">
          <div className="space-y-2">
            {PRESET_REASONS.map((reason) => (
              <label
                key={reason}
                className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="radio"
                  name="reportReason"
                  checked={selectedReason === reason}
                  onChange={() => setSelectedReason(reason)}
                  className="accent-blue-600"
                />
                <span className="text-sm text-slate-800">{reason}</span>
              </label>
            ))}
          </div>

          <textarea
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            maxLength={LIMITS.REPORT_REASON_MAX}
            rows={2}
            placeholder="অতিরিক্ত কোনো বিবরণ থাকলে লিখুন (ঐচ্ছিক)..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'পাঠানো হচ্ছে...' : 'রিপোর্ট পাঠান'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
