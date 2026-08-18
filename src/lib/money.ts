/**
 * Gestion des montants.
 *
 * Règle du projet : un montant est TOUJOURS un entier de centimes.
 * On n'utilise jamais de nombre à virgule flottante pour de l'argent, car
 * 0.1 + 0.2 !== 0.3 en IEEE 754 — sur un décompte de charges annuelles,
 * l'erreur devient visible et une régularisation fausse est un litige.
 */

/** Convertit un montant saisi en euros vers des centimes. */
export function eurosVersCentimes(euros: number): number {
  return Math.round(euros * 100);
}

/** Convertit des centimes en euros (pour affichage ou export uniquement). */
export function centimesVersEuros(centimes: number): number {
  return centimes / 100;
}

/**
 * Parse une saisie utilisateur française ("1 250,50", "1250.50", "1250 €").
 * Retourne des centimes, ou null si la saisie est invalide.
 */
export function parseMontant(saisie: string): number | null {
  const nettoye = saisie
    .replace(/\s|\u00A0/g, "")
    .replace(/€/g, "")
    .replace(",", ".");
  if (nettoye === "") return null;
  const valeur = Number(nettoye);
  if (!Number.isFinite(valeur)) return null;
  return eurosVersCentimes(valeur);
}

/** Formate des centimes au format monétaire français : "1 250,50 €". */
export function formatMontant(centimes: number, options?: { sansDecimales?: boolean }): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: options?.sansDecimales ? 0 : 2,
    maximumFractionDigits: options?.sansDecimales ? 0 : 2,
  }).format(centimesVersEuros(centimes));
}

/**
 * Applique un taux exprimé en points de base (750 = 7,50 %).
 * Les taux sont stockés en entiers pour la même raison que les montants.
 */
export function appliquerTauxBps(montantCentimes: number, tauxBps: number): number {
  return Math.round((montantCentimes * tauxBps) / 10_000);
}

/**
 * Répartit un montant en n parts égales sans perdre de centime.
 * Les centimes restants sont distribués sur les premières parts.
 */
export function repartir(montantCentimes: number, nbParts: number): number[] {
  if (nbParts <= 0) throw new Error("nbParts doit être strictement positif");
  const base = Math.floor(montantCentimes / nbParts);
  const reste = montantCentimes - base * nbParts;
  return Array.from({ length: nbParts }, (_, i) => base + (i < reste ? 1 : 0));
}
