import { CheckCircle, XCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export function ToastStack() {
  const { state, dispatch } = useApp();

  if (!state.toasts?.length) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 w-full max-w-[400px] px-4 z-[100] flex flex-col gap-2 pointer-events-none">
      {state.toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 rounded-2xl px-4 py-3 shadow-lg pointer-events-auto
            ${t.type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
              t.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
              'bg-white border border-[#E8E3DC] text-[#1F1D1A]'}`}
        >
          {t.type === 'success' && <CheckCircle size={16} className="mt-0.5 shrink-0 text-green-600" />}
          {t.type === 'error' && <XCircle size={16} className="mt-0.5 shrink-0 text-red-600" />}
          {t.type === 'info' && <Info size={16} className="mt-0.5 shrink-0 text-[#FC8019]" />}
          <span className="text-sm flex-1">{t.text}</span>
          <button
            onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: t.id })}
            className="shrink-0 opacity-50 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
