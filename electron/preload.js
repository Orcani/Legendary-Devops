import electron from 'electron'

const { contextBridge, ipcRenderer } = electron

/**
 * Bridge sécurisé entre le processus Electron (main) et React (renderer).
 * Le preload tourne en mode sandbox : il n'utilise que contextBridge et ipcRenderer,
 * et n'expose jamais Node.js à l'interface.
 *
 * Utilisation dans React :
 *   const data = await window.electronAPI.loadData()
 *   const prog = await window.electronAPI.getProgression()
 *   const res  = await window.electronAPI.saveSession(session)
 */
contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * Charge le contenu de dataApp.json.
   * @returns {Promise<{ success: boolean, data?: { modules: object[], questions: object[], lexique: object[] }, error?: string }>}
   */
  loadData: () => ipcRenderer.invoke('load-data'),

  /**
   * Récupère la progression normalisée (niveau recalculé depuis xp_total).
   * @returns {Promise<object>} sessions, resultats_par_question, stats_par_sous_module, xp_total, niveau…
   */
  getProgression: () => ipcRenderer.invoke('get-progression'),

  /**
   * Envoie les réponses brutes d'une session terminée. Le score et l'XP sont calculés
   * côté main (shared/progression.js) ; un second envoi du même `id` ne crédite rien.
   * @param {object} session
   * @param {string} session.id - identifiant unique (UUID) généré au début de la session
   * @param {string} session.module_id
   * @param {number} session.duree_secondes
   * @param {{ questionId: string, selectedChoice: 'a'|'b'|'c'|'d' }[]} session.answers
   * @returns {Promise<{ success: boolean, session?: object, progression?: object, error?: string }>}
   */
  saveSession: session => ipcRenderer.invoke('save-session', session),

  /**
   * Efface toute la progression (sessions, résultats, XP). Irréversible : l'interface demande confirmation.
   * @returns {Promise<{ success: boolean, progression?: object, error?: string }>}
   */
  resetProgression: () => ipcRenderer.invoke('reset-progression'),

  /**
   * Version téléphone (D-63) : serveur local sur le Wi-Fi, éteint par défaut.
   * Chaque appel renvoie { success, etat: { actif, adresse, lien, qr, origine, derniereActivite } }.
   */
  /**
   * Rappels d'encouragement (D-65). Réglages : { actif, frequence, heure, siPause, arrierePlan, demarrage }.
   * Chaque appel renvoie { success, etat }.
   */
  rappels: {
    lire: () => ipcRenderer.invoke('rappels-lire'),
    ecrire: reglages => ipcRenderer.invoke('rappels-ecrire', reglages),
    tester: () => ipcRenderer.invoke('rappels-tester'),
  },

  telephone: {
    etat: () => ipcRenderer.invoke('telephone-etat'),
    demarrer: () => ipcRenderer.invoke('telephone-demarrer'),
    arreter: () => ipcRenderer.invoke('telephone-arreter'),
    nouveauCode: () => ipcRenderer.invoke('telephone-nouveau-code'),
    /** Prévient quand le téléphone a envoyé des sessions ; renvoie une fonction pour se désabonner. */
    surActivite: rappel => {
      const ecouteur = (_, evt) => rappel(evt)
      ipcRenderer.on('telephone-activite', ecouteur)
      return () => ipcRenderer.removeListener('telephone-activite', ecouteur)
    },
  },
})
