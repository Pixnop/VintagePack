import { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, X, Trash2, Download, Upload, FileJson, FileTerminal, FileCode2,
  Pin, AlertTriangle, AlertOctagon, Wand2, ChevronRight,
  HardDriveDownload, Loader2, FolderOpen,
} from 'lucide-react';
import { useModpack } from '@/store/modpackStore';
import { useUi } from '@/store/uiStore';
import { useData } from './DataContext';
import { diagnoseModpack, type PackEntry } from '@/lib/modpack';
import {
  buildModpackJson, exportJson, exportBatScript, exportShScript,
  exportPs1Script, exportLinks, importPackJson,
} from '@/lib/export';
import { downloadUrlForFileId } from '@/lib/format';
import { collectAllGameVersions } from '@/lib/filters';
import { cn } from '@/lib/cn';
import type { Mod } from '@/types/mod';
import { tauri } from '@/lib/tauri';
import { useSettings } from '@/store/settingsStore';
import { useDetectedModsFolder } from '@/lib/queries';
import { useDepsIndexFromCache, usePackActions } from '@/lib/packActions';

export function ModpackPanel() {
  const { mods, incompat } = useData();
  const panelOpen = useUi(s => s.panelOpen);
  const setPanelOpen = useUi(s => s.setPanelOpen);
  const pack = useModpack();
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [installing, setInstalling] = useState(false);

  const detected = useDetectedModsFolder();
  const customFolder = useSettings(s => s.customFolder);
  const folder = customFolder ?? detected.data?.path ?? null;

  const cachedDeps = useDepsIndexFromCache();
  const { resolveAllMissing } = usePackActions(mods);

  const allVersions = useMemo(() => collectAllGameVersions(mods), [mods]);
  const issues = useMemo(
    () => diagnoseModpack(pack.entries, mods, cachedDeps, incompat, pack.gameVersion),
    [pack.entries, mods, cachedDeps, incompat, pack.gameVersion],
  );
  const blockingIssues = issues.filter(i => i.kind === 'incompat' && i.severity === 'block');

  async function handleImport(file: File) {
    try {
      const data = await importPackJson(file);
      pack.load({
        name: data.name,
        description: data.description,
        gameVersion: data.gameVersion,
        entries: data.mods.map(m => ({
          modidstr: m.modidstr,
          fileid: m.fileid,
          filename: m.filename,
          modversion: m.modversion,
          addedAs: (m.addedAs as 'manual' | 'dependency') ?? 'manual',
          parentModid: m.parentModid,
          pinned: m.pinned ?? false,
        })),
      });
    } catch (e) {
      alert('Import échoué: ' + (e as Error).message);
    }
  }

  async function handleInstall() {
    if (!folder) {
      alert('Aucun dossier de mods configuré. Ouvre les Paramètres.');
      return;
    }
    if (pack.entries.length === 0) return;
    setInstalling(true);
    try {
      await tauri.installModpack({
        folder,
        items: pack.entries.map(e => ({
          modidstr: e.modidstr,
          fileid: e.fileid,
          filename: e.filename,
          modversion: e.modversion,
        })),
        overwrite: true,
        prune: false,
      });
    } catch (e) {
      alert('Installation échouée: ' + (e as Error).message);
    } finally {
      setInstalling(false);
    }
  }

  const content = (
    <>
      {/* ===== Head ===== */}
      <div className="px-4 py-3.5 border-b border-canvas-700/50 flex items-center gap-2">
        <Package className="size-4 text-brand-400" />
        <h2 className="font-semibold text-[14px] flex-1 truncate text-canvas-50">Mon modpack</h2>
        <span className="text-xs text-canvas-300 font-mono tabular">{pack.entries.length}</span>
        <button
          onClick={() => setPanelOpen(false)}
          className="lg:hidden size-8 grid place-items-center rounded-md text-canvas-200 hover:text-canvas-50 hover:bg-canvas-800/70"
          aria-label="Fermer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* ===== Meta editor ===== */}
      <div className="px-4 py-4 space-y-2 border-b border-canvas-700/50">
        <input
          type="text"
          value={pack.name}
          onChange={(e) => pack.setName(e.target.value)}
          placeholder="Nom du modpack"
          className="w-full px-3 py-2.5 rounded-lg bg-canvas-900/80 border border-canvas-700 focus:border-brand-500/60 focus:ring-2 focus:ring-brand-500/10 outline-none text-[13px] font-medium transition-all"
        />
        <textarea
          value={pack.description}
          onChange={(e) => pack.setDescription(e.target.value)}
          placeholder="Description (optionnel)"
          rows={2}
          className="w-full px-3 py-2 rounded-lg bg-canvas-900/80 border border-canvas-700 focus:border-brand-500/60 focus:ring-2 focus:ring-brand-500/10 outline-none text-[13px] resize-none transition-all"
        />
        <select
          value={pack.gameVersion ?? ''}
          onChange={(e) => pack.setGameVersion(e.target.value || null)}
          className="w-full px-3 py-2 rounded-lg bg-canvas-900/80 border border-canvas-700 focus:border-brand-500/60 outline-none text-[13px] cursor-pointer hover:border-canvas-600 transition-colors"
        >
          <option value="">Version cible : non spécifiée</option>
          {allVersions.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>

      <IssuesPanel issues={issues} mods={mods} onAutoResolve={() => void resolveAllMissing()} />

      {/* ===== Entries ===== */}
      <div className="flex-1 overflow-y-auto min-h-0 px-2 py-2">
        {pack.entries.length === 0 ? (
          <EmptyPack />
        ) : (
          <ul className="space-y-1">
            <AnimatePresence initial={false}>
              {pack.entries.map(entry => (
                <PackEntryRow key={entry.modidstr} entry={entry} mods={mods} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* ===== Foot — install CTA + export ===== */}
      <div className="border-t border-canvas-700/50 p-3 space-y-2">
        {blockingIssues.length > 0 && (
          <p className="text-[11px] text-rose-300 inline-flex items-center gap-1.5">
            <AlertOctagon className="size-3.5" />
            {blockingIssues.length} incompatibilité{blockingIssues.length > 1 ? 's' : ''} bloquante{blockingIssues.length > 1 ? 's' : ''}
          </p>
        )}
        <button
          onClick={handleInstall}
          disabled={installing || pack.entries.length === 0 || blockingIssues.length > 0 || !folder}
          className={cn(
            'group w-full py-3 rounded-[10px] inline-flex items-center justify-center gap-2 font-semibold text-[14px] transition-all',
            'bg-brand-500 text-canvas-950 shadow-cta hover:bg-brand-400 hover:shadow-cta-hover active:bg-brand-600 active:translate-y-px',
            'disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:bg-brand-500',
          )}
          title={folder ? `Installer dans ${folder}` : 'Aucun dossier configuré'}
        >
          {installing
            ? <><Loader2 className="size-4 animate-spin" /> Installation…</>
            : <><HardDriveDownload className="size-4" /> Installer dans le jeu</>}
        </button>
        {folder && (
          <button
            onClick={() => tauri.openFolder(folder).catch(() => {})}
            className="w-full inline-flex items-center gap-1.5 text-[10px] font-mono text-canvas-300 hover:text-brand-300 transition-colors truncate"
            title={folder}
          >
            <FolderOpen className="size-3 shrink-0" />
            <span className="truncate">→ {folder}</span>
          </button>
        )}

        <details className="border border-canvas-700/60 rounded-lg overflow-hidden">
          <summary className="px-2.5 py-2 cursor-pointer text-[12px] text-canvas-300 hover:text-canvas-50 inline-flex items-center gap-1.5 select-none list-none [&::-webkit-details-marker]:hidden">
            <FileJson className="size-3.5" />
            Exporter en fichier
            <ChevronRight className="size-3.5 ml-auto transition-transform" />
          </summary>
          <div className="p-2 space-y-2 border-t border-canvas-700/40">
            <ExportButtons />
            <div className="flex items-center gap-2">
              <button
                onClick={() => fileInput.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-canvas-700 text-canvas-200 hover:text-canvas-50 hover:border-canvas-600 hover:bg-canvas-800/40 text-[11px] transition-colors"
              >
                <Upload className="size-3.5" /> Importer
              </button>
              <button
                onClick={() => { if (confirm('Vider le modpack ?')) pack.clear(); }}
                disabled={pack.entries.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-canvas-700 text-canvas-200 hover:text-rose-300 hover:border-rose-700/60 hover:bg-rose-500/5 text-[11px] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Trash2 className="size-3.5" /> Vider
              </button>
            </div>
          </div>
        </details>

        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImport(file);
            e.target.value = '';
          }}
        />
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden lg:flex shrink-0 flex-col h-full border-l border-canvas-700/50 bg-canvas-900/40">
        {content}
      </aside>
      <AnimatePresence>
        {panelOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-canvas-950/72 backdrop-blur-sm"
            onClick={() => setPanelOpen(false)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-canvas-950 flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {content}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function EmptyPack() {
  return (
    <div className="px-2 py-12 text-center text-canvas-300 text-[13px]">
      <div className="mx-auto size-12 rounded-2xl bg-canvas-900 border border-canvas-700 grid place-items-center mb-3">
        <Package className="size-5 text-canvas-300/60" />
      </div>
      <p className="text-canvas-100/85 font-medium">Aucun mod sélectionné</p>
      <p className="text-xs text-canvas-300 mt-1 max-w-[200px] mx-auto leading-relaxed">
        Ajoute des mods depuis le catalogue. Les dépendances suivent automatiquement.
      </p>
    </div>
  );
}

function ExportButtons() {
  const pack = useModpack();
  const json = useMemo(() => buildModpackJson({
    name: pack.name,
    description: pack.description,
    gameVersion: pack.gameVersion,
    entries: pack.entries,
  }), [pack.name, pack.description, pack.gameVersion, pack.entries]);
  const disabled = pack.entries.length === 0;

  return (
    <div className="grid grid-cols-2 gap-1.5">
      <ExportBtn onClick={() => exportJson(json)} disabled={disabled} icon={FileJson}>JSON</ExportBtn>
      <ExportBtn onClick={() => exportBatScript(json)} disabled={disabled} icon={FileTerminal}>.bat</ExportBtn>
      <ExportBtn onClick={() => exportPs1Script(json)} disabled={disabled} icon={FileCode2}>.ps1</ExportBtn>
      <ExportBtn onClick={() => exportShScript(json)} disabled={disabled} icon={FileTerminal}>.sh</ExportBtn>
      <button
        onClick={() => exportLinks(json)}
        disabled={disabled}
        className="col-span-2 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-canvas-700 hover:bg-canvas-600 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium text-canvas-100 transition-colors"
      >
        <Download className="size-3.5" /> Liens (txt)
      </button>
    </div>
  );
}

function ExportBtn({ onClick, disabled, icon: Icon, children }: { onClick: () => void; disabled: boolean; icon: typeof FileJson; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-canvas-700 hover:bg-canvas-600 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium text-canvas-100 transition-colors"
    >
      <Icon className="size-3.5" /> {children}
    </button>
  );
}

interface IssuesPanelProps {
  issues: ReturnType<typeof diagnoseModpack>;
  mods: Mod[];
  onAutoResolve: () => void;
}

function IssuesPanel({ issues, mods, onAutoResolve }: IssuesPanelProps) {
  const setSelected = useUi(s => s.selectMod);
  const remove = useModpack(s => s.remove);
  const missingDeps = issues.filter(i => i.kind === 'missing-dep');
  const incompatBlock = issues.filter(i => i.kind === 'incompat' && i.severity === 'block');
  const incompatWarn = issues.filter(i => i.kind === 'incompat' && i.severity === 'warn');
  const gameConflicts = issues.filter(i => i.kind === 'gameversion-conflict');
  const unparsed = issues.filter(i => i.kind === 'unparsed-deps');
  const duplicates = issues.filter(i => i.kind === 'duplicate');

  if (issues.length === 0) return null;

  function nameOf(modid: string): string {
    const m = mods.find(x => x.modidstr.toLowerCase() === modid.toLowerCase());
    return m?.name ?? modid;
  }

  return (
    <details open={incompatBlock.length > 0 || missingDeps.length > 0} className="border-b border-canvas-700/50 group">
      <summary className="px-4 py-2.5 cursor-pointer flex items-center gap-2 text-[12px] hover:bg-canvas-900/40 select-none list-none [&::-webkit-details-marker]:hidden">
        <AlertTriangle className={cn('size-4', incompatBlock.length > 0 ? 'text-rose-400' : 'text-amber-400')} />
        <span className="font-medium text-canvas-100">{issues.length} problème{issues.length > 1 ? 's' : ''} détecté{issues.length > 1 ? 's' : ''}</span>
        <ChevronRight className="size-4 ml-auto text-canvas-300 group-open:rotate-90 transition-transform" />
      </summary>
      <div className="px-3 pb-3 space-y-2 text-[12px]">
        {incompatBlock.map((i) => i.kind === 'incompat' && (
          <Banner key={'b' + i.ruleId} kind="block" title={`Incompatibilité : ${i.modids.map(nameOf).join(' + ')}`} reason={i.reason} actions={
            <button onClick={() => i.modids.slice(1).forEach(remove)} className="bg-transparent border-0 p-0 underline underline-offset-[3px] cursor-pointer text-inherit">résoudre</button>
          } />
        ))}
        {incompatWarn.map((i) => i.kind === 'incompat' && (
          <Banner key={'w' + i.ruleId} kind="warn" title={i.modids.map(nameOf).join(' + ')} reason={i.reason} />
        ))}
        {missingDeps.length > 0 && (
          <div className="rounded-[10px] bg-amber-500/5 border border-amber-500/25 p-2.5 space-y-1.5">
            <p className="text-amber-300 font-medium inline-flex items-center gap-1.5">
              <AlertTriangle className="size-3.5" />
              {missingDeps.length} dépendance{missingDeps.length > 1 ? 's' : ''} manquante{missingDeps.length > 1 ? 's' : ''}
            </p>
            <ul className="text-canvas-100 space-y-0.5 pl-5 list-disc leading-relaxed">
              {missingDeps.slice(0, 8).map((i, idx) => i.kind === 'missing-dep' && (
                <li key={idx}>
                  <code className="font-mono text-canvas-50">{i.missing}</code>{' '}requis par{' '}
                  <button onClick={() => setSelected(i.parent)} className="text-brand-300 hover:underline">{nameOf(i.parent)}</button>
                  <span className="text-canvas-300"> ({i.required})</span>
                </li>
              ))}
              {missingDeps.length > 8 && <li className="text-canvas-300">+ {missingDeps.length - 8} autres</li>}
            </ul>
            <button
              onClick={onAutoResolve}
              className="inline-flex items-center gap-1.5 text-brand-300 hover:text-brand-200 font-medium"
            >
              <Wand2 className="size-3.5" /> Auto-ajouter les dépendances
            </button>
          </div>
        )}
        {gameConflicts.map((i, idx) => i.kind === 'gameversion-conflict' && (
          <Banner key={'g' + idx} kind="warn" title={`${nameOf(i.modidstr)} : version incompatible`} reason={`Aucune version compatible avec ${i.packVersion}`} />
        ))}
        {duplicates.map((i, idx) => i.kind === 'duplicate' && (
          <Banner key={'d' + idx} kind="warn" title={`${i.modidstr} présent ${i.count} fois`} reason="" />
        ))}
        {unparsed.length > 0 && (
          <p className="text-canvas-300 italic">{unparsed.length} mod{unparsed.length > 1 ? 's' : ''} sans dépendances analysées.</p>
        )}
      </div>
    </details>
  );
}

function Banner({ kind, title, reason, actions }: { kind: 'block' | 'warn'; title: string; reason: string; actions?: React.ReactNode }) {
  const cls = kind === 'block'
    ? 'bg-rose-500/5 border-rose-500/30 text-rose-300'
    : 'bg-amber-500/5 border-amber-500/25 text-amber-300';
  return (
    <div className={cn('rounded-[10px] border p-2.5 leading-relaxed', cls)}>
      <p className="font-medium inline-flex items-center gap-1.5">
        {kind === 'block' ? <AlertOctagon className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
        {title}
      </p>
      {reason && <p className="text-canvas-100 mt-1">{reason}</p>}
      {actions && <div className="mt-1.5">{actions}</div>}
    </div>
  );
}

function PackEntryRow({ entry, mods }: { entry: PackEntry; mods: Mod[] }) {
  const remove = useModpack(s => s.remove);
  const pin = useModpack(s => s.pin);
  const setSelected = useUi(s => s.selectMod);
  const mod = useMemo(() => mods.find(m => m.modidstr.toLowerCase() === entry.modidstr.toLowerCase()), [mods, entry.modidstr]);
  const isDep = entry.addedAs === 'dependency' && !entry.pinned;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={cn(
        'group flex items-center gap-1.5 px-2.5 py-2 rounded-lg',
        isDep
          ? 'bg-canvas-900/30 border border-transparent'
          : 'bg-canvas-900/55 border border-canvas-700',
      )}
    >
      <button
        onClick={() => setSelected(entry.modidstr)}
        className="flex-1 text-left min-w-0"
      >
        <p className="text-[13px] font-medium truncate text-canvas-50 group-hover:text-brand-300 transition-colors">
          {mod?.name ?? entry.modidstr}
        </p>
        <p className="text-[11px] text-canvas-300 font-mono tabular truncate">
          {entry.modversion}
          {isDep && <span className="ml-1.5 text-[9px] uppercase tracking-wider text-ember-500/70">dep</span>}
        </p>
      </button>
      <a
        href={downloadUrlForFileId(entry.fileid)}
        target="_blank"
        rel="noreferrer"
        className="size-6 grid place-items-center text-canvas-300 hover:text-brand-300 rounded transition-colors"
        aria-label="Télécharger ce mod"
        title="Télécharger ce mod"
      >
        <Download className="size-3.5" />
      </a>
      <button
        onClick={() => pin(entry.modidstr, !entry.pinned)}
        className={cn(
          'size-6 grid place-items-center rounded transition-colors',
          entry.pinned ? 'text-ember-400' : 'text-canvas-300 hover:text-canvas-50',
        )}
        aria-label={entry.pinned ? 'Détacher' : 'Épingler la version'}
        title={entry.pinned ? 'Détacher' : 'Épingler la version'}
      >
        <Pin className="size-3.5" />
      </button>
      <button
        onClick={() => remove(entry.modidstr)}
        className="size-6 grid place-items-center text-canvas-300 hover:text-rose-300 rounded transition-colors"
        aria-label="Retirer"
      >
        <X className="size-3.5" />
      </button>
    </motion.li>
  );
}
