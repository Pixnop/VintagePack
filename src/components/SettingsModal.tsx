import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, FolderOpen, Folder, Check, Trash2, Save, Plus, AlertTriangle, ExternalLink, Loader2 } from 'lucide-react';
import { useSettings } from '@/store/settingsStore';
import { useModpack } from '@/store/modpackStore';
import {
  useDetectedModsFolder, useInstalledMods, useProfiles, useSaveProfile, useDeleteProfile,
} from '@/lib/queries';
import { tauri } from '@/lib/tauri';
import type { Profile } from '@/lib/tauri';
import { cn } from '@/lib/cn';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Tab = 'folder' | 'profiles' | 'installed';

const TABS: { id: Tab; label: string }[] = [
  { id: 'folder', label: 'Dossier mods' },
  { id: 'profiles', label: 'Profils' },
  { id: 'installed', label: 'Mods installés' },
];

export function SettingsModal({ open, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('folder');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 grid place-items-center p-8 bg-canvas-950/72 backdrop-blur-[8px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.98, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-canvas-700 bg-canvas-900 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-5 py-4 border-b border-canvas-700/60 flex items-center gap-3">
              <h2 className="font-display text-[20px] font-semibold flex-1 -tracking-[0.02em] text-canvas-50">Paramètres</h2>
              <button onClick={onClose} className="size-8 grid place-items-center rounded-md text-canvas-200 hover:text-canvas-50 hover:bg-canvas-800/70 transition-colors" aria-label="Fermer">
                <X className="size-4" />
              </button>
            </header>

            <nav className="flex border-b border-canvas-700/60 px-3 gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'relative px-3 py-2.5 text-[13px] font-medium transition-colors',
                    tab === t.id ? 'text-canvas-50' : 'text-canvas-300 hover:text-canvas-100',
                  )}
                >
                  {tab === t.id && (
                    <motion.div
                      layoutId="settings-tab"
                      className="absolute inset-x-2 bottom-0 h-[2px] bg-brand-500 rounded-full"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative">{t.label}</span>
                </button>
              ))}
            </nav>

            <div className="flex-1 overflow-y-auto min-h-0">
              {tab === 'folder' && <FolderTab />}
              {tab === 'profiles' && <ProfilesTab />}
              {tab === 'installed' && <InstalledTab />}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function FolderTab() {
  const detected = useDetectedModsFolder();
  const custom = useSettings(s => s.customFolder);
  const setCustom = useSettings(s => s.setCustomFolder);

  async function pick() {
    const path = await tauri.pickModsFolder();
    if (path) setCustom(path);
  }

  return (
    <div className="p-5 space-y-5">
      <SectionHeader label="Détection automatique" />
      {detected.isLoading && <p className="text-[12px] text-canvas-300">…</p>}
      {detected.data && (
        <FolderCard
          path={detected.data.path}
          exists={detected.data.exists}
          active={!custom}
          onSelect={() => setCustom(null)}
        />
      )}

      <SectionHeader label="Dossier personnalisé" />
      <div className={cn(
        'rounded-[10px] border p-3 flex items-center gap-3 transition-colors',
        custom ? 'border-brand-500/40 bg-brand-500/5' : 'border-canvas-700 bg-canvas-900/40',
      )}>
        <Folder className="size-5 text-brand-400 shrink-0" />
        <div className="min-w-0 flex-1">
          {custom ? (
            <p className="text-[13px] text-canvas-50 truncate font-mono" title={custom}>{custom}</p>
          ) : (
            <p className="text-[12px] text-canvas-300">Aucun dossier personnalisé sélectionné</p>
          )}
        </div>
        <button
          onClick={pick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-canvas-700 hover:bg-canvas-600 text-canvas-50 text-[12px] font-medium transition-colors"
        >
          <FolderOpen className="size-3.5" /> Parcourir
        </button>
        {custom && (
          <button
            onClick={() => setCustom(null)}
            className="size-7 grid place-items-center rounded-md text-canvas-300 hover:text-rose-300 transition-colors"
            aria-label="Effacer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {(custom || detected.data) && (
        <div className="pt-1">
          <button
            onClick={() => tauri.openFolder(custom ?? detected.data!.path).catch(() => {})}
            className="inline-flex items-center gap-1.5 text-[12px] text-canvas-300 hover:text-brand-300 transition-colors"
          >
            <ExternalLink className="size-3.5" /> Ouvrir le dossier dans l&apos;explorateur
          </button>
        </div>
      )}
    </div>
  );
}

function FolderCard({ path, exists, active, onSelect }: { path: string; exists: boolean; active: boolean; onSelect: () => void }) {
  return (
    <div className={cn(
      'rounded-[10px] border p-3 flex items-center gap-3 transition-colors',
      active ? 'border-brand-500/40 bg-brand-500/5' : 'border-canvas-700 bg-canvas-900/40',
    )}>
      <Folder className="size-5 text-brand-400 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-canvas-50 truncate font-mono" title={path}>{path}</p>
        <p className="text-[11px] text-canvas-300 mt-0.5 inline-flex items-center gap-1">
          {exists ? (
            <><Check className="size-3 text-brand-400" /> Dossier trouvé</>
          ) : (
            <><AlertTriangle className="size-3 text-amber-400" /> N&apos;existe pas encore (sera créé à l&apos;installation)</>
          )}
        </p>
      </div>
      <label className="inline-flex items-center gap-1.5 text-[12px] text-canvas-100 cursor-pointer">
        <input
          type="radio"
          name="folder"
          checked={active}
          onChange={onSelect}
          className="accent-brand-500"
        />
        Utiliser
      </label>
    </div>
  );
}

function ProfilesTab() {
  const profiles = useProfiles();
  const save = useSaveProfile();
  const del = useDeleteProfile();
  const pack = useModpack();
  const active = useSettings(s => s.activeProfileId);
  const setActive = useSettings(s => s.setActiveProfile);

  async function saveCurrent(name: string) {
    const id = nameToId(name);
    const profile: Profile = {
      id,
      name,
      description: pack.description,
      gameVersion: pack.gameVersion,
      folder: null,
      entries: pack.entries.map(e => ({
        modidstr: e.modidstr,
        fileid: e.fileid,
        filename: e.filename,
        modversion: e.modversion,
        addedAs: e.addedAs ?? null,
        parentModid: e.parentModid ?? null,
        pinned: e.pinned,
      })),
      createdAt: '',
      updatedAt: '',
    };
    const saved = await save.mutateAsync(profile);
    setActive(saved.id);
  }

  function load(p: Profile) {
    pack.load({
      name: p.name,
      description: p.description,
      gameVersion: p.gameVersion,
      entries: p.entries.map(e => ({
        modidstr: e.modidstr,
        fileid: e.fileid,
        filename: e.filename,
        modversion: e.modversion,
        addedAs: (e.addedAs as 'manual' | 'dependency') ?? 'manual',
        parentModid: e.parentModid ?? undefined,
        pinned: e.pinned,
      })),
    });
    setActive(p.id);
  }

  return (
    <div className="p-5 space-y-4">
      <button
        onClick={() => {
          const name = prompt('Nom du profil', pack.name);
          if (name) void saveCurrent(name);
        }}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-brand-500 text-canvas-950 font-semibold hover:bg-brand-400 text-[13px] shadow-cta transition-colors"
      >
        <Save className="size-4" /> Sauvegarder le pack courant comme profil
      </button>

      {profiles.isLoading && <p className="text-[12px] text-canvas-300">Chargement…</p>}
      {profiles.data && profiles.data.length === 0 && (
        <div className="px-2 py-10 text-center">
          <div className="mx-auto size-12 rounded-2xl bg-canvas-900 border border-canvas-700 grid place-items-center mb-3">
            <Save className="size-5 text-canvas-300/60" />
          </div>
          <p className="text-[13px] text-canvas-100/85">Aucun profil sauvegardé</p>
          <p className="text-[12px] text-canvas-300 mt-1 max-w-[260px] mx-auto leading-relaxed">
            Sauvegarde le pack courant pour pouvoir y revenir plus tard.
          </p>
        </div>
      )}
      {profiles.data?.map(p => (
        <div
          key={p.id}
          className={cn(
            'rounded-[10px] border p-3 flex items-center gap-3 transition-colors',
            active === p.id ? 'border-brand-500/40 bg-brand-500/5' : 'border-canvas-700 bg-canvas-900/40 hover:border-canvas-600',
          )}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-canvas-50 truncate">{p.name}</p>
            <p className="text-[11px] text-canvas-300 mt-0.5 font-mono tabular">
              {p.entries.length} mods{p.gameVersion ? ` · ${p.gameVersion}` : ''} · maj {new Date(p.updatedAt).toLocaleDateString('fr-FR')}
            </p>
          </div>
          {active === p.id && <Check className="size-4 text-brand-400 shrink-0" />}
          <button
            onClick={() => load(p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-canvas-700 hover:bg-canvas-600 text-canvas-50 text-[12px] font-medium transition-colors"
          >
            <Plus className="size-3.5" /> Charger
          </button>
          <button
            onClick={() => { if (confirm(`Supprimer le profil "${p.name}" ?`)) del.mutate(p.id); }}
            className="size-7 grid place-items-center rounded-md text-canvas-300 hover:text-rose-300 transition-colors"
            aria-label="Supprimer"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function InstalledTab() {
  const detected = useDetectedModsFolder();
  const custom = useSettings(s => s.customFolder);
  const folder = custom ?? detected.data?.path ?? null;
  const installed = useInstalledMods(folder);

  return (
    <div className="p-5 space-y-3">
      <p className="text-[11px] font-mono text-canvas-300 truncate" title={folder ?? ''}>
        {folder ? `→ ${folder}` : 'Aucun dossier configuré'}
      </p>
      {installed.isLoading && (
        <p className="text-[12px] text-canvas-300 inline-flex items-center gap-1.5">
          <Loader2 className="size-3.5 animate-spin" /> Scan en cours…
        </p>
      )}
      {installed.data && installed.data.length === 0 && (
        <div className="px-2 py-10 text-center">
          <div className="mx-auto size-12 rounded-2xl bg-canvas-900 border border-canvas-700 grid place-items-center mb-3">
            <Folder className="size-5 text-canvas-300/60" />
          </div>
          <p className="text-[13px] text-canvas-100/85">Aucun mod installé</p>
          <p className="text-[12px] text-canvas-300 mt-1 max-w-[260px] mx-auto leading-relaxed">
            Sélectionne des mods dans le catalogue puis clique sur Installer dans le jeu.
          </p>
        </div>
      )}
      {installed.data && installed.data.length > 0 && (
        <>
          <p className="text-[12px] text-canvas-200">
            <span className="font-mono tabular text-canvas-50">{installed.data.length}</span> mod{installed.data.length > 1 ? 's' : ''} installé{installed.data.length > 1 ? 's' : ''}
          </p>
          <ul className="space-y-1.5">
            {installed.data.map(m => (
              <li key={m.filename} className="rounded-[10px] border border-canvas-700 bg-canvas-900/40 p-2.5 text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-canvas-50 truncate flex-1">
                    {m.modinfo?.name ?? m.filename}
                  </span>
                  {m.modinfo?.version && (
                    <span className="text-canvas-300 font-mono tabular text-[11px]">v{m.modinfo.version}</span>
                  )}
                  <span className="text-canvas-300 font-mono tabular text-[11px]">{(m.size / 1024).toFixed(0)} ko</span>
                  <button
                    onClick={() => {
                      if (!folder) return;
                      if (confirm(`Supprimer ${m.filename} ?`)) {
                        tauri.deleteModFile(folder, m.filename).then(() => installed.refetch()).catch(e => alert(e.message));
                      }
                    }}
                    className="size-6 grid place-items-center text-canvas-300 hover:text-rose-300 rounded transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                {m.error && (
                  <p className="text-rose-300 mt-1 inline-flex items-center gap-1 text-[11px]">
                    <AlertTriangle className="size-3" /> {m.error}
                  </p>
                )}
                {m.modinfo && Object.keys(m.modinfo.deps).length > 0 && (
                  <p className="text-canvas-300 mt-1 text-[11px]">
                    deps : <span className="font-mono">{Object.keys(m.modinfo.deps).join(', ')}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function SectionHeader({ label }: { label: string }) {
  return (
    <h3 className="text-[10px] uppercase tracking-[0.18em] text-canvas-300 font-semibold">
      {label}
    </h3>
  );
}

function nameToId(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'profile';
}
