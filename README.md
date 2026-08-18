# ImmoGest

Application de gestion d'agence immobilière — CRM, biens & annonces, mandats, locations.

Next.js 15 · TypeScript · Prisma · PostgreSQL

---

## Installation sous Windows

### 1. Node.js

Installe la version **LTS** depuis [nodejs.org](https://nodejs.org). Coche
« Add to PATH » pendant l'installation. Ouvre ensuite un **nouveau** terminal
(PowerShell) et vérifie :

```powershell
node -v
npm -v
```

Si `node` n'est pas reconnu, c'est presque toujours que le terminal a été ouvert
avant l'installation — ferme-le et relance.

### 2. Git

Installe [Git for Windows](https://git-scm.com/download/win). Pendant l'installation,
laisse l'option de fin de ligne sur « Checkout as-is, commit Unix-style » pour éviter
les diffs parasites entre Windows et le dépôt.

```powershell
git --version
git config --global user.name "Ton Nom"
git config --global user.email "toi@exemple.fr"
```

### 3. pnpm

```powershell
npm install -g pnpm
pnpm -v
```

Si PowerShell bloque le script, exécute une fois :
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

### 4. Docker Desktop (pour PostgreSQL)

Installe [Docker Desktop](https://www.docker.com/products/docker-desktop/). Il
requiert **WSL 2** ; l'installateur propose de l'activer. Après installation,
redémarre le poste, lance Docker Desktop et attends que l'icône passe au vert.

```powershell
docker --version
```

> Alternative si tu préfères éviter Docker : installe
> [PostgreSQL pour Windows](https://www.postgresql.org/download/windows/), crée une
> base `immogest`, et adapte `DATABASE_URL` dans `.env`.

### 5. VS Code

Installe [VS Code](https://code.visualstudio.com) puis les extensions :
`Prisma`, `ESLint`, `Prettier`, `Tailwind CSS IntelliSense`.

### 6. Claude Code

```powershell
npm install -g @anthropic-ai/claude-code
```

Puis, depuis le dossier du projet :

```powershell
claude
```

Il lira automatiquement `CLAUDE.md` au démarrage. Pour la procédure d'installation
officielle et à jour (prérequis, alternatives d'installation, configuration) :
https://docs.claude.com/en/docs/claude-code/overview

---

## Mise en route du projet

```powershell
# 1. Dépendances
pnpm install

# 2. Variables d'environnement
Copy-Item .env.example .env

# 3. Générer le secret d'authentification et le coller dans .env (AUTH_SECRET)
npx auth secret

# 4. Base de données
pnpm db:up

# 5. Première migration
pnpm db:migrate --name init

# 6. Lancer
pnpm dev
```

L'application est disponible sur http://localhost:3000
Explorateur de base : `pnpm db:studio`

---

## Vérifications avant commit

```powershell
pnpm typecheck
pnpm lint
pnpm test
```

---

## Documentation

- [`CLAUDE.md`](./CLAUDE.md) — contexte projet et conventions (lu par Claude Code)
- [`docs/architecture.md`](./docs/architecture.md) — flux de données et points de vigilance
- [`docs/roadmap.md`](./docs/roadmap.md) — feuille de route

---

## Avertissement

Les règles métier implémentées (registre des mandats, mentions obligatoires des
annonces, conditions d'émission des quittances, révision IRL) reflètent la
réglementation française telle que modélisée dans ce projet. Elles ne constituent
pas un avis juridique. Fais valider le paramétrage par ton conseil ou ta chambre
professionnelle avant mise en production, en particulier sur l'encadrement des
loyers et les obligations liées à la carte professionnelle.
