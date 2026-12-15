export const NIVEAU_MAX = 50
// Courbe recalibrée (D-58) : toute la banque maîtrisée mène vers le niveau 30, quelques révisions
// complètes vers 40 à 50. Chaque palier coûte moins que l'ancienne courbe (100 × N^1,8) : aucun
// niveau déjà atteint n'est perdu. Le niveau est un compteur d'effort ; le titre dépend de la maîtrise.
export const xpRequis = niveau => Math.round(80 + 0.9 * niveau ** 2)
export function calculerNiveauDepuisXP(xpTotal) {
  let niveau = 1,
    cumule = 0
  while (niveau < NIVEAU_MAX && cumule + xpRequis(niveau) <= xpTotal) {
    cumule += xpRequis(niveau++)
  }
  const xpActuel = xpTotal - cumule
  const xpSuivant = niveau < NIVEAU_MAX ? xpRequis(niveau) : 0
  return {
    niveau,
    xpActuel,
    xpSuivant,
    pourcentage: xpSuivant ? Math.min(100, Math.round((xpActuel / xpSuivant) * 100)) : 100,
  }
}
export function normaliserProgression(prog = {}) {
  const xp = Math.max(0, Number(prog.xp_total) || 0)
  const n = calculerNiveauDepuisXP(xp)
  return {
    sessions: [],
    resultats_par_question: {},
    stats_par_sous_module: {},
    ...prog,
    xp_total: xp,
    niveau: n.niveau,
    xp_niveau_actuel: n.xpActuel,
    xp_pour_niveau_suivant: n.xpSuivant,
  }
}
// --- Gains d'XP (D-58) ---
/** XP d'une première bonne réponse selon la difficulté ; une question déjà tentée rapporte la moitié. */
export const XP_PAR_DIFFICULTE = { debutant: 10, intermediaire: 15, avance: 20 }
/** En dessous de cette taille, une session ne donne pas de bonus (rejouer 1 erreur ne rapporte plus 50 XP). */
export const TAILLE_MIN_BONUS = 5

export function xpBonneReponse(difficulte, dejaTentee) {
  const base = XP_PAR_DIFFICULTE[difficulte] || XP_PAR_DIFFICULTE.debutant
  return dejaTentee ? Math.round(base / 2) : base
}

/** Bonus proportionnel à la taille de la session : 5 XP par question à 100 %, 2 XP par question à 80 % et plus. */
export function bonusSession(score, total) {
  if (total < TAILLE_MIN_BONUS) return 0
  if (score === total) return 5 * total
  return score / total >= 0.8 ? 2 * total : 0
}

/** Identifiant de module des sessions de révision mélangée : questions de plusieurs modules P1. */
export const REVISION_MELANGEE = 'revision-melangee'

/**
 * Une question est acquise si ta dernière réponse était juste.
 * Ancien historique (sans « derniere ») : on se fie au taux, au moins une réussite sur deux.
 */
export function questionAcquise(r) {
  if (!r || !r.tentatives) return false
  if (r.derniere !== undefined) return r.derniere === true
  return r.reussites / r.tentatives >= 0.5
}

// Une session est identifiée avant son premier envoi : un nouvel envoi ne double jamais les gains.
export function enregistrerSession(previous, session, questions, date = new Date().toISOString()) {
  const prog = normaliserProgression(previous)
  if (!session?.id || typeof session.id !== 'string') throw new Error('Identifiant de session manquant.')
  const existing = prog.sessions.find(s => s.id === session.id)
  if (existing) return { progression: prog, session: existing }
  const answers = session.answers
  if (!Array.isArray(answers) || !answers.length || new Set(answers.map(a => a.questionId)).size !== answers.length) {
    throw new Error('Réponses de session invalides.')
  }
  const resultats = structuredClone(prog.resultats_par_question)
  let score = 0,
    xpReponses = 0
  const melangee = session.module_id === REVISION_MELANGEE
  for (const answer of answers) {
    const q = questions.find(q => q.id === answer.questionId && (melangee || q.module_id === session.module_id))
    if (!q || !q.choix.some(c => c.id === answer.selectedChoice)) throw new Error('Question ou réponse inconnue.')
    const old = resultats[q.id] || { tentatives: 0, reussites: 0 }
    const correct = answer.selectedChoice === q.reponse_correcte
    if (correct) {
      score++
      xpReponses += xpBonneReponse(q.difficulte, old.tentatives > 0)
    }
    // derniere : la dernière réponse était-elle juste ? Sert à reproposer en priorité ce qui a été raté.
    // date : quand elle a été donnée. Une session plus ancienne arrivée d'un autre appareil (synchronisation,
    // D-63) compte dans les tentatives mais ne remplace pas une réponse plus récente.
    const plusRecente = !old.date || date >= old.date
    resultats[q.id] = {
      tentatives: old.tentatives + 1,
      reussites: old.reussites + Number(correct),
      derniere: plusRecente ? correct : old.derniere,
      date: plusRecente ? date : old.date,
    }
  }
  const successRate = Math.round((score / answers.length) * 100)
  const bonusReussite = bonusSession(score, answers.length)
  const bonusDecouverte = melangee || prog.sessions.some(s => s.module_id === session.module_id) ? 0 : 30
  const saved = {
    id: session.id,
    date,
    module_id: session.module_id,
    score,
    total: answers.length,
    duree_secondes: Math.max(1, Math.round(Number(session.duree_secondes) || 1)),
    xp_gagne: xpReponses + bonusReussite + bonusDecouverte,
    xp_reponses: xpReponses,
    bonus_reussite: bonusReussite,
    bonus_decouverte: bonusDecouverte,
    successRate,
    // Réponses brutes : permettent de rejouer la session sur un autre appareil.
    answers: answers.map(a => ({ questionId: a.questionId, selectedChoice: a.selectedChoice })),
  }
  const stats = structuredClone(prog.stats_par_sous_module)
  const touched = new Set(answers.map(a => questions.find(q => q.id === a.questionId).sous_module_id))
  for (const id of touched) {
    const totals = questions
      .filter(q => q.sous_module_id === id)
      .reduce(
        (acc, q) => {
          const r = resultats[q.id]
          return { tentatives: acc.tentatives + (r?.tentatives || 0), reussites: acc.reussites + (r?.reussites || 0) }
        },
        { tentatives: 0, reussites: 0 },
      )
    const avant = stats[id]?.dernier_passage
    stats[id] = {
      ...totals,
      taux_reussite: totals.reussites / totals.tentatives,
      dernier_passage: avant && avant > date ? avant : date,
    }
  }
  return {
    session: saved,
    progression: normaliserProgression({
      ...prog,
      xp_total: prog.xp_total + saved.xp_gagne,
      sessions: [...prog.sessions, saved].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
      resultats_par_question: resultats,
      stats_par_sous_module: stats,
    }),
  }
}

// --- Synchronisation avec le téléphone (D-63) ---
// Le PC fait référence. Le téléphone garde ses sessions en attente et les envoie ; le PC les rejoue
// avec leur date d'origine. Rejouer deux fois la même session ne change rien (identifiant).

/** Date ISO valide et pas dans le futur (horloge du téléphone décalée), sinon maintenant. */
export function dateDeSession(valeur, maintenant = new Date()) {
  const d = new Date(valeur)
  if (Number.isNaN(d.getTime()) || d.getTime() > maintenant.getTime() + 5 * 60 * 1000) return maintenant.toISOString()
  return d.toISOString()
}

/**
 * Intègre des sessions venues d'un autre appareil, de la plus ancienne à la plus récente.
 * @returns {{ progression: object, acceptees: string[], refusees: { id: string, erreur: string }[] }}
 */
export function integrerSessions(progression, sessions, questions, maintenant = new Date()) {
  let prog = normaliserProgression(progression)
  const acceptees = []
  const refusees = []
  const triees = [...(Array.isArray(sessions) ? sessions : [])].sort((a, b) =>
    dateDeSession(a?.date, maintenant) < dateDeSession(b?.date, maintenant) ? -1 : 1,
  )
  for (const s of triees) {
    try {
      prog = enregistrerSession(prog, s, questions, dateDeSession(s?.date, maintenant)).progression
      acceptees.push(s.id)
    } catch (e) {
      refusees.push({ id: s?.id, erreur: e.message })
    }
  }
  return { progression: prog, acceptees, refusees }
}
