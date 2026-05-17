# VintagePack

Application desktop pour **creer et installer des modpacks Vintage Story** directement dans ton jeu, sans intermediaire.

![Tauri](https://img.shields.io/badge/Tauri-2-FFC131?logo=tauri)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript)
![Rust](https://img.shields.io/badge/Rust-2021-DEA584?logo=rust)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss)

## Fonctionnalites

- **Catalogue live** : 6000+ mods depuis l&apos;API officielle, recharges a la demande
- **Recherche fuzzy** instantanee, filtres par cote / categorie / version du jeu
- **Liste virtualisee** (`@tanstack/react-virtual`) : pas de lag meme avec tous les mods affiches
- **Resolution automatique des dependances** : extrait `modinfo.json` du ZIP en streaming, ajoute les deps recursivement
- **Detection d&apos;incompatibilites** : doublons, versions de jeu, regles manuelles
- **Installation directe** dans `%APPDATA%\\VintagestoryData\\Mods` (ou ton dossier custom)
- **Profils multiples** : sauvegarde plusieurs modpacks (Vanilla+, Tech, Magie...), chacun avec son dossier dedie si tu veux
- **Scan des mods deja installes** : voir ce que tu as deja, deduire les versions
- **Progression de telechargement** en temps reel, annulation possible
- **Export** : JSON, scripts `.bat`/`.ps1`/`.sh`, liste de liens
- **Hors-ligne** : une fois les details des mods en cache, ca fonctionne sans connexion (pour les mods deja consultes)
- **Theme sombre** par defaut, animations fluides (Framer Motion)
- **Petit binaire** : ~10 MB grace a Tauri 2 + WebView native

## Pre-requis

### Pour utiliser l&apos;application

Rien. Telecharge le binaire pour ton OS depuis Releases et lance-le.

### Pour developper / compiler

- **Node.js 20+** ([nodejs.org](https://nodejs.org/))
- **Rust toolchain** ([rustup.rs](https://rustup.rs/))
- **Tauri prerequisites** par OS : [tauri.app/start/prerequisites](https://tauri.app/start/prerequisites/)
  - Windows : Microsoft C++ Build Tools + WebView2 (deja la sur Windows 10+)
  - Linux : `libwebkit2gtk-4.1-dev`, `libssl-dev`, `build-essential`, etc.
  - macOS : Xcode Command Line Tools

## Demarrage en developpement

```bash
npm install
npm run tauri:dev          # ouvre la fenetre desktop avec HMR
```

## Build de production

```bash
npm run tauri:build
# produit src-tauri/target/release/bundle/{msi,deb,dmg,...}/VintagePack...
```

## Tests

```bash
npm test            # vitest en mode watch
npm run test:run    # une passe
npm run test:coverage
```

La suite couvre la logique métier :

- `lib/format` — formatCount, version parsing/sorting, URL builders
- `lib/filters` — fuzzy search, side / tags / gameVersion / sort
- `lib/modpack` — diagnose (deps, incompat, conflits version, doublons), resolveDependencies (transitif)
- `lib/export` — round-trip JSON v1
- `store/modpackStore` — has, remove, pin, setEntryRelease, load, clear

> **Tests Rust** : non disponibles sur le toolchain `x86_64-pc-windows-gnu` à cause d&apos;une erreur de chargement WebView2 dans les test binaries. Sur Linux/macOS et sur Windows-MSVC ils tourneraient (`cargo test` dans `src-tauri/`). La logique pure (parser modinfo, sanitize filenames) est suffisamment simple pour être testable manuellement via `npm run tauri:dev`.

## Architecture

```
src-tauri/           Backend Rust (Tauri 2)
  src/
    lib.rs           Enregistre les commands Tauri
    state.rs         Etat partage (reqwest client, flag d&apos;annulation)
    error.rs         Type d&apos;erreur serialisable vers le front
    api.rs           Proxy vers mods.vintagestory.at (search, details)
    modinfo.rs       Extraction de modinfo.json depuis un ZIP (memoire ou disque)
                     + cache par releaseid (dans dirs::data_local_dir)
    install.rs       Telechargement parallele avec progression, prune, scan
    paths.rs         Detection du dossier mods par OS, file picker
    profile.rs       Sauvegarde/chargement des profils JSON dans config_dir
  capabilities/      Permissions Tauri (fs, dialog, shell, opener)
  tauri.conf.json    Config bundling, fenetres, plugins

src/                 Front React + TypeScript
  components/        Header, Sidebar, ModBrowser, ModCard, ModpackPanel,
                     ModDetailsModal, SettingsModal, InstallProgressModal
  lib/
    queries.ts       Hooks TanStack Query
    tauri.ts         Wrapper invoke() typed
    packActions.ts   Logique async d&apos;ajout au pack + resolution deps
    modpack.ts       Diagnostic (deps manquantes, incompat, conflits version)
    filters.ts       Fuse.js fuzzy + filtres
    export.ts        Generation .bat/.ps1/.sh/.json
  store/             modpackStore, uiStore, settingsStore (Zustand + persist)
  data/incompatibilities.json   Regles manuelles (PR welcomes)
```

## Comment ca marche

### Resolution des dependances

1. L&apos;utilisateur clique &laquo; Ajouter &raquo; sur un mod
2. Tauri appelle `/api/mod/:id` pour recuperer les releases
3. Le mod est ajoute au pack avec le `latest` release
4. En parallele, Tauri telecharge le ZIP du release, extrait `modinfo.json`,
   parse les `dependencies`
5. Pour chaque dependance trouvee, on cherche le mod correspondant dans le
   catalogue et on l&apos;ajoute recursivement (marque `dep`)
6. Cache aggressif par `releaseid` dans le dossier local de l&apos;app

### Installation

1. Pour chaque mod du pack, telechargement streame avec emission d&apos;evenements
   `install:event` (progress, item-done, etc.)
2. Ecriture atomique : `.zip.part` puis `rename` final
3. Option `prune` : retire les zips du dossier qui ne sont pas dans le pack
4. Option `overwrite` : remplace si meme nom de fichier

### Incompatibilites

- **Automatique** : meme `modidstr` deux fois (apres resolution), version
  de jeu incompatible avec les releases du pack
- **Manuelle** : `src/data/incompatibilities.json` (bundle dans l&apos;app),
  permet de declarer des conflits connus de la communaute

## Pourquoi Tauri ?

- Pas de probleme CORS : Rust fait les appels HTTP, pas le navigateur
- Pas besoin d&apos;Electron (~200 MB) — un binaire ~10 MB
- Acces filesystem natif : install directe dans le dossier mods
- Memoire faible : utilise la WebView du systeme (WebView2 / WebKit)
- Streaming des downloads avec emission d&apos;evenements vers le front

## Licence

MIT
