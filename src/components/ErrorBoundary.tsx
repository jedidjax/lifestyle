import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'Une erreur inattendue est survenue.';
    try {
      const parsed = JSON.parse(display);
      if (parsed && parsed.error) {
        display = `Accès refusé ou erreur Firestore (${parsed.operationType} sur ${parsed.path}) : ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: display };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EBF9F2] flex items-center justify-center p-6 font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
          <div className="max-w-md w-full bg-white rounded-[24px] p-8 shadow-[0_20px_45px_rgba(15,23,42,0.06)] border border-slate-100 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">Une erreur est survenue</h2>
            <p className="text-xs text-slate-600 leading-relaxed break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Recharger l’application</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
