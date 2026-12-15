// Version téléphone (D-63) : la page est servie par l'appli PC sur le Wi-Fi. La progression est gardée
// sur le téléphone ; chaque session terminée attend dans une file jusqu'à ce que le PC l'ait reçue.
import { integrerSessions, normaliserProgression } from '../../shared/progression.js'

export const CLE_FILE = 'devops-quiz-sessions-a-envoyer'
export const DELAI_RESEAU_MS = 6000

/** Vrai quand la page vient du serveur Wi-Fi de l'appli PC (balise ajoutée par electron/telephone.js). */
export const estTelephone = () =>
  typeof document !== 'undefined' && document.querySelector('meta[name="ldo-mode"]')?.content === 'telephone'

export function lireFile(stockage = globalThis.localStorage) {
  try {
    const file = JSON.parse(stockage.getItem(CLE_FILE) || '[]')
    return Array.isArray(file) ? file : []
  } catch {
    return []
  }
}
export function ecrireFile(file, stockage = globalThis.localStorage) {
  stockage.setItem(CLE_FILE, JSON.stringify(file))
}

/** Session telle que le PC la rejoue : réponses brutes et date d'origine. */
export const sessionAEnvoyer = s => ({
  id: s.id,
  module_id: s.module_id,
  duree_secondes: s.duree_secondes,
  date: s.date,
  answers: s.answers,
})

/**
 * Après une réponse du PC : sa progression fait foi, puis on rejoue par-dessus ce qui n'est pas encore
 * arrivé. Les sessions traitées (acceptées ou refusées) sortent de la file.
 */
export function apresReponsePC(progressionPC, file, traitees, questions) {
  const restantes = file.filter(s => !traitees.includes(s.id))
  const { progression } = integrerSessions(normaliserProgression(progressionPC), restantes, questions)
  return { progression, file: restantes }
}

async function appel(chemin, options = {}) {
  const controle = new AbortController()
  const minuteur = setTimeout(() => controle.abort(), DELAI_RESEAU_MS)
  try {
    const res = await fetch(chemin, {
      ...options,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controle.signal,
      headers: { 'Content-Type': 'application/json' },
    })
    if (res.status === 401) throw new Error('Le PC ne reconnaît plus ce téléphone : scanne à nouveau le QR code.')
    if (!res.ok) throw new Error('Le PC a répondu ' + res.status)
    return await res.json()
  } finally {
    clearTimeout(minuteur)
  }
}

/** Envoie la file au PC (ou lit sa progression si la file est vide). Lève une erreur si le PC est injoignable. */
export async function echangerAvecPC(file) {
  if (file.length) {
    const r = await appel('./api/sync', { method: 'POST', body: JSON.stringify({ sessions: file }) })
    return { progression: r.progression, traitees: [...r.acceptees, ...r.refusees.map(x => x.id)] }
  }
  const r = await appel('./api/progression')
  return { progression: r.progression, traitees: [] }
}
