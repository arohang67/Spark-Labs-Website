import { useState } from 'react';
import { Pencil, Eye, Save, RotateCcw, Users, BarChart3, LogOut } from 'lucide-react';
import { useSpark } from '../context/SparkContext';

interface DeveloperBarProps {
  onOpenAdminSection: (section: 'accounts' | 'analytics') => void;
}

export function DeveloperBar({ onOpenAdminSection }: DeveloperBarProps) {
  const {
    auth,
    devEditMode,
    setDevEditMode,
    dirtyCount,
    saveDrafts,
    discardDrafts,
    savingCms,
    logout,
  } = useSpark();
  const [toast, setToast] = useState<string | null>(null);

  if (!auth.isDeveloper) return null;

  const handleSave = async () => {
    const res = await saveDrafts();
    if (res.ok) {
      setToast('Public website updated!');
      window.setTimeout(() => setToast(null), 3000);
    } else {
      setToast(res.error || 'Save failed');
      window.setTimeout(() => setToast(null), 4000);
    }
  };

  return (
    <div
      role="region"
      aria-label="Developer Mode Toolbar"
      className="fixed right-3 bottom-3 left-3 z-50 mx-auto max-w-[960px] rounded border-[2.5px] border-[#111524] bg-[#0c0f1a] px-4 py-2.5 text-white shadow-[6px_6px_0px_#111524]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-xs font-extrabold tracking-wide text-[#f26419]">
            DEVELOPER MODE
          </span>

          <button
            type="button"
            onClick={() => setDevEditMode(!devEditMode)}
            className={`inline-flex items-center gap-1.5 rounded border-2 px-3 py-1 text-xs font-bold cursor-pointer ${
              devEditMode
                ? 'border-[#169c4b] bg-[#169c4b] text-white'
                : 'border-[#334155] bg-[#151a2c] text-[#cbd5e1] hover:border-white'
            }`}
          >
            {devEditMode ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{devEditMode ? 'Edit Text: ON' : 'Normal View'}</span>
          </button>

          {dirtyCount > 0 && (
            <>
              <button
                type="button"
                disabled={savingCms}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded border-2 border-white bg-[#2563eb] px-3 py-1 text-xs font-bold text-white hover:bg-[#1d4ed8] cursor-pointer disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingCms ? 'Saving...' : `Save Public Changes (${dirtyCount})`}</span>
              </button>
              <button
                type="button"
                onClick={discardDrafts}
                className="inline-flex items-center gap-1 rounded border-2 border-[#334155] bg-[#151a2c] px-2.5 py-1 text-xs font-bold text-[#cbd5e1] hover:border-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Discard</span>
              </button>
            </>
          )}

          {toast && (
            <span role="status" className="text-xs font-bold text-[#4ade80]">
              {toast}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAdminSection('accounts')}
            className="inline-flex items-center gap-1 rounded border border-[#334155] bg-[#151a2c] px-2.5 py-1 text-xs font-bold text-white hover:border-white cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            <span>Accounts</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAdminSection('analytics')}
            className="inline-flex items-center gap-1 rounded border border-[#334155] bg-[#151a2c] px-2.5 py-1 text-xs font-bold text-white hover:border-white cursor-pointer"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1 rounded border border-[#334155] bg-[#151a2c] px-2.5 py-1 text-xs font-bold text-[#f26419] hover:border-[#f26419] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
