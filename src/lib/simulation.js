// Simulateur « En combien de temps ? » (D-64) : temps de travail restant pour atteindre un repère
// sur un poste, à partir de ta progression et du contenu réel. C'est une estimation, réglable.
import { questionAcquise } from '../../shared/progression.js'

export const OBJECTIFS = [
  { id: 'bases', seuil: 0.4, libelle: 'Bases posées' },
  { id: 'prete', seuil: 0.7, libelle: 'Je peux postuler' },
  { id: 'solide', seuil: 0.9, libelle: 'Profil solide' },
]
export const RYTHMES = [
  { id: 'vite', facteur: 1.6, libelle: 'Je retiens vite' },
  { id: 'normal', facteur: 2.2, libelle: 'Normal' },
  { id: 'repeter', facteur: 3, libelle: 'J’ai besoin de répéter' },
]
export const REGLAGES_DEFAUT = {
  heures: 5,
  objectif: 'prete',
  rythme: 'normal',
  ressources: 60,
  labs: 90,
  projets: 1,
  apprecies: false,
}
export const HEURES_PAR_PROJET = 20
const MOTS_PAR_MINUTE = 180
const MINUTES_PAR_EXERCICE = 6
const MINUTES_PAR_REPONSE = 1
const REVISIONS = 1.15

export const PARTS = [
  { id: 'lecon', libelle: 'Leçons' },
  { id: 'quiz', libelle: 'Quiz' },
  { id: 'ressources', libelle: 'Vidéos et cours' },
  { id: 'labs', libelle: 'Labs' },
  { id: 'projets', libelle: 'Projets' },
]

const mots = x =>
  typeof x === 'string'
    ? x.split(/\s+/).filter(Boolean).length
    : Array.isArray(x)
      ? x.reduce((s, v) => s + mots(v), 0)
      : x && typeof x === 'object'
        ? Object.values(x).reduce((s, v) => s + mots(v), 0)
        : 0

/** Minutes de lecture de la leçon et de ses exercices « À toi de reproduire ». */
export function minutesLecon(comprendre) {
  if (!comprendre) return 0
  const { a_reproduire: repro = [], ...reste } = comprendre
  return mots(reste) / MOTS_PAR_MINUTE + repro.length * MINUTES_PAR_EXERCICE
}

/** Temps restant d'une étape, en minutes, par activité. */
export function tempsEtape({ sousModule, questions, resultats, lue, reglages }) {
  const seuil = (OBJECTIFS.find(o => o.id === reglages.objectif) || OBJECTIFS[1]).seuil
  const facteur = (RYTHMES.find(r => r.id === reglages.rythme) || RYTHMES[1]).facteur
  const qs = questions.filter(q => q.sous_module_id === sousModule.id)
  const acquises = qs.filter(q => questionAcquise(resultats[q.id])).length
  const commencee = lue || qs.some(q => resultats[q.id]?.tentatives)
  const restantes = Math.max(0, Math.ceil(seuil * qs.length) - acquises)
  const parts = { lecon: 0, quiz: 0, ressources: 0, labs: 0 }
  if (restantes) {
    const types = new Set((sousModule.ressources || []).map(r => r.type))
    // Une étape déjà commencée : leçon, ressources et lab sont considérés comme faits.
    if (!commencee) {
      parts.lecon = minutesLecon(sousModule.comprendre)
      if (types.has('video') || types.has('cours')) parts.ressources = reglages.ressources
      if (types.has('lab')) parts.labs = reglages.labs
    }
    parts.quiz = restantes * MINUTES_PAR_REPONSE * facteur * REVISIONS
  }
  return { restantes, parts }
}

/**
 * Temps restant pour un poste : heures par activité, total, semaines au rythme choisi et date d'arrivée.
 * @param {{ indispensable: string[], apprecie?: string[] }} poste
 */
export function simulerPoste(
  poste,
  { modules, questions, resultats, comprendreVus = [], reglages, aujourdhui = new Date() },
) {
  const parId = new Map()
  for (const m of modules) for (const sm of m.sous_modules) parId.set(sm.id, { sousModule: sm, module: m })
  const ids = [...new Set([...poste.indispensable, ...(reglages.apprecies ? poste.apprecie || [] : [])])]
  const minutes = { lecon: 0, quiz: 0, ressources: 0, labs: 0, projets: reglages.projets * HEURES_PAR_PROJET * 60 }
  const parModule = new Map()
  let questionsRestantes = 0
  let etapes = 0
  for (const id of ids) {
    const trouve = parId.get(id)
    if (!trouve) continue
    const t = tempsEtape({
      sousModule: trouve.sousModule,
      questions,
      resultats,
      lue: comprendreVus.includes(id),
      reglages,
    })
    if (!t.restantes) continue
    etapes++
    questionsRestantes += t.restantes
    let total = 0
    for (const [k, v] of Object.entries(t.parts)) {
      minutes[k] += v
      total += v
    }
    parModule.set(trouve.module.label, (parModule.get(trouve.module.label) || 0) + total / 60)
  }
  const heuresParPart = Object.fromEntries(Object.entries(minutes).map(([k, v]) => [k, v / 60]))
  const heures = Object.values(heuresParPart).reduce((s, v) => s + v, 0)
  const semaines = heures / Math.max(0.5, reglages.heures)
  const arrivee = new Date(aujourdhui)
  arrivee.setDate(arrivee.getDate() + Math.ceil(semaines * 7))
  return {
    heures,
    heuresParPart,
    semaines,
    arrivee,
    questionsRestantes,
    etapes,
    parModule: [...parModule.entries()].sort((a, b) => b[1] - a[1]),
  }
}
