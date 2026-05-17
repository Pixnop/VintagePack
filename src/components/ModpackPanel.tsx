import { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, X, Trash2, Download, Upload, FileJson, FileTerminal, FileCode2,
  Pin, AlertTriangle, AlertOctagon, Wand2, ChevronRight,
  HardDriveDownload, Loader2,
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
      alert('Import echoue: ' + (e as Error).message);
    }
  }

  async function handleInstall() {
    if (!folder) {
      alert('Aucun dossier de mods configure. Ouvrez les Parametres.');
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
      alert('Installation echouee: ' + (e as Error).message);
    } finally {
      setInstalling(false);
    }
  }

  const content = (
    <>
      <div className="px-4 py-3 border-b border-slate-800/80 flex items-center gap-2">
        <Package className="size-4 text-brand-400" />
        <h2 className="font-semibold flex-1 truncate">Mon modpack</h2>
        <span className="text-xs text-slate-500">{pack.entries.length}</span>
        <button
          onClick={() => setPanelOpen(false)}
          className="lg:hidden size-8 grid place-items-center text-slate-400 hover:text-slate-100"
          aria-label="Fermer"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="p-4 space-y-3 border-b border-slate-800/80">
        <input
          type="text"
          value={pack.name}
          onChange={(e) => pack.setName(e.target.value)}
          placeholder="Nom du modpack"
          className="w-full px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800 focus:border-brand-500 outline-none text-sm font-medium"
        />
        <textarea
          value={pack.description}
          onChange={(e) => pack.setDescription(e.target.value)}
          placeholder="Description (optionnel)"
          rows={2}
          className="w-full px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800 focus:border-brand-500 outline-none text-sm resize-none"
        />
        <select
          value={pack.gameVersion ?? ''}
          onChange={(e) => pack.setGameVersion(e.target.value || null)}
          className="w-full px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800 focus:border-brand-500 outline-none text-sm"
        >
          <option value="">Version cible : non specifiee</option>
          {allVersions.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>

      <IssuesPanel issues={issues} mods={mods} onAutoResolve={() => void resolveAllMissing()} />

      <div className="flex-1 overflow-y-auto min-h-0 px-2 py-2">
        {pack.entries.length === 0 ? (
          <div className="px-2 py-12 text-center text-slate-500 text-sm">
            <Package className="size-10 mx-auto mb-3 opacity-40" />
            Aucun mod selectionne
          </div>
        ) : (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {pack.entries.map(entry => (
                <PackEntryRow key={entry.modidstr} entry={entry} mods={mods} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <div className="border-t border-slate-800/80 p-3 space-y-2">
        {blockingIssues.length > 0 && (
          <p className="text-[11px] text-rose-400 inline-flex items-center gap-1.5">
            <AlertOctagon className="size-3.5" />
            {blockingIssues.length} incompatibilite{blockingIssues.length > 1 ? 's' : ''} bloquante{blockingIssues.length > 1 ? 's' : ''}
          </p>
        )}
        <button
          onClick={handleInstall}
          disabled={installing || pack.entries.length === 0 || blockingIssues.length > 0 || !folder}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-brand-500 text-slate-950 font-semibold hover:bg-brand-400 disabled:opacity-40 disabled:cursor-not-allowed"
          title={folder ? `Installer dans ${folder}` : 'Aucun dossier configure'}
        >
          {installing
            ? <><Loader2 className="size-4 animate-spin" /> Installation...</>
            : <><HardDriveDownload className="size-4" /> Installer dans le jeu</>}
        </button>
        {folder && (
          <p className="text-[10px] text-slate-500 truncate" title={folder}>
            → {folder}
          </p>
        )}

        <details className="border border-slate-800/60 rounded-lg">
          <summary className="px-2 py-1.5 cursor-pointer text-xs text-slate-400 select-none hover:text-slate-200 flex items-center gap-1.5">
            <FileJson className="size-3.5" /> Exporter en fichier
          </summary>
          <div className="p-2 space-y-2">
            <ExportButtons />
            <div className="flex items-center gap-2">
              <button
                onClick={() => fileInput.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-2 py-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 text-xs"
              >
                <Upload className="size-3.5" /> Importer
              </button>
              <button
                onClick={() => { if (confirm('Vider le modpack ?')) pack.clear(); }}
                disabled={pack.entries.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-2 py-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-700 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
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
      <aside className="hidden lg:flex lg:w-80 xl:w-96 shrink-0 flex-col border-l border-slate-800/80 bg-slate-950/40 lg:max-h-[calc(100vh-57px)]">
        {content}
      </aside>
      <AnimatePresence>
        {panelOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setPanelOpen(false)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-slate-950 flex flex-col shadow-2xl"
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
      <button onClick={() => exportJson(json)} disabled={disabled} className="inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium">
        <FileJson className="size-3.5" /> JSON
      </button>
      <button onClick={() => exportBatScript(json)} disabled={disabled} className="inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium">
        <FileTerminal className="size-3.5" /> .bat
      </button>
      <button onClick={() => exportPs1Script(json)} disabled={disabled} className="inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium">
        <FileCode2 className="size-3.5" /> .ps1
      </button>
      <button onClick={() => exportShScript(json)} disabled={disabled} className="inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium">
        <FileTerminal className="size-3.5" /> .sh
      </button>
      <button onClick={() => exportLinks(json)} disabled={disabled} className="col-span-2 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium">
        <Download className="size-3.5" /> Liens (txt)
      </button>
    </div>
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
    <details open={incompatBlock.length > 0 || missingDeps.length > 0} className="border-b border-slate-800/80">
      <summary className="px-4 py-2.5 cursor-pointer flex items-center gap-2 text-sm hover:bg-slate-900/40 select-none">
        <AlertTriangle className={cn('size-4', incompatBlock.length > 0 ? 'text-rose-400' : 'text-amber-400')} />
        <span className="font-medium">{issues.length} probleme{issues.length > 1 ? 's' : ''} detecte{issues.length > 1 ? 's' : ''}</span>
        <ChevronRight className="size-4 ml-auto text-slate-500 group-open:rotate-90 transition-transform" />
      </summary>
      <div className="px-4 pb-3 space-y-2 text-xs">
        {incompatBlock.map((i) => i.kind === 'incompat' && (
          <IssueLine key={'b' + i.ruleId} icon={AlertOctagon} color="rose" title={`Incompatibilite : ${i.modids.map(nameOf).join(' + ')}`} reason={i.reason} actions={
            <button onClick={() => i.modids.slice(1).forEach(remove)} className="text-rose-300 hover:text-rose-200 underline">resoudre</button>
          } />
        ))}
        {incompatWarn.map((i) => i.kind === 'incompat' && (
          <IssueLine key={'w' + i.ruleId} icon={AlertTriangle} color="amber" title={i.modids.map(nameOf).join(' + ')} reason={i.reason} />
        ))}
        {missingDeps.length > 0 && (
          <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-2.5 space-y-1.5">
            <p className="text-amber-300 font-medium inline-flex items-center gap-1.5">
              <AlertTriangle className="size-3.5" />
              {missingDeps.length} dependance{missingDeps.length > 1 ? 's' : ''} manquante{missingDeps.length > 1 ? 's' : ''}
            </p>
            <ul className="text-slate-300 space-y-0.5 pl-5 list-disc">
              {missingDeps.slice(0, 8).map((i, idx) => i.kind === 'missing-dep' && (
                <li key={idx}>
                  <code className="text-slate-100">{i.missing}</code> requis par <button onClick={() => setSelected(i.parent)} className="text-brand-300 hover:underline">{nameOf(i.parent)}</button>
                  <span className="text-slate-500"> ({i.required})</span>
                </li>
              ))}
              {missingDeps.length > 8 && <li className="text-slate-500">+ {missingDeps.length - 8} autres</li>}
            </ul>
            <button
              onClick={onAutoResolve}
              className="inline-flex items-center gap-1.5 text-brand-300 hover:text-brand-200 font-medium"
            >
              <Wand2 className="size-3.5" /> Auto-ajouter les dependances
            </button>
          </div>
        )}
        {gameConflicts.map((i, idx) => i.kind === 'gameversion-conflict' && (
          <IssueLine key={'g' + idx} icon={AlertTriangle} color="amber" title={`${nameOf(i.modidstr)} : version incompatible`} reason={`Aucune version compatible avec ${i.packVersion}`} />
        ))}
        {duplicates.map((i, idx) => i.kind === 'duplicate' && (
          <IssueLine key={'d' + idx} icon={AlertTriangle} color="amber" title={`${i.modidstr} present ${i.count} fois`} reason="" />
        ))}
        {unparsed.length > 0 && (
          <p className="text-slate-500 italic">{unparsed.length} mod{unparsed.length > 1 ? 's' : ''} sans dependances analysees.</p>
        )}
      </div>
    </details>
  );
}

function IssueLine({ icon: Icon, color, title, reason, actions }: { icon: typeof AlertTriangle; color: 'rose' | 'amber'; title: string; reason: string; actions?: React.ReactNode }) {
  const colorMap = { rose: 'bg-rose-500/5 border-rose-500/30 text-rose-300', amber: 'bg-amber-500/5 border-amber-500/20 text-amber-300' };
  return (
    <div className={cn('rounded-lg border p-2.5', colorMap[color])}>
      <p className="font-medium inline-flex items-center gap-1.5"><Icon className="size-3.5" /> {title}</p>
      {reason && <p className="text-slate-300 mt-0.5">{reason}</p>}
      {actions && <div className="mt-1">{actions}</div>}
    </div>
  );
}

function PackEntryRow({ entry, mods }: { entry: PackEntry; mods: Mod[] }) {
  const remove = useModpack(s => s.remove);
  const pin = useModpack(s => s.pin);
  const setSelected = useUi(s => s.selectMod);
  const mod = useMemo(() => mods.find(m => m.modidstr.toLowerCase() === entry.modidstr.toLowerCase()), [mods, entry.modidstr]);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={cn(
        'group flex items-start gap-2 px-2 py-1.5 rounded-lg',
        entry.addedAs === 'dependency' && !entry.pinned ? 'bg-slate-900/30' : 'bg-slate-900/60 border border-slate-800',
      )}
    >
      <button
        onClick={() => setSelected(entry.modidstr)}
        className="flex-1 text-left min-w-0"
      >
        <p className="text-sm font-medium truncate text-slate-100 group-hover:text-brand-300 transition-colors">
          {mod?.name ?? entry.modidstr}
        </p>
        <p className="text-[11px] text-slate-500 truncate">
          {entry.modversion}
          {entry.addedAs === 'dependency' && !entry.pinned && (
            <span className="ml-1.5 text-[10px] uppercase tracking-wide text-amber-500/70">dep</span>
          )}
        </p>
      </button>
      <a
        href={downloadUrlForFileId(entry.fileid)}
        target="_blank"
        rel="noreferrer"
        className="size-6 grid place-items-center text-slate-500 hover:text-brand-300"
        aria-label="Telecharger ce mod"
        title="Telecharger ce mod"
      >
        <Download className="size-3.5" />
      </a>
      <button
        onClick={() => pin(entry.modidstr, !entry.pinned)}
        className={cn('size-6 grid place-items-center', entry.pinned ? 'text-amber-300' : 'text-slate-500 hover:text-slate-200')}
        aria-label={entry.pinned ? 'Detacher' : 'Epingler la version'}
        title={entry.pinned ? 'Detacher' : 'Epingler la version'}
      >
        <Pin className="size-3.5" />
      </button>
      <button
        onClick={() => remove(entry.modidstr)}
        className="size-6 grid place-items-center text-slate-500 hover:text-rose-300"
        aria-label="Retirer"
      >
        <X className="size-3.5" />
      </button>
    </motion.li>
  );
}
