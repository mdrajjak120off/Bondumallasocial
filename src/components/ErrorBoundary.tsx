import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'অ্যাপে একটি অপ্রত্যাশিত ত্রুটি দেখা দিয়েছে।',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = 'কিছু একটা সমস্যা হয়েছে। অনুগ্রহ করে পেজটি পুনরায় লোড করুন।';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText = 'এই কাজের জন্য আপনার প্রয়োজনীয় অনুমতি নেই।';
      }
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-slate-900">দুঃখিত, সমস্যা হয়েছে</h1>
            <p className="text-sm text-slate-600 leading-relaxed">{friendlyText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors min-h-[44px]"
            >
              পুনরায় চেষ্টা করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
