# CLAUDE.md

Ce fichier donne le contexte du projet à Claude Code. Il est lu automatiquement au
démarrage de chaque session. Garde-le court, factuel et à jour : c'est de la mémoire
partagée, pas de la documentation exhaustive.

---

## 1. Le projet

**ImmoGest** — application de gestion pour agence immobilière (marché français).

Quatre modules en V1 :

| Module | Périmètre |
|---|---|
| **CRM** | Prospects, acquéreurs, vendeurs, propriétaires, locataires. Historique des interactions, rapprochement automatique acquéreur ↔ bien. |
| **Biens & annonces** | Fiche bien complète, médias, diffusion multi-portails, gestion des visites et des offres. |
| **Mandats & contrats** | Registre des mandats numéroté, mandats simple / exclusif / semi-exclusif, avenants, compromis. |
| **Locations & quittances** | Baux, appels de loyer, encaissements, quittances, régularisation de charges, révision IRL. |

**Utilisateurs** : négociateurs, gestionnaire locatif, directeur d'agence.
Multi-agences dès la conception (chaque entité est rattachée à une `Agence`).

---

## 2. Stack

- **Next.js 15** — App Router, Server Components par défaut, Server Actions pour les mutations
- **TypeScript** en mode `strict`
- **PostgreSQL 16** + **Prisma** (ORM et migrations)
- **Tailwind CSS** + **shadcn/ui**
- **Auth.js (NextAuth v5)** — session par cookie, provider credentials
- **Zod** — validation partagée client/serveur
- **Vitest** (unitaire) + **Playwright** (e2e)
- **pnpm** comme gestionnaire de paquets

---

## 3. Commandes

```bash
pnpm dev                # serveur de dev (port 3000)
pnpm build              # build de production
pnpm lint               # ESLint
pnpm typecheck          # tsc --noEmit
pnpm test               # Vitest
pnpm test:e2e           # Playwright

pnpm db:up              # démarre PostgreSQL via Docker
pnpm db:migrate         # applique une migration en dev
pnpm db:studio          # explorateur Prisma
pnpm db:seed            # jeu de données de démo
```

Avant de considérer une tâche comme terminée : `pnpm typecheck && pnpm lint && pnpm test`.

---

## 4. Structure

```
src/
├── app/                    # routes App Router
│   ├── (auth)/             # login, mot de passe oublié — non authentifié
│   └── (app)/              # application — protégée par middleware
│       ├── biens/
│       ├── contacts/
│       ├── mandats/
│       └── locations/
├── components/
│   ├── ui/                 # primitives shadcn — ne pas modifier à la main
│   └── <domaine>/          # composants métier
├── server/
│   ├── actions/            # Server Actions (une par domaine)
│   ├── services/           # logique métier pure, testable, sans Next
│   └── db.ts               # singleton PrismaClient
├── lib/                    # utilitaires transverses (dates, formats, IRL)
└── types/                  # types partagés
```

**Règle de dépendance** : `app/` → `server/actions/` → `server/services/` → Prisma.
Jamais de requête Prisma directement dans un composant React.

---

## 5. Conventions de code

- Fichiers en **kebab-case** (`fiche-bien.tsx`), composants en **PascalCase**.
- Server Components par défaut. `"use client"` uniquement si état local, effet ou
  écouteur d'événement est réellement nécessaire.
- Toute mutation passe par une Server Action qui : (1) vérifie la session,
  (2) valide l'entrée avec un schéma Zod, (3) appelle un service, (4) `revalidatePath`.
- Pas de `any`. Si un type est incertain, écris `unknown` et affine.
- Les erreurs métier sont des classes dédiées (`MandatExpireError`), pas des `throw new Error("...")`.
- Commentaires en français, en expliquant le **pourquoi**, jamais le **quoi**.

### Argent et dates

- **Aucun `float` pour un montant.** Les montants sont stockés en **centimes**, en `Int`.
  Les helpers de formatage sont dans `src/lib/money.ts`.
- Les dates sont stockées en UTC et affichées en `Europe/Paris`. Utilise `date-fns` avec
  la locale `fr`. Une date de bail ou de mandat est une date civile, pas un instant :
  attention aux décalages de fuseau sur les échéances.

---

## 6. Contraintes métier à ne jamais contourner

Ce domaine est réglementé. Ces règles ne sont pas des préférences de style.

1. **Registre des mandats (loi Hoguet)** — chaque mandat reçoit un numéro
   **séquentiel, continu et immuable** par agence. Un mandat n'est jamais supprimé,
   seulement résilié. Ne jamais réutiliser ni renuméroter.
2. **Mandat obligatoire** — aucun bien ne peut être publié en annonce sans mandat actif.
   La contrainte est vérifiée côté service, pas seulement côté UI.
3. **Mandat exclusif** — un seul mandat actif par bien. Vérification transactionnelle.
4. **Mentions légales des annonces** — prix, honoraires (montant + charge vendeur ou
   acquéreur), DPE et GES sont obligatoires à la publication. Une annonce incomplète
   ne doit pas partir vers un portail.
5. **Quittance** — n'est émise qu'après encaissement effectif et intégral. Un loyer
   partiellement payé donne lieu à un reçu, jamais à une quittance.
6. **Révision de loyer** — indexée sur l'IRL INSEE du trimestre de référence inscrit
   au bail. L'indice n'est jamais calculé, il est saisi ou importé.
7. **Encadrement des loyers** — actif selon la commune. Le champ existe en base même
   si l'UI ne l'expose pas encore.
8. **RGPD** — les données de prospects sont purgées après 3 ans sans interaction.
   Toute suppression de contact est un soft-delete tracé.

---

## 7. Base de données

`prisma/schema.prisma` fait foi. Points d'attention :

- `Bien.reference` et `Mandat.numeroRegistre` sont uniques **par agence**, pas globalement.
- Les suppressions sont logiques (`deletedAt`). Aucun `delete` physique sur
  `Contact`, `Bien`, `Mandat`, `Bail`, `Quittance`.
- Après modification du schéma : `pnpm db:migrate` puis vérifier que le seed passe.
- Ne jamais éditer un fichier de migration déjà appliqué.

---

## 8. Ce que Claude ne doit pas faire

- Ne pas lancer `prisma migrate reset` ni `db push` sans demander — perte de données.
- Ne pas committer. Propose le message, laisse l'humain valider.
- Ne pas modifier `src/components/ui/**` à la main (généré par shadcn).
- Ne pas ajouter de dépendance sans le signaler explicitement.
- Ne pas inventer de valeur d'indice IRL, de barème de DPE ou de texte légal.
  En cas de doute sur une règle réglementaire : le dire, et demander.
- Ne pas écrire de secret en dur. Tout passe par `.env`, documenté dans `.env.example`.

---

## 9. État d'avancement

- [x] Environnement, schéma Prisma, authentification
- [ ] Module Contacts / CRM
- [ ] Module Biens & médias
- [ ] Module Mandats + registre
- [ ] Module Locations & quittances
- [ ] Diffusion portails
