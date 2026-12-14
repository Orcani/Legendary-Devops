// Titres et badges (D-59) : ils dépendent de ce que tu maîtrises, pas de l'XP accumulé.
// Le programme vise stagiaire → junior : aucun titre ne promet plus que ce que le contenu vérifie.
import { statsSousModule, questionAcquise } from './stats.js'

export const SEUIL_AVANCE = 0.8

export const RANGS = [
  { id: 'stagiaire', titre: 'Stagiaire DevOps', emoji: '🧑‍💻' },
  { id: 'stagiaire-confirme', titre: 'Stagiaire DevOps confirmé·e', emoji: '🌱' },
  { id: 'junior', titre: 'Junior DevOps', emoji: '🔧' },
  { id: 'junior-confirme', titre: 'Junior DevOps confirmé·e', emoji: '🚀' },
  { id: 'legende', titre: 'Légende du DevOps', emoji: '⚡' },
]

/** Étapes (avec questions) regroupées par priorité, avec leur statut. */
function etapesParPriorite(modules, questions, resultats) {
  const parPriorite = { P1: [], P2: [], P3: [] }
  for (const m of modules)
    for (const sm of m.sous_modules) {
      const s = statsSousModule(sm.id, questions, resultats)
      if (!s.nbQuestions) continue
      parPriorite[sm.priorite || m.priorite]?.push(s.statut === 'maitrise')
    }
  const compte = liste => ({ maitrisees: liste.filter(Boolean).length, total: liste.length })
  return { P1: compte(parPriorite.P1), P2: compte(parPriorite.P2), P3: compte(parPriorite.P3) }
}

/** Part des questions avancées acquises (dernière réponse juste) parmi une liste de questions. */
export function partAvanceesAcquises(questions, resultats) {
  const avancees = questions.filter(q => q.difficulte === 'avance')
  if (!avancees.length) return { acquises: 0, total: 0, ratio: 0 }
  const acquises = avancees.filter(q => questionAcquise(resultats[q.id])).length
  return { acquises, total: avancees.length, ratio: acquises / avancees.length }
}

const moitie = n => Math.ceil(n / 2)

/**
 * Rang actuel et ce qui manque pour le suivant.
 * @returns {{ rang, suivant, manque: string|null, etapes }}
 */
export function rangActuel({ modules, questions, resultats }) {
  const e = etapesParPriorite(modules, questions, resultats)
  const p1Faites = e.P1.maitrisees >= e.P1.total
  const p2Faites = e.P2.maitrisees >= e.P2.total
  const toutes = p1Faites && p2Faites && e.P3.maitrisees >= e.P3.total
  const avancees = partAvanceesAcquises(questions, resultats)
  const conditions = [
    true,
    e.P1.total > 0 && e.P1.maitrisees >= moitie(e.P1.total),
    e.P1.total > 0 && p1Faites && e.P2.maitrisees >= moitie(e.P2.total),
    e.P1.total > 0 && p1Faites && p2Faites,
    e.P1.total > 0 && toutes && avancees.ratio >= SEUIL_AVANCE,
  ]
  let i = 0
  while (i + 1 < RANGS.length && conditions[i + 1]) i++
  const manques = [
    null,
    `${e.P1.maitrisees} étapes P1 maîtrisées sur ${moitie(e.P1.total)} nécessaires`,
    p1Faites
      ? `${e.P2.maitrisees} étapes P2 maîtrisées sur ${moitie(e.P2.total)} nécessaires`
      : `${e.P1.maitrisees} étapes P1 maîtrisées sur ${e.P1.total}`,
    `${e.P2.maitrisees} étapes P2 maîtrisées sur ${e.P2.total}`,
    toutes
      ? `${avancees.acquises} questions avancées acquises sur ${Math.ceil(avancees.total * SEUIL_AVANCE)} nécessaires`
      : 'toutes les étapes maîtrisées, puis 80 % des questions avancées',
  ]
  return { rang: RANGS[i], suivant: RANGS[i + 1] || null, manque: manques[i + 1] || null, etapes: e, avancees }
}

/** Nom court d'un module : « Kubernetes — Orchestration et GitOps » → « Kubernetes ». */
export const nomCourt = module => module.label.split(' — ')[0]

/**
 * Badges de branche : « bases » quand toutes les étapes du module sont maîtrisées,
 * « intermédiaire » quand, en plus, 80 % de ses questions avancées sont acquises.
 */
export function badgesBranches({ modules, questions, resultats }) {
  const badges = []
  for (const m of modules) {
    const qs = questions.filter(q => q.module_id === m.id)
    const etapes = m.sous_modules.map(sm => statsSousModule(sm.id, qs, resultats)).filter(s => s.nbQuestions)
    if (!etapes.length || !etapes.every(s => s.statut === 'maitrise')) continue
    const intermediaire = partAvanceesAcquises(qs, resultats).ratio >= SEUIL_AVANCE
    badges.push({
      module: m,
      niveau: intermediaire ? 'intermediaire' : 'bases',
      libelle: nomCourt(m) + (intermediaire ? ' · intermédiaire' : ' · bases'),
    })
  }
  return badges
}
