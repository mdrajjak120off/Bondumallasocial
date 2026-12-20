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
    const isBn =
      typeof window !== 'undefined' &&
      localStorage.getItem('bondhumela_lang_explicit') === '1' &&
      localStorage.getItem('bondhumela_lang') === 'bn';
    return {
      hasError: true,
      message:
        error?.message ||
        (isBn ? 'অ্যাপে একটি অপ্রত্যাশিত ত্রুটি দেখা দিয়েছে।' : 'An unexpected error occurred in the app.'),
    };
  }

  render() {
    if (this.state.hasError) {
      const isBn =
        typeof window !== 'undefined' &&
        localStorage.getItem('bondhumela_lang_explicit') === '1' &&
        localStorage.getItem('bondhumela_lang') === 'bn';
      let friendlyText = isBn
        ? 'কিছু একটা সমস্যা হয়েছে। অনুগ্রহ করে পেজটি পুনরায় লোড করুন।'
        : 'Something went wrong. Please reload the page.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText = isBn
          ? 'এই কাজের জন্য আপনার প্রয়োজনীয় অনুমতি নেই।'
          : 'You do not have permission to perform this action.';
      }
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'দুঃখিত, সমস্যা হয়েছে' : 'Sorry, something went wrong'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{friendlyText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors min-h-[44px]"
            >
              {isBn ? 'পুনরায় চেষ্টা করুন' : 'Try Again'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
