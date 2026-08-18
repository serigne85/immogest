import { addMonths } from "date-fns";
import { db } from "@/server/db";
import { TypeMandat, TypeTransaction, StatutMandat } from "@prisma/client";

/**
 * Service Mandat — implémente les contraintes du registre des mandats (loi Hoguet).
 *
 * Ce fichier sert aussi d'exemple de référence pour les autres services :
 * logique métier pure, aucune dépendance à Next.js, testable en isolation.
 */

export class MandatExclusifExistantError extends Error {
  constructor(bienId: string) {
    super(`Un mandat exclusif actif existe déjà pour le bien ${bienId}`);
    this.name = "MandatExclusifExistantError";
  }
}

export class MandatIntrouvableError extends Error {
  constructor(id: string) {
    super(`Mandat ${id} introuvable`);
    this.name = "MandatIntrouvableError";
  }
}

interface CreerMandatInput {
  agenceId: string;
  bienId: string;
  mandantId: string;
  negociateurId?: string;
  type: TypeMandat;
  transaction: TypeTransaction;
  dateSignature: Date;
  dateDebut: Date;
  dureeMois: number;
  prixMandat: number; // centimes
  honorairesMontant: number; // centimes
  honorairesTauxBps?: number;
}

/**
 * Crée un mandat et lui attribue son numéro de registre.
 *
 * Le numéro doit être séquentiel et sans trou : on incrémente un compteur porté
 * par l'agence à l'intérieur de la même transaction que la création du mandat.
 * Utiliser un `count()` ou un `max()` sur la table Mandat serait incorrect —
 * deux créations concurrentes liraient la même valeur et produiraient un doublon.
 */
export async function creerMandat(input: CreerMandatInput) {
  return db.$transaction(async (tx) => {
    // Un seul mandat exclusif actif par bien.
    if (input.type === TypeMandat.EXCLUSIF) {
      const conflit = await tx.mandat.findFirst({
        where: {
          bienId: input.bienId,
          statut: StatutMandat.ACTIF,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (conflit) throw new MandatExclusifExistantError(input.bienId);
    }

    // Incrément atomique du compteur de l'agence.
    const agence = await tx.agence.update({
      where: { id: input.agenceId },
      data: { compteurMandat: { increment: 1 } },
      select: { compteurMandat: true },
    });

    const dateFin = addMonths(input.dateDebut, input.dureeMois);

    // Les mandats exclusifs comportent une période d'irrévocabilité de 3 mois.
    const dateFinIrrevocabilite =
      input.type === TypeMandat.EXCLUSIF ? addMonths(input.dateDebut, 3) : null;

    return tx.mandat.create({
      data: {
        numeroRegistre: agence.compteurMandat,
        agenceId: input.agenceId,
        bienId: input.bienId,
        mandantId: input.mandantId,
        negociateurId: input.negociateurId,
        type: input.type,
        transaction: input.transaction,
        statut: StatutMandat.ACTIF,
        dateSignature: input.dateSignature,
        dateDebut: input.dateDebut,
        dureeMois: input.dureeMois,
        dateFin,
        dateFinIrrevocabilite,
        prixMandat: input.prixMandat,
        honorairesMontant: input.honorairesMontant,
        honorairesTauxBps: input.honorairesTauxBps,
      },
    });
  });
}

/**
 * Résilie un mandat. Un mandat n'est JAMAIS supprimé : son numéro de registre
 * doit rester traçable en cas de contrôle.
 */
export async function resilierMandat(mandatId: string, motif: string) {
  const mandat = await db.mandat.findUnique({ where: { id: mandatId } });
  if (!mandat) throw new MandatIntrouvableError(mandatId);

  return db.mandat.update({
    where: { id: mandatId },
    data: {
      statut: StatutMandat.RESILIE,
      motifResiliation: motif,
      dateResiliation: new Date(),
    },
  });
}

/** Un bien ne peut être publié en annonce que s'il porte un mandat actif non expiré. */
export async function bienPeutEtrePublie(bienId: string): Promise<boolean> {
  const mandat = await db.mandat.findFirst({
    where: {
      bienId,
      statut: StatutMandat.ACTIF,
      dateFin: { gte: new Date() },
      deletedAt: null,
    },
    select: { id: true },
  });
  return mandat !== null;
}

/** Bascule en EXPIRE les mandats dont la date de fin est dépassée (tâche planifiée). */
export async function expirerMandatsEchus() {
  const { count } = await db.mandat.updateMany({
    where: {
      statut: StatutMandat.ACTIF,
      dateFin: { lt: new Date() },
    },
    data: { statut: StatutMandat.EXPIRE },
  });
  return count;
}
