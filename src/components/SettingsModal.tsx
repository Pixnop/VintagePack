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

export function SettingsModal({ open, onClose }: Props) {
  const [tab, setTab] = useState<'folder' | 'profiles' | 'installed'>('folder');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center gap-2 p-4 border-b border-slate-800">
              <h2 className="text-lg font-semibold flex-1">Parametres</h2>
              <button onClick={onClose} className="size-8 grid place-items-center rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800" aria-label="Fermer">
                <X className="size-4" />
              </button>
            </header>

            <nav className="flex border-b border-slate-800 px-2">
              {([
                ['folder', 'Dossier mods'],
                ['profiles', 'Profils'],
                ['installed', 'Mods installes'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={cn(
                    'px-3 py-2 text-sm border-b-2 -mb-px',
                    tab === id ? 'border-brand-400 text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-300',
                  )}
                >
                  {label}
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
      <div>
        <h3 className="text-sm font-semibold text-slate-100 mb-2">Detection automatique</h3>
        {detected.isLoading && <p className="text-xs text-slate-500">...</p>}
        {detected.data && (
          <div className={cn(
            'rounded-lg border p-3 flex items-center gap-3',
            !custom ? 'border-brand-500/40 bg-brand-500/5' : 'border-slate-800 bg-slate-900/40',
          )}>
            <Folder className="size-5 text-brand-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-100 truncate" title={detected.data.path}>{detected.data.path}</p>
              <p className="text-[11px] text-slate-500">
                {detected.data.exists ? 'Dossier trouve' : <><AlertTriangle className="size-3 inline" /> N&apos;existe pas encore (sera cree)</>}
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-300">
              <input
                type="radio"
                name="folder"
                checked={!custom}
                onChange={() => setCustom(null)}
                className="accent-brand-400"
              />
              Utiliser
            </label>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-100 mb-2">Dossier personnalise</h3>
        <div className={cn(
          'rounded-lg border p-3 flex items-center gap-3',
          custom ? 'border-brand-500/40 bg-brand-500/5' : 'border-slate-800 bg-slate-900/40',
        )}>
          <Folder className="size-5 text-brand-400 shrink-0" />
          <div className="min-w-0 flex-1">
            {custom ? (
              <p className="text-sm text-slate-100 truncate" title={custom}>{custom}</p>
            ) : (
              <p className="text-xs text-slate-500">Aucun dossier personnalise selectionne</p>
            )}
          </div>
          <button
            onClick={pick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium"
          >
            <FolderOpen className="size-3.5" /> Parcourir
          </button>
          {custom && (
            <button
              onClick={() => setCustom(null)}
              className="size-7 grid place-items-center rounded-md text-slate-400 hover:text-rose-300"
              aria-label="Effacer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {(custom || detected.data) && (
        <div className="pt-2">
          <button
            onClick={() => tauri.openFolder(custom ?? detected.data!.path).catch(() => {})}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
          >
            <ExternalLink className="size-3.5" /> Ouvrir le dossier dans l&apos;explorateur
          </button>
        </div>
      )}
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
        className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-brand-500 text-slate-950 font-medium hover:bg-brand-400 text-sm"
      >
        <Save className="size-4" /> Sauvegarder le pack courant comme profil
      </button>

      {profiles.isLoading && <p className="text-xs text-slate-500">Chargement...</p>}
      {profiles.data && profiles.data.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-8">Aucun profil sauvegarde</p>
      )}
      {profiles.data?.map(p => (
        <div
          key={p.id}
          className={cn(
            'rounded-lg border p-3 flex items-center gap-3',
            active === p.id ? 'border-brand-500/40 bg-brand-500/5' : 'border-slate-800 bg-slate-900/40',
          )}
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-100 truncate">{p.name}</p>
            <p className="text-[11px] text-slate-500">
              {p.entries.length} mods{p.gameVersion ? ` · ${p.gameVersion}` : ''} · maj {new Date(p.updatedAt).toLocaleDateString('fr-FR')}
            </p>
          </div>
          {active === p.id && <Check className="size-4 text-brand-400 shrink-0" />}
          <button
            onClick={() => load(p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium"
          >
            <Plus className="size-3.5" /> Charger
          </button>
          <button
            onClick={() => { if (confirm(`Supprimer le profil "${p.name}" ?`)) del.mutate(p.id); }}
            className="size-7 grid place-items-center rounded-md text-slate-400 hover:text-rose-300"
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
      <p className="text-xs text-slate-500 truncate" title={folder ?? ''}>
        {folder ?? 'Aucun dossier configure'}
      </p>
      {installed.isLoading && (
        <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
          <Loader2 className="size-3.5 animate-spin" /> Scan...
        </p>
      )}
      {installed.data && installed.data.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-8">Aucun mod installe</p>
      )}
      {installed.data && installed.data.length > 0 && (
        <>
          <p className="text-xs text-slate-400">
            {installed.data.length} mod{installed.data.length > 1 ? 's' : ''} installe{installed.data.length > 1 ? 's' : ''}
          </p>
          <ul className="space-y-1.5">
            {installed.data.map(m => (
              <li key={m.filename} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-100 truncate flex-1">
                    {m.modinfo?.name ?? m.filename}
                  </span>
                  {m.modinfo?.version && (
                    <span className="text-slate-500">v{m.modinfo.version}</span>
                  )}
                  <span className="text-slate-500">{(m.size / 1024).toFixed(0)} KB</span>
                  <button
                    onClick={() => {
                      if (!folder) return;
                      if (confirm(`Supprimer ${m.filename} ?`)) {
                        tauri.deleteModFile(folder, m.filename).then(() => installed.refetch()).catch(e => alert(e.message));
                      }
                    }}
                    className="size-6 grid place-items-center text-slate-500 hover:text-rose-300"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                {m.error && (
                  <p className="text-rose-400 mt-1 inline-flex items-center gap-1">
                    <AlertTriangle className="size-3" /> {m.error}
                  </p>
                )}
                {m.modinfo && Object.keys(m.modinfo.deps).length > 0 && (
                  <p className="text-slate-500 mt-1">
                    deps : {Object.keys(m.modinfo.deps).join(', ')}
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

function nameToId(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'profile';
}
