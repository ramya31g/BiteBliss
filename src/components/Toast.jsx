import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;

  const styles = {
    success: 'bg-[#4B2925] text-white border-[#E9A9BE]/40',
    error: 'bg-rose-700 text-white border-rose-300/40',
    info: 'bg-white text-[#4B2925] border-[#E9A9BE]',
  };
  const Icon = toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;

  return (
    <div className="fixed bottom-6 right-6 z-[100] animate-fade-up">
      <div className={`flex items-center gap-2.5 px-5 py-3 rounded-full shadow-2xl border text-sm font-medium ${styles[toast.type] || styles.success}`}>
        <Icon className="w-4 h-4 shrink-0 text-[#F8D7E5]" />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
