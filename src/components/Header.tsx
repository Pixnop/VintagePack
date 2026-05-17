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
        <div className="hidden lg:flex flex-col items-start min-w-0 ml-2 leading-tight">
          <span className="text-[10px] uppercase tracking-[0.18em] text-canvas-300 font-semibold">
            En ligne
          </span>
          <span className="text-[12px] text-canvas-100 tabular">
            <span className="text-brand-300 font-mono">{mods.length.toLocaleString('fr-FR')}</span>{' '}
            <span className="text-canvas-300">mods</span>
          </span>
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
      initial={{ rotate: -6, scale: 0.85, opacity: 0 }}
      animate={{ rotate: 0, scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 16 }}
      className="flex items-center gap-2.5"
    >
      <div className="relative size-10 rounded-xl bg-gradient-to-br from-canvas-800 via-canvas-900 to-canvas-950 border border-canvas-700/80 overflow-hidden shadow-[0_10px_24px_-10px_rgba(132,204,22,0.45)]">
        <img
          src="./favicon.svg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-contain p-1"
          draggable={false}
        />
        <div className="absolute -inset-px rounded-xl border border-brand-400/20 pointer-events-none" />
      </div>
      <div className="hidden md:flex flex-col leading-none">
        <span className="font-display text-[19px] font-semibold tracking-tight text-canvas-50">
          Vintage<span className="text-brand-400">Pack</span>
        </span>
        <span className="text-[9px] uppercase tracking-[0.24em] text-canvas-300 font-mono mt-1">
          Modpack Studio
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
