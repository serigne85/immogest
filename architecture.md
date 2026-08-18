# Architecture

## Flux d'une mutation

```
Composant client
      │  appelle
      ▼
Server Action  (src/server/actions/)
      │  1. vérifie la session
      │  2. valide l'entrée (Zod)
      │  3. délègue
      ▼
Service        (src/server/services/)   ← toute la logique métier vit ici
      │
      ▼
Prisma → PostgreSQL
```

Les services ne connaissent ni Next.js, ni React, ni la notion de requête HTTP.
C'est ce qui les rend testables sans monter de serveur.

## Pourquoi cette séparation

Les règles du domaine immobilier sont réglementaires, pas cosmétiques : numérotation
du registre, exclusivité d'un mandat, conditions d'émission d'une quittance. Si ces
règles vivent dans des composants, elles sont contournables par n'importe quel autre
point d'entrée (import CSV, API, tâche planifiée). Centralisées dans les services,
elles s'appliquent partout.

## Points de vigilance

**Numérotation du registre** — le numéro de mandat vient d'un compteur porté par
`Agence`, incrémenté dans la même transaction que l'insertion. Un `count()` ou un
`max()` produirait des doublons sous concurrence.

**Montants** — entiers de centimes uniquement (`src/lib/money.ts`).

**Dates civiles** — une échéance de bail ou une fin de mandat est une date, pas un
instant. Stocker en UTC et afficher en `Europe/Paris` peut décaler d'un jour selon
l'heure de création. Normaliser à midi UTC pour ces champs.

**Soft-delete** — `Contact`, `Bien`, `Mandat`, `Bail`, `Quittance` ne sont jamais
supprimés physiquement. Penser à filtrer `deletedAt: null` dans toute requête de liste.
