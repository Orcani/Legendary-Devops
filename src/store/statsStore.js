import { create } from 'zustand'
import { PREFIXE_BROUILLON } from '../lib/brouillons'
import { rangActuel } from '../lib/rangs'
import {
  normaliserProgression,
  enregistrerSession,
  calculerNiveauDepuisXP,
  NIVEAU_MAX,
  xpRequis,
} from '../../shared/progression'
import { apresReponsePC, ecrireFile, echangerAvecPC, estTelephone, lireFile, sessionAEnvoyer } from '../lib/synchro'

export { calculerNiveauDepuisXP, NIVEAU_MAX, xpRequis }

// Les titres dépendent de la maîtrise (D-59) : voir src/lib/rangs.js.
const rangDe = s => rangActuel({ modules: s.modules, questions: s.questions, resultats: s.resultats_par_question }).rang

// Clés du stockage local (préférences et repères de l'interface, propres à l'appareil).
const CLE_THEME = 'devops-quiz-theme'
const CLE_COMPRENDRE = 'devops-quiz-comprendre-vus'
const CLE_INTRO = 'devops-quiz-intro-vue'
const CLE_PROGRESSION_NAVIGATEUR = 'devops-quiz-progression'

const lire = (cle, repli) => {
  try {
    const valeur = JSON.parse(localStorage.getItem(cle))
    return valeur ?? repli
  } catch {
    return repli
  }
}
const ecrire = (cle, valeur) => {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur))
  } catch {
    /* stockage indisponible : la préférence ne sera pas mémorisée */
  }
}

// L'ancienne clé du middleware `persist` (doublon du thème) est retirée.
try {
  localStorage.removeItem('devops-quiz-ui-state')
} catch {
  /* stockage indisponible */
}

// Thème mémorisé, sinon celui du système (mode jour le plus souvent).
function themeInitial() {
  try {
    const memo = localStorage.getItem(CLE_THEME)
    if (memo === 'light' || memo === 'dark') return memo
  } catch {
    /* stockage indisponible */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let loading
let synchroEnCours
const TELEPHONE = estTelephone()
const lireLocale = () => JSON.parse(localStorage.getItem(CLE_PROGRESSION_NAVIGATEUR) || '{}')

const useStatsStore = create((set, get) => ({
  ...normaliserProgression(),
  modules: [],
  questions: [],
  lexique: [],
  objectifs: { socle: [], postes: [] },
  dataLoaded: false,
  dataError: null,
  ready: false,
  progressionError: null,
  theme: themeInitial(),
  // Étapes « Comprendre » déjà ouvertes (ids de sous-modules) et introduction déjà vue.
  comprendre_vus: Array.isArray(lire(CLE_COMPRENDRE, [])) ? lire(CLE_COMPRENDRE, []) : [],
  intro_vue: lire(CLE_INTRO, false) === true,
  // Version téléphone (D-63) : null sur le PC. etat : 'en-cours' | 'ok' | 'hors-ligne'.
  synchro: TELEPHONE ? { etat: 'en-cours', enAttente: lireFile().length, derniere: null, erreur: null } : null,

  loadData: async () => {
    if (get().dataLoaded) return
    if (loading) return loading
    loading = (async () => {
      try {
        let data
        if (window.electronAPI) {
          const result = await window.electronAPI.loadData()
          if (!result.success) throw new Error(result.error)
          data = result.data
        } else {
          const res = await fetch(import.meta.env.BASE_URL + 'data/dataApp.json')
          if (!res.ok) throw new Error('Chargement des questions impossible.')
          data = await res.json()
        }
        if (!Array.isArray(data.modules) || !Array.isArray(data.questions) || !Array.isArray(data.lexique)) {
          throw new Error('Format de contenu invalide.')
        }
        set({ ...data, dataLoaded: true, dataError: null })
      } catch (e) {
        set({ dataError: e.message })
      } finally {
        loading = null
      }
    })()
    return loading
  },

  loadProgression: async () => {
    try {
      const prog = window.electronAPI
        ? await window.electronAPI.getProgression()
        : JSON.parse(localStorage.getItem(CLE_PROGRESSION_NAVIGATEUR) || '{}')
      set({ ...normaliserProgression(prog), ready: true, progressionError: null })
      if (TELEPHONE) void get().synchroniser()
    } catch (e) {
      set({ ready: false, progressionError: 'Lecture de la progression impossible : ' + e.message })
    }
  },

  saveSession: async session => {
    try {
      if (!get().ready) throw new Error('La progression doit être chargée avant de sauvegarder.')
      const niveauAvant = get().niveau
      const rangAvant = rangDe(get())
      let result
      if (window.electronAPI) {
        result = await window.electronAPI.saveSession(session)
        if (!result.success) throw new Error(result.error)
      } else {
        const previous = lireLocale()
        result = { success: true, ...enregistrerSession(previous, session, get().questions) }
        localStorage.setItem(CLE_PROGRESSION_NAVIGATEUR, JSON.stringify(result.progression))
        if (TELEPHONE && !lireFile().some(s => s.id === result.session.id))
          ecrireFile([...lireFile(), sessionAEnvoyer(result.session)])
      }
      set(result.progression)
      if (TELEPHONE) void get().synchroniser()
      return { ...result, niveauAvant, rangAvant, rangApres: rangDe(get()) }
    } catch (e) {
      return { success: false, error: e.message }
    }
  },

  // Téléphone : envoie les sessions en attente au PC et reprend sa progression. Sans Wi-Fi, rien n'est perdu.
  synchroniser: async () => {
    if (!TELEPHONE) return
    if (synchroEnCours) return synchroEnCours
    synchroEnCours = (async () => {
      // Le contenu sert à rejouer les sessions : on l'attend.
      if (!get().dataLoaded) await get().loadData()
      set({ synchro: { ...get().synchro, etat: 'en-cours', erreur: null } })
      try {
        const file = lireFile()
        const r = await echangerAvecPC(file)
        // Une session terminée pendant l'échange reste dans la file.
        const suite = apresReponsePC(r.progression, lireFile(), r.traitees, get().questions)
        ecrireFile(suite.file)
        localStorage.setItem(CLE_PROGRESSION_NAVIGATEUR, JSON.stringify(suite.progression))
        set({
          ...suite.progression,
          synchro: { etat: 'ok', enAttente: suite.file.length, derniere: new Date().toISOString(), erreur: null },
        })
      } catch (e) {
        set({
          synchro: {
            ...get().synchro,
            etat: 'hors-ligne',
            enAttente: lireFile().length,
            erreur: e.name === 'AbortError' || e instanceof TypeError ? null : e.message,
          },
        })
      } finally {
        synchroEnCours = null
      }
    })()
    return synchroEnCours
  },

  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(CLE_THEME, theme)
    } catch {
      /* stockage indisponible */
    }
    set({ theme })
  },

  markUnderstood: sousModuleId => {
    const vus = get().comprendre_vus
    if (vus.includes(sousModuleId)) return
    const suivants = [...vus, sousModuleId]
    ecrire(CLE_COMPRENDRE, suivants)
    set({ comprendre_vus: suivants })
  },

  // Repartir de zéro : progression, étapes lues, introduction et sessions en cours. Le thème est conservé.
  resetProgress: async () => {
    try {
      // Sur le téléphone, la progression vient du PC : l'effacer ici la ferait revenir à la synchronisation.
      if (TELEPHONE) throw new Error('Pour repartir de zéro, fais-le depuis l’appli sur ton PC.')
      let progression
      if (window.electronAPI) {
        const result = await window.electronAPI.resetProgression()
        if (!result.success) throw new Error(result.error)
        progression = result.progression
      } else {
        localStorage.removeItem(CLE_PROGRESSION_NAVIGATEUR)
        progression = normaliserProgression()
      }
      try {
        for (const cle of Object.keys(localStorage)) {
          if (cle.startsWith(PREFIXE_BROUILLON) || cle === CLE_COMPRENDRE || cle === CLE_INTRO)
            localStorage.removeItem(cle)
        }
      } catch {
        /* stockage indisponible */
      }
      set({ ...progression, comprendre_vus: [], intro_vue: false })
      return { success: true }
    } catch (e) {
      return { success: false, error: e.message }
    }
  },

  markIntroSeen: () => {
    ecrire(CLE_INTRO, true)
    set({ intro_vue: true })
  },
}))

// Téléphone : nouvelle tentative au retour du réseau, au retour sur l'appli et chaque minute.
if (TELEPHONE && typeof window !== 'undefined') {
  const relancer = () => {
    if (document.visibilityState === 'visible' && useStatsStore.getState().ready)
      void useStatsStore.getState().synchroniser()
  }
  window.addEventListener('online', relancer)
  document.addEventListener('visibilitychange', relancer)
  setInterval(relancer, 60_000)
}
// PC : le téléphone vient d'envoyer des sessions, on relit la progression.
if (typeof window !== 'undefined' && window.electronAPI?.telephone)
  window.electronAPI.telephone.surActivite(() => void useStatsStore.getState().loadProgression())

export default useStatsStore
