import electron from 'electron'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import fs from 'node:fs'
import Store from 'electron-store'
import { enregistrerSession, integrerSessions, normaliserProgression } from '../shared/progression.js'
import { creerServeurTelephone } from './telephone.js'
import { messageRappel, normaliserRappels, rappelDu, RAPPELS_DEFAUT } from './rappels.js'
const { app, BrowserWindow, ipcMain, shell, nativeTheme, Notification, Tray, Menu } = electron
const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Dossier de données fixe, indépendant du nom affiché de l'application :
 *   Windows : %APPDATA%/legendary-devops   ·   macOS : ~/Library/Application Support/legendary-devops
 * Au premier lancement, la progression de l'ancien dossier « devops-quiz » est copiée (l'original est conservé).
 * Ignoré par le test Electron, qui fournit son propre profil.
 */
function configurerDossierDonnees() {
  if (process.env.DEVOPS_QUIZ_SMOKE === '1') return
  const appData = app.getPath('appData')
  const dossier = path.join(appData, 'legendary-devops')
  app.setPath('userData', dossier)
  const cible = path.join(dossier, 'progression.json')
  const ancien = path.join(appData, 'devops-quiz', 'progression.json')
  try {
    if (!fs.existsSync(cible) && fs.existsSync(ancien)) {
      fs.mkdirSync(dossier, { recursive: true })
      fs.copyFileSync(ancien, cible)
    }
  } catch (e) {
    console.error('Migration de la progression impossible :', e.message)
  }
}
configurerDossierDonnees()
const store = new Store({ name: 'progression', defaults: normaliserProgression() })

function readData() {
  // Test Electron : jeu de données figé, indépendant du contenu réel.
  // Version packagée : resources/data/dataApp.json, hors de l'archive, donc modifiable avec un éditeur de texte.
  const dataPath =
    process.env.DEVOPS_QUIZ_SMOKE === '1' && process.env.DEVOPS_QUIZ_DATA
      ? process.env.DEVOPS_QUIZ_DATA
      : app.isPackaged
        ? path.join(process.resourcesPath, 'data', 'dataApp.json')
        : path.join(dirname, '../public/data/dataApp.json')
  return JSON.parse(fs.readFileSync(dataPath, 'utf8').replace(/^\uFEFF/, ''))
}

// Version téléphone (D-63) : serveur éteint par défaut, allumé depuis l'interface.
// Le choix est mémorisé : un partage allumé se rallume au prochain lancement, jusqu'à « Arrêter le partage ».
const reglagesTelephone = new Store({ name: 'telephone', defaults: { cle: '', actif: false } })
const telephone = creerServeurTelephone({
  dossierApp: path.join(dirname, '../dist'),
  lireContenu: readData,
  lireProgression: () => normaliserProgression(store.store),
  integrer: sessions => {
    const r = integrerSessions(store.store, sessions, readData().questions)
    if (r.acceptees.length) store.store = r.progression
    return { ...r, progression: normaliserProgression(store.store) }
  },
  reglages: reglagesTelephone,
  // Test Electron : autre port, pour ne pas gêner l'appli installée si elle partage déjà.
  ...(process.env.DEVOPS_QUIZ_SMOKE === '1' ? { port: 47690 } : {}),
  surActivite: evt => {
    for (const w of BrowserWindow.getAllWindows()) w.webContents.send('telephone-activite', evt)
  },
})

const SMOKE = process.env.DEVOPS_QUIZ_SMOKE === '1'
// Lancement avec Windows : l'appli démarre en arrière-plan, sans fenêtre (D-65).
const EN_ARRIERE_PLAN = process.argv.includes('--arriere-plan')
const reglagesRappels = new Store({ name: 'rappels', defaults: { ...RAPPELS_DEFAUT, dernierEnvoi: null } })
const lireRappels = () => normaliserRappels(reglagesRappels.store)
let fenetre = null
let icone = null
let enTrainDeQuitter = false
const cheminIcone = () =>
  path.join(dirname, process.env.VITE_DEV_SERVER_URL ? '../public/icon.png' : '../dist/icon.png')

function montrerFenetre() {
  if (!fenetre || fenetre.isDestroyed()) fenetre = createWindow(true)
  else {
    if (fenetre.isMinimized()) fenetre.restore()
    fenetre.show()
    fenetre.focus()
  }
}

// Icône près de l'horloge : l'appli continue de tourner fenêtre fermée (rappels, partage téléphone).
function majIcone() {
  const garder = !SMOKE && lireRappels().arrierePlan && (lireRappels().actif || reglagesTelephone.get('actif'))
  if (garder && !icone) {
    icone = new Tray(cheminIcone())
    icone.setToolTip('Legendary DevOps')
    icone.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Ouvrir Legendary DevOps', click: montrerFenetre },
        { type: 'separator' },
        {
          label: 'Quitter',
          click: () => {
            enTrainDeQuitter = true
            app.quit()
          },
        },
      ]),
    )
    icone.on('click', montrerFenetre)
  } else if (!garder && icone) {
    icone.destroy()
    icone = null
  }
}

function appliquerDemarrage() {
  if (SMOKE || !app.isPackaged) return
  app.setLoginItemSettings({ openAtLogin: lireRappels().demarrage, args: ['--arriere-plan'] })
}

function envoyerRappel(force = false) {
  const reglages = lireRappels()
  const prog = normaliserProgression(store.store)
  const derniereSession = prog.sessions.reduce((a, s) => (!a || s.date > a ? s.date : a), null)
  if (!force && !rappelDu({ reglages, dernierEnvoi: reglagesRappels.get('dernierEnvoi'), derniereSession }))
    return false
  if (!Notification.isSupported()) throw new Error('Les notifications ne sont pas disponibles sur ce système.')
  const { titre, texte } = messageRappel(prog)
  const n = new Notification({ title: titre, body: texte, icon: cheminIcone() })
  n.on('click', montrerFenetre)
  n.show()
  if (!force) reglagesRappels.set('dernierEnvoi', new Date().toISOString())
  return true
}

function createWindow(visible = !EN_ARRIERE_PLAN) {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Legendary DevOps',
    // Logo de la fenêtre et de la barre des tâches (l'exécutable packagé a déjà le sien via electron-builder).
    icon: path.join(dirname, process.env.VITE_DEV_SERVER_URL ? '../public/icon.png' : '../dist/icon.png'),
    show: !SMOKE && visible,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#121633' : '#FAFAFD',
    webPreferences: {
      preload: path.join(dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  // Liens externes (cours) : navigateur du système, jamais une fenêtre Electron.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  // Aucune navigation hors de l'application dans la fenêtre principale.
  const origineApp = process.env.VITE_DEV_SERVER_URL || pathToFileURL(path.join(dirname, '../dist/')).href
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(origineApp)) return
    event.preventDefault()
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
  })
  // Fermer la fenêtre la cache si l'appli doit continuer en arrière-plan.
  win.on('close', event => {
    if (!enTrainDeQuitter && icone) {
      event.preventDefault()
      win.hide()
    }
  })
  if (process.env.VITE_DEV_SERVER_URL) win.loadURL(process.env.VITE_DEV_SERVER_URL)
  else win.loadFile(path.join(dirname, '../dist/index.html'))
  return win
}

ipcMain.handle('load-data', () => {
  try {
    return { success: true, data: readData() }
  } catch (e) {
    return { success: false, error: e.message }
  }
})
ipcMain.handle('get-progression', () => normaliserProgression(store.store))
ipcMain.handle('save-session', (_, session) => {
  try {
    const result = enregistrerSession(store.store, session, readData().questions)
    // Une seule écriture du document entier, après validation et calcul.
    store.store = result.progression
    return { success: true, ...result }
  } catch (e) {
    return { success: false, error: e.message }
  }
})
// Repartir de zéro : la progression est remplacée par une progression vide (action confirmée dans l'interface).
ipcMain.handle('reset-progression', () => {
  try {
    store.store = normaliserProgression()
    return { success: true, progression: normaliserProgression(store.store) }
  } catch (e) {
    return { success: false, error: e.message }
  }
})
const resultat = async action => {
  try {
    return { success: true, etat: await action() }
  } catch (e) {
    return { success: false, error: e.message }
  }
}
ipcMain.handle('telephone-etat', () => resultat(() => telephone.etat()))
ipcMain.handle('telephone-demarrer', () =>
  resultat(async () => {
    const etat = await telephone.demarrer()
    reglagesTelephone.set('actif', true)
    majIcone()
    return etat
  }),
)
ipcMain.handle('telephone-arreter', () =>
  resultat(() => {
    reglagesTelephone.set('actif', false)
    majIcone()
    return telephone.arreter()
  }),
)
ipcMain.handle('telephone-nouveau-code', () => resultat(() => telephone.nouveauCode()))
ipcMain.handle('rappels-lire', () => resultat(() => ({ ...lireRappels(), notifications: Notification.isSupported() })))
ipcMain.handle('rappels-ecrire', (_, reglages) =>
  resultat(() => {
    const r = normaliserRappels(reglages)
    // Activer ou changer l'heure : le prochain rappel suit les nouveaux réglages.
    reglagesRappels.set({ ...r, dernierEnvoi: null })
    appliquerDemarrage()
    majIcone()
    return { ...r, notifications: Notification.isSupported() }
  }),
)
ipcMain.handle('rappels-tester', () => resultat(() => envoyerRappel(true)))

// Une seule instance : relancer l'appli montre la fenêtre déjà ouverte (ou cachée).
const premiere = SMOKE || app.requestSingleInstanceLock()
if (!premiere) app.quit()
else {
  app.on('second-instance', montrerFenetre)
  app.on('before-quit', () => {
    enTrainDeQuitter = true
    void telephone.arreter()
  })
  app.whenReady().then(() => {
    // Seulement pour l'appli installée : en développement ou en test, Electron créerait un raccourci
    // « Electron » avec le même identifiant, et Windows afficherait son atome dans la barre des tâches.
    if (app.isPackaged && !SMOKE) app.setAppUserModelId('fr.legendarydevops.app')
    if (reglagesTelephone.get('actif') && !SMOKE)
      telephone.demarrer().catch(e => console.error('Partage téléphone impossible :', e.message))
    fenetre = createWindow()
    majIcone()
    appliquerDemarrage()
    // Pas de fenêtre ni d'icône (aucune raison de rester) : un lancement en arrière-plan s'arrête.
    if (EN_ARRIERE_PLAN && !icone) montrerFenetre()
    if (!SMOKE)
      setInterval(() => {
        try {
          envoyerRappel()
        } catch (e) {
          console.error('Rappel impossible :', e.message)
        }
      }, 60 * 1000)
    app.on('activate', () => {
      if (!BrowserWindow.getAllWindows().length) fenetre = createWindow(true)
      else montrerFenetre()
    })
  })
}
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
