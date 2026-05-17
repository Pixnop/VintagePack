import { Sun, Moon, Github, Settings, RefreshCcw, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMods } from '@/lib/queries';
import { useUi } from '@/store/uiStore';
import { useModpack } from '@/store/modpackStore';
import { useData } from './DataContext';
import { cn } from '@/lib/cn';

interface Props {
  onOpenSettings: () => void;
}

export function Header({ onOpenSettings }: Props) {
  const { mods } = useData();
  const modsQuery = useMods();
  const theme = useUi(s => s.theme);
  const setTheme = useUi(s => s.setTheme);
  const setPanelOpen = useUi(s => s.setPanelOpen);
  const entries = useModpack(s => s.entries);

  return (
    <header
      data-tauri-drag-region
      className="relative shrink-0 border-b border-canvas-700/50 bg-canvas-950/85 backdrop-blur-xl"
    >
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-500/40 to-transparent" />
      <div className="px-5 lg:px-7 py-3.5 flex items-center gap-4">
        <Logo />
        <div className="hidden sm:block min-w-0 mr-2">
          <p className="text-[10px] uppercase tracking-[0.18em] text-canvas-300 font-medium">
            Modpack Studio
          </p>
          <p className="text-[11px] text-canvas-300 leading-tight tabular">
            <span className="text-brand-300 font-mono">{mods.length.toLocaleString('fr-FR')}</span>{' '}
            mods en ligne
          </p>
        </div>
        <div className="flex-1" />
        <IconButton onClick={() => modsQuery.refetch()} label="Actualiser le catalogue">
          <RefreshCcw className={cn('size-4', modsQuery.isFetching && 'animate-spin')} />
        </IconButton>
        <a
          href="https://github.com/Pixnop/VintagePack"
          target="_blank"
          rel="noreferrer"
          className="hidden sm:inline-flex size-9 items-center justify-center rounded-lg text-canvas-200 hover:text-canvas-50 hover:bg-canvas-800/70 transition-colors"
          aria-label="GitHub"
        >
          <Github className="size-4" />
        </a>
        <IconButton onClick={onOpenSettings} label="Parametres">
          <Settings className="size-4" />
        </IconButton>
        <IconButton onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} label="Theme">
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </IconButton>
        <MobilePackButton count={entries.length} onClick={() => setPanelOpen(true)} />
      </div>
    </header>
  );
}

function Logo() {
  return (
    <motion.div
      initial={{ rotate: -10, scale: 0.7, opacity: 0 }}
      animate={{ rotate: 0, scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 16 }}
      className="flex items-center gap-2.5"
    >
      <div className="relative">
        <div className="size-9 rounded-xl bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 grid place-items-center shadow-lg shadow-brand-900/50">
          <svg viewBox="0 0 24 24" className="size-5 text-canvas-950" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </svg>
        </div>
        <div className="absolute -inset-px rounded-xl border border-brand-400/30 pointer-events-none" />
      </div>
      <div className="hidden md:flex flex-col leading-none">
        <span className="font-display text-[19px] font-semibold tracking-tight text-canvas-50">
          Vintage<span className="text-brand-400">Pack</span>
        </span>
        <span className="text-[9px] uppercase tracking-[0.24em] text-canvas-300 font-mono mt-0.5">
          v1.0
        </span>
      </div>
    </motion.div>
  );
}

function IconButton({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="size-9 inline-flex items-center justify-center rounded-lg text-canvas-200 hover:text-canvas-50 hover:bg-canvas-800/70 active:bg-canvas-700/60 transition-colors"
    >
      {children}
    </button>
  );
}

function MobilePackButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="lg:hidden relative inline-flex items-center gap-2 pl-3 pr-3.5 py-2 rounded-lg bg-brand-500 text-canvas-950 font-medium hover:bg-brand-400 transition-colors text-sm"
    >
      <Package className="size-4" />
      <AnimatePresence mode="popLayout">
        <motion.span
          key={count}
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 10, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className="tabular font-mono"
        >
          {count}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
