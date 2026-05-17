import { useEffect, useState } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { ModBrowser } from '@/components/ModBrowser';
import { ModpackPanel } from '@/components/ModpackPanel';
import { ModDetailsModal } from '@/components/ModDetailsModal';
import { SettingsModal } from '@/components/SettingsModal';
import { InstallProgressModal } from '@/components/InstallProgressModal';
import { DataProvider } from '@/components/DataContext';
import { useIncompatibilities, useMods } from '@/lib/queries';
import { useUi } from '@/store/uiStore';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export function App() {
  const mods = useMods();
  const incompat = useIncompatibilities();
  const theme = useUi(s => s.theme);
  const panelSizes = useUi(s => s.panelSizes);
  const setPanelSizes = useUi(s => s.setPanelSizes);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      root.classList.toggle('dark', mq.matches);
    } else {
      root.classList.toggle('dark', theme === 'dark');
    }
  }, [theme]);

  if (mods.isLoading) return <LoadingScreen />;
  if (mods.isError || !mods.data) return <ErrorScreen onRetry={() => mods.refetch()} />;

  return (
    <DataProvider value={{ mods: mods.data, deps: {}, incompat: incompat.data ?? { rules: [] } }}>
      <div className="h-screen flex flex-col">
        <Header onOpenSettings={() => setSettingsOpen(true)} />
        <div className="flex-1 min-h-0">
          {/* Desktop : resizable 3-pane layout */}
          <div className="hidden lg:block h-full">
            <PanelGroup
              direction="horizontal"
              onLayout={setPanelSizes}
              autoSaveId="vintagepack:layout"
            >
              <Panel defaultSize={panelSizes[0]} minSize={14} maxSize={32} className="bg-canvas-900/40">
                <Sidebar />
              </Panel>
              <PanelResizeHandle />
              <Panel defaultSize={panelSizes[1]} minSize={32}>
                <ModBrowser />
              </Panel>
              <PanelResizeHandle />
              <Panel defaultSize={panelSizes[2]} minSize={20} maxSize={42} className="bg-canvas-900/40">
                <ModpackPanel />
              </Panel>
            </PanelGroup>
          </div>
          {/* Mobile : stacked, drawer for ModpackPanel */}
          <div className="lg:hidden h-full flex flex-col">
            <Sidebar />
            <ModBrowser />
            <ModpackPanel />
          </div>
        </div>
        <ModDetailsModal />
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <InstallProgressModal />
      </div>
    </DataProvider>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6">
      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 14 }}
        className="relative"
      >
        <div className="size-16 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 grid place-items-center shadow-2xl shadow-brand-900/60">
          <svg viewBox="0 0 24 24" className="size-8 text-canvas-950" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </svg>
        </div>
        <motion.div
          className="absolute -inset-3 rounded-3xl border border-brand-500/30"
          animate={{ scale: [1, 1.18, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
        />
      </motion.div>
      <div className="text-center space-y-1">
        <p className="font-display text-2xl text-canvas-50">VintagePack</p>
        <p className="text-canvas-300 text-sm">Connexion a mods.vintagestory.at...</p>
      </div>
    </div>
  );
}

function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="size-14 rounded-full bg-ember-500/15 border border-ember-500/30 grid place-items-center">
        <AlertTriangle className="size-6 text-ember-400" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="font-display text-2xl text-canvas-50">Catalogue indisponible</h1>
        <p className="text-canvas-300 text-sm leading-relaxed">
          Impossible de joindre <code className="font-mono text-xs text-brand-300">mods.vintagestory.at</code>.
          Verifie ta connexion internet — l&apos;application a besoin de l&apos;API officielle pour fonctionner.
        </p>
      </div>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-500 text-canvas-950 font-medium hover:bg-brand-400 transition-colors shadow-lg shadow-brand-900/40"
      >
        <RefreshCcw className="size-4" /> Reessayer
      </button>
    </div>
  );
}
