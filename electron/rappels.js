// Rappels d'encouragement (D-65) : une notification du système à l'heure choisie, si tu n'as pas
// encore révisé ce jour-là. Ils arrivent tant que l'appli tourne, fenêtre ouverte ou en arrière-plan.

export const FREQUENCES = { quotidien: 1, '2jours': 2, hebdo: 7 }
export const RAPPELS_DEFAUT = {
  actif: false,
  frequence: 'quotidien',
  heure: '18:30',
  siPause: true,
  arrierePlan: true,
  demarrage: false,
}

const jourLocal = d => {
  const x = new Date(d)
  return new Date(x.getFullYear(), x.getMonth(), x.getDate())
}
/** Jours de calendrier entre deux dates, à l'heure locale. */
export const joursEntre = (a, b) => Math.round((jourLocal(b) - jourLocal(a)) / 86400000)

export function normaliserRappels(r = {}) {
  const x = { ...RAPPELS_DEFAUT, ...r }
  if (!FREQUENCES[x.frequence]) x.frequence = RAPPELS_DEFAUT.frequence
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.heure)) x.heure = RAPPELS_DEFAUT.heure
  for (const k of ['actif', 'siPause', 'arrierePlan', 'demarrage']) x[k] = Boolean(x[k])
  return x
}

/** Faut-il envoyer un rappel maintenant ? */
export function rappelDu({ reglages, dernierEnvoi, derniereSession, maintenant = new Date() }) {
  const r = normaliserRappels(reglages)
  if (!r.actif) return false
  const [h, m] = r.heure.split(':').map(Number)
  const heureDuJour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate(), h, m)
  if (maintenant < heureDuJour) return false
  if (dernierEnvoi && joursEntre(dernierEnvoi, maintenant) < FREQUENCES[r.frequence]) return false
  if (r.siPause && derniereSession && joursEntre(derniereSession, maintenant) === 0) return false
  return true
}

const choisir = (liste, graine) => liste[Math.abs(graine) % liste.length]

/** Message selon ta progression : première session, rythme tenu, petite pause ou longue pause. */
export function messageRappel(progression, maintenant = new Date()) {
  const sessions = progression?.sessions || []
  const graine = maintenant.getDate() + maintenant.getMonth() * 31
  const xp = progression?.xp_total || 0
  if (!sessions.length)
    return {
      titre: 'Ta première session t’attend',
      texte: choisir(
        [
          'Dix minutes suffisent pour poser la première pierre. On y va ?',
          'Une leçon courte et un petit quiz : c’est tout ce qu’il faut pour démarrer.',
        ],
        graine,
      ),
    }
  const derniere = sessions.reduce((a, s) => (s.date > a ? s.date : a), sessions[0].date)
  const jours = joursEntre(derniere, maintenant)
  if (jours <= 1)
    return {
      titre: choisir(['On garde le rythme ?', 'Belle régularité !', 'Ta série continue'], graine),
      texte: choisir(
        [
          `Tu en es à ${xp} XP. Une révision rapide pour ancrer ce que tu as vu ?`,
          'Un peu chaque jour, c’est comme ça qu’on retient. Quelques questions ce soir ?',
          'Tu avances bien. Cinq minutes de révision et la journée compte.',
        ],
        graine,
      ),
    }
  if (jours <= 3)
    return {
      titre: `Ça fait ${jours} jours`,
      texte: choisir(
        [
          'Une révision rapide de cinq minutes suffit pour ne rien oublier.',
          'Tes notions t’attendent. Un petit quiz pour les réveiller ?',
        ],
        graine,
      ),
    }
  return {
    titre: 'On reprend en douceur ?',
    texte: choisir(
      [
        `Ça fait ${jours} jours. Pas de pression : une seule étape suffit pour relancer la machine.`,
        `Tes ${xp} XP sont toujours là. Une petite session pour reprendre le fil ?`,
      ],
      graine,
    ),
  }
}
