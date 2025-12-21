# VintagePack

Createur de modpacks pour Vintage Story - Une application web moderne permettant de parcourir, selectionner et telecharger des mods depuis le ModDB de Vintage Story.

**Demo en ligne : [vintagepack.vercel.app](https://vintagepack.vercel.app)**

![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript) ![Tailwind](https://img.shields.io/badge/Tailwind-4.1-06B6D4?logo=tailwindcss) ![Vitest](https://img.shields.io/badge/Tests-63%20passing-6E9F18?logo=vitest) ![Vercel](https://img.shields.io/badge/Deployed-Vercel-000000?logo=vercel)

## Fonctionnalites

- **Parcourir les mods** - Explorez plus de 4700 mods depuis l'API VSModDB
- **Recherche avancee** - Filtrez par nom, categorie, version du jeu, cote (client/serveur)
- **Tri flexible** - Par telechargements, date, tendances, popularite
- **Creation de modpack** - Selectionnez vos mods et gerez votre modpack
- **Export/Import JSON** - Sauvegardez et partagez vos modpacks
- **Telechargement** - Exportez en ZIP ou generez des scripts Bash/Batch
- **Mode sombre** - Interface adaptee a vos preferences
- **Responsive** - Fonctionne sur desktop et mobile

## Technologies

| Categorie | Technologies |
|-----------|-------------|
| **Frontend** | React 19, TypeScript, Tailwind CSS 4 |
| **State** | Zustand (store persistant) |
| **Build** | Vite 7 |
| **Tests** | Vitest, Testing Library |
| **Icons** | Lucide React |
| **Utils** | JSZip, FileSaver, DOMPurify |
| **Deploy** | Vercel |

## Architecture

```
src/
├── components/          # Composants React
│   ├── ModCard.tsx          # Carte de mod
│   ├── ModDetailsModal.tsx  # Modal details du mod
│   ├── ModpackSidebar.tsx   # Barre laterale modpack
│   ├── SearchFilters.tsx    # Filtres de recherche
│   ├── Pagination.tsx       # Navigation pages
│   └── ConfirmModal.tsx     # Modal de confirmation
├── contexts/            # Contextes React
│   ├── ThemeContext.tsx     # Theme clair/sombre
│   ├── ToastContext.tsx     # Notifications toast
│   └── AppDataContext.tsx   # Donnees globales (versions, tags)
├── hooks/               # Hooks personnalises
│   ├── useModSearch.ts      # Recherche et filtrage
│   ├── useModpack.ts        # Gestion du modpack
│   └── useModpackDownload.ts # Telechargement
├── services/            # Services
│   ├── api.ts               # Client API VSModDB
│   └── download/            # Strategies de telechargement
├── store/               # State management
│   └── modpackStore.ts      # Store Zustand persistant
├── types/               # Types TypeScript
│   ├── mod.ts               # Types des mods
│   └── result.ts            # Type Result<T,E>
├── constants/           # Constantes
│   └── index.ts             # Configuration API
└── test/                # Infrastructure de test
    ├── setup.ts             # Configuration Vitest
    ├── test-utils.tsx       # Utilitaires de test
    └── factories.ts         # Factories de donnees
```

## Design Patterns

- **Factory Pattern** - Creation de fixtures de test (`factories.ts`)
- **Strategy Pattern** - Strategies de telechargement (ZIP, Scripts, Liens)
- **Repository Pattern** - Service API avec abstraction
- **Result Pattern** - Gestion d'erreurs type-safe (`Result<T,E>`)
- **Decorator Pattern** - Wrapper de providers pour tests
- **Observer Pattern** - Store Zustand reactif

## Installation

```bash
# Cloner le repository
git clone https://github.com/votre-username/vintagepack.git
cd vintagepack

# Installer les dependances
npm install

# Lancer en developpement
npm run dev
```

## Scripts

| Commande | Description |
|----------|-------------|
| `npm run dev` | Lancer le serveur de developpement |
| `npm run build` | Build de production |
| `npm run preview` | Preview du build |
| `npm run lint` | Linter ESLint |
| `npm test` | Tests en mode watch |
| `npm run test:run` | Executer tous les tests |
| `npm run test:coverage` | Tests avec couverture |

## Tests

Le projet inclut 63 tests unitaires couvrant :

- **Store** - 19 tests (modpackStore)
- **Services** - 12 tests (API) + 10 tests (Download)
- **Hooks** - 7 tests (useModpack)
- **Components** - 15 tests (ConfirmModal)

```bash
# Lancer les tests
npm run test:run

# Avec couverture
npm run test:coverage
```

## API

L'application utilise l'API VSModDB via un proxy Vercel pour eviter les problemes CORS :

| Endpoint | Description |
|----------|-------------|
| `/api/mods` | Liste des mods avec pagination et filtres |
| `/api/mod/:id` | Details d'un mod specifique |
| `/api/download` | Proxy de telechargement des fichiers |

## Deploiement

Le projet est deploye automatiquement sur Vercel :

```bash
# Deployer sur Vercel
vercel --prod
```

**URL de production** : [vintagepack.vercel.app](https://vintagepack.vercel.app)

## Structure du Modpack JSON

```json
{
  "name": "Mon Modpack",
  "description": "Description du modpack",
  "gameVersion": "1.20.0",
  "mods": [
    {
      "modidstr": "primitivesurvival",
      "name": "Primitive Survival",
      "version": "4.0.2",
      "fileid": 66369,
      "filename": "PrimitiveSurvival_4.0.2.zip",
      "side": "both"
    }
  ],
  "created": "2024-01-01T00:00:00.000Z"
}
```

## Contribution

1. Fork le projet
2. Creer une branche (`git checkout -b feature/ma-fonctionnalite`)
3. Commit les changements (`git commit -m 'Ajout de ma fonctionnalite'`)
4. Push la branche (`git push origin feature/ma-fonctionnalite`)
5. Ouvrir une Pull Request

## Licence

MIT

---

Fait avec React et TypeScript pour la communaute Vintage Story.
