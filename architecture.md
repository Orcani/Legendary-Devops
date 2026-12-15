# ARCHITECTURE.md — Legendary DevOps

> **Rôle de ce fichier :** document de référence unique du projet. À fournir en contexte au début de chaque session de développement. Toute décision qui s'écarte de ce document doit y être reportée (section 13) **dans le même lot de modifications que le code**.

| | |
|---|---|
| **Dernière mise à jour** | 2026-12-14 |
| **État** | Version 1.4.0 (paramètres et rappels, D-65) · phases 0 à 5 et phases A à F de l'audit terminées · 16 modules, 972 questions (dont 292 avec extrait, au moins 30 % par étape P1), 141 fiches Codex, branche Kubernetes de 150 questions sur 6 étapes, leçons en cinq temps avec ressources, page « Mon objectif », révision mélangée, titres liés à la maîtrise · installateur Windows testé (installation et démarrage) · reste : désinstallation et QCM dans la version installée |
| **Version précédente** | `architecture.v1.md` (archive, ne plus utiliser) |

---

## 1. Vision

### Public cible
Étudiant en reconversion ou en formation initiale qui prépare un **stage ou une première expérience professionnelle en DevOps**.

### But
Un outil de **révision active et ludique** qui couvre les grandes thématiques DevOps, organisées par **priorité de candidature**, en s'appuyant sur le programme de Stéphane Robert. Objectif du joueur : passer de « Stagiaire DevOps » à « Junior DevOps confirmé·e », puis « Légende du DevOps » quand toute la banque est maîtrisée, questions avancées comprises. Les titres suivent la maîtrise, pas l'XP (D-59).

### Principes produit
1. **Priorité d'abord** : l'interface pousse vers les sujets P1 (à maîtriser avant toute candidature) avant les P2/P3.
2. **Feedback immédiat** : chaque réponse est corrigée et expliquée tout de suite, avec un lien vers la fiche Codex.
3. **Révision ciblée** : l'application repère les points faibles et propose de les retravailler.
4. **Zéro friction** : aucune connexion, aucun compte, une session interrompue se reprend quand on veut.
5. **AuDHD-friendly** : une interface calme, prévisible et sans pression (détails ci-dessous).

### Conception AuDHD-friendly
L'application doit convenir aux personnes autistes et/ou TDAH. Ces règles priment sur les mécaniques de « gamification » habituelles.

| Règle | Concrètement |
|---|---|
| **Aucune pression de régularité** | Pas de série de jours (*streak*), pas de rappel culpabilisant, pas de perte de progression après une pause. La progression ne fait que monter (D-22) |
| **Pas de chronomètre visible** | La durée n'est jamais décomptée pendant un QCM ; elle n'apparaît qu'au bilan, à titre informatif. Les durées estimées (« environ 5 min ») aident à planifier |
| **Chiffres sur demande** | Les statistiques sont sur une page dédiée ; l'écran des modules sert à explorer, sans chiffres envahissants (D-23) |
| **Une action principale par écran** | Un seul bouton bleu plein par zone ; les actions secondaires sont en contour ; le thème est discret et séparé de la navigation (D-24) |
| **Prévisibilité** | Mêmes en-têtes et onglets sur les trois écrans principaux ; boutons qui disent exactement ce qu'ils font ; aucune reprise ou navigation surprise |
| **Erreurs bienveillantes** | Feedback encourageant et varié (« Presque, regarde l'explication. ») suivi d'une explication ; « En cours d'acquisition » plutôt que « à retravailler » ou « échec » |
| **Ton** | Tutoiement partout, phrases courtes et naturelles, pas de jargon sans explication (D-44) |
| **Dopamine sans pression** | Petit mot de félicitation à chaque bonne réponse, confettis courts pour une session à 80 % et plus, un niveau gagné ou une leçon terminée ; rien si le système demande de réduire les animations (D-45) |
| **Repères visuels** | Couleur et icône par module, lettres A–Z dans le Codex, parcours numérotés : se situer sans tout lire |
| **Calme sensoriel** | Peu d'animations, aucune en boucle ; `prefers-reduced-motion` respecté ; contraste ≥ 4,5:1 ; thème jour/nuit |

### Contraintes fondamentales

| Contrainte | Détail |
|---|---|
| ❌ Aucun backend | Pas de serveur, pas d'API, pas de base de données distante |
| ✅ Exécution 100 % locale | L'application tourne entièrement sur la machine de l'utilisateur |
| ✅ Contenu modifiable sans code | Questions et fiches Codex éditables dans `public/data/dataApp.json` |
| ✅ Multi-plateforme | `.exe` (Windows) et `.dmg` (macOS) via electron-builder |
| ✅ Hors-ligne total | Aucune requête réseau nécessaire (polices Lexend et JetBrains Mono embarquées via `@fontsource`) |

---

## 2. Vocabulaire du projet

| Terme | Définition |
|---|---|
| **Module** | Grande thématique (ex. `linux-fondamentaux`), avec une priorité P1/P2/P3 |
| **Sous-module** | Découpage d'un module (ex. `linux-droits`), unité de mesure des points faibles |
| **QCM court** | Jusqu'à 10 questions tirées au hasard dans la sélection |
| **QCM long** | Toutes les questions de la sélection |
| **Session** | Un QCM terminé et sauvegardé ; c'est elle qui rapporte de l'XP |
| **Brouillon** | Session en cours, conservée localement pour reprise après fermeture |
| **Bilan** | Écran de fin de session (score, XP gagnés) |
| **Codex** | Dictionnaire des termes techniques. **Remplace l'ancien nom « Lexique »** dans toute l'interface. Les clés JSON `lexique` et `termes_lexique` sont conservées pour ne pas casser le contenu existant |

---

## 3. Stack technique

```
┌──────────────────────────────────────────────────────────────┐
│ PRÉSENTATION  React 18 · React Router 6 (HashRouter)         │
│               Tailwind CSS 3.4 · Framer Motion · Lucide      │
├──────────────────────────────────────────────────────────────┤
│ ÉTAT          Zustand 5 (store unique : statsStore)          │
├──────────────────────────────────────────────────────────────┤
│ LOGIQUE       shared/progression.js  (partagé main/renderer) │
├──────────────────────────────────────────────────────────────┤
│ DONNÉES       Contenu : public/data/dataApp.json (lecture)   │
│               Progression : electron-store (progression.json)│
│               UI : localStorage (thème, brouillons)          │
├──────────────────────────────────────────────────────────────┤
│ DESKTOP       Electron · Vite 5 · vite-plugin-electron       │
│               electron-builder (packaging)                   │
└──────────────────────────────────────────────────────────────┘
```

### Versions effectives (source : `package.json`)

| Librairie | Version | Rôle | Note |
|---|---|---|---|
| `react` / `react-dom` | 18.3 | UI déclarative | |
| `react-router-dom` | 6.30 | Navigation | `HashRouter` : compatible `file://` d'Electron |
| `tailwindcss` | **3.4** | Styling utility-first | Voir décision D-01 |
| `postcss` + `autoprefixer` | 8.x / 10.x | Pipeline CSS de Tailwind 3 | |
| `framer-motion` | 14.x | Animations (feedback, astuce, bilan) | |
| `lucide-react` | 1.x | Icônes SVG | |
| `zustand` | **5.0** | Store global | Lecture via sélecteurs (`useShallow`) |
| `@fontsource-variable/lexend` · `@fontsource/jetbrains-mono` | 5.x | Polices embarquées (Lexend pour le texte) | Hors ligne |
| `electron` | **44.x** | Shell desktop | Version supportée (D-26). Electron ne maintient que les 3 dernières versions majeures : à remonter environ tous les 6 mois |
| `electron-store` | **8.1** | Persistance JSON locale | Seule dépendance chargée à l'exécution (D-29) ; v10 est ESM-only (D-02) |
| `vite` | 5.4 | Bundler | |
| `vite-plugin-electron` | 0.28 | Build main + preload | Preload sorti en CommonJS (`preload.cjs`) |
| `electron-builder` | 26.x | Installateurs `.exe` (NSIS) et `.dmg` | Configuré dans `package.json > build` |

**Prérequis de développement : Node.js ≥ 22.12** (LTS conseillée 24 ou 26), imposé par Electron 44 et son installateur (`@electron/get` 5, ESM). Fixé dans `package.json > engines` et `.nvmrc` ; `npm install` lance d'abord `scripts/check-node.cjs`, qui s'arrête avec un message en français si la version est trop ancienne (D-30).

Toutes les librairies d'interface sont en `devDependencies` : Vite les intègre au build, elles n'ont pas besoin d'être copiées dans l'application packagée.

---

## 4. Arborescence

```
devops-quiz/
├── architecture.md            ← ce fichier
├── README.md                  ← lancement, parcours, vérifications, distribution
├── .prettierrc.json           ← mise en forme (npm run format) ; .prettierignore, .editorconfig
├── index.html                 ← <title>Legendary DevOps</title>, lang="fr" (CSP ajoutée au build)
├── vite.config.js             ← plugins React, Electron et CSP de production
├── build/icon.png             ← icône 1024 × 1024 (convertie en .ico / .icns par electron-builder)
├── release/                   ← installateurs générés (ignoré par git)
├── electron/
│   ├── main.js                ← fenêtre (sandbox), IPC, electron-store, dossier de données, garde de navigation
│   └── preload.js             ← bridge contextBridge → window.electronAPI
├── shared/
│   └── progression.js         ← calcul XP / niveaux / stats (main ET navigateur)
├── public/
│   ├── data/dataApp.json      ← tout le contenu éditable
│   ├── icon.svg               ← logo (favicon, en-tête de l'application)
│   └── icon.png               ← logo 512 px (fenêtre et barre des tâches Electron)
├── scripts/
│   ├── check-node.cjs         ← vérifie Node ≥ 22.12 avant npm install
│   ├── validate-data.mjs      ← vérification de dataApp.json (lancée par npm run build)
│   ├── progression.test.js    ← tests unitaires (node --test)
│   ├── electron-smoke.cjs     ← parcours réel Electron + navigateur
│   ├── run-electron-smoke.cjs
│   └── fixtures/dataApp.test.json ← jeu de données figé du test Electron (indépendant du contenu réel)
└── src/
    ├── main.jsx               ← HashRouter, polices, StrictMode
    ├── App.jsx                ← chargement données/progression, thème, routes
    ├── index.css              ← Tailwind + classes de composants (.panel, .button-*)
    ├── store/statsStore.js    ← store Zustand (contenu, progression, thème)
    ├── hooks/useQuiz.js       ← machine à états d'une session (brouillon, sauvegarde)
    ├── lib/
    │   ├── selection.js       ← filtrage du pool, tirage aléatoire
    │   ├── difficulte.js      ← palier de difficulté d'un module, tirage pondéré (D-40)
    │   ├── priorites.js       ← classes CSS des badges P1/P2/P3
    │   ├── stats.js           ← statuts, taux, points faibles, vue d'ensemble
    │   ├── format.js          ← pluriels, durées, libellés, recherche sans accents, contraste
    │   ├── brouillons.js      ← purge des brouillons, brouillons en cours, lien de reprise
    │   └── parcours.js        ← étapes ordonnées, prochaine étape conseillée
    ├── views/
    │   ├── JourneyView.jsx    ← /              (Mon parcours : prochaine étape, progression, sessions)
    │   ├── WelcomeView.jsx    ← /bienvenue     (« Par où commencer ? », premier lancement)
    │   ├── ModulesView.jsx    ← /modules       (modules par priorité)
    │   ├── CodexView.jsx      ← /codex
    │   ├── ObjectiveView.jsx  ← /objectif
    │   ├── ModuleView.jsx     ← /module/:moduleId
    │   ├── LearnView.jsx      ← /module/:moduleId/comprendre/:sousModuleId
    │   └── QuizView.jsx       ← /quiz/:moduleId
    ├── components/shared/
    │   ├── AppHeader.jsx      ← marque, onglets Mon parcours / Modules / Codex, titre
    │   ├── ThemeToggle.jsx    ← bouton jour/nuit (variante discrète, icône seule)
    │   ├── ModuleIcon.jsx     ← tuile icône + couleur du module
    │   └── PriorityBadge.jsx  ← badge P1/P2/P3 avec info-bulle ou légende
    ├── components/journey/
    │   └── NextStepCard.jsx   ← « Prochaine étape conseillée » (seule action principale de Mon parcours)
    ├── components/dashboard/
    │   └── ModuleCard.jsx
    ├── components/stats/
    │   ├── LevelCard.jsx · OverviewCard.jsx
    │   ├── WeakPointsPanel.jsx ← sous-modules < 70 %
    │   ├── ModuleProgressList.jsx · RecentSessions.jsx
    ├── components/codex/
    │   ├── CodexCard.jsx      ← fiche complète d'un terme
    │   └── CodexModal.jsx     ← fiche en modale (page Codex et QCM), historique « Retour à… »
    └── components/quiz/
        ├── SidebarQuiz.jsx · TipPanel.jsx
        ├── QuestionCard.jsx · AnswerChoice.jsx · FeedbackPanel.jsx
        └── QuizSummary.jsx    ← bilan
```

---

## 5. Flux de données et persistance

```
 React (renderer)                preload.js                 main.js (Node)
 ────────────────                ──────────                 ──────────────
 statsStore.loadData()      →  electronAPI.loadData()   →  'load-data'        → lit dataApp.json
 statsStore.loadProgression →  electronAPI.getProgression → 'get-progression' → electron-store
 useQuiz.finishSession()    →  electronAPI.saveSession  →  'save-session'     → enregistrerSession()
                                                                               → écrit progression.json
```

**Règle clé : le score et l'XP sont calculés côté main**, à partir des réponses brutes, par `shared/progression.js`. Le renderer n'envoie jamais de score ni d'XP. Chaque session porte un `id` (UUID) généré au démarrage : un second envoi du même `id` ne crédite rien.

**Mode navigateur** (`npm run dev` ouvert dans un navigateur, sans preload) : même calcul, contenu chargé via `fetch`, progression dans `localStorage`. Les deux historiques sont indépendants.

### Canaux IPC

| Canal | Entrée | Sortie |
|---|---|---|
| `load-data` | — | `{ success, data?, error? }` |
| `get-progression` | — | objet Progression normalisé (§ 6.4) |
| `save-session` | `{ id, module_id, duree_secondes, answers: [{ questionId, selectedChoice }] }` | `{ success, session?, progression?, error? }` |

### Où sont stockées les données

| Donnée | Emplacement | Géré par |
|---|---|---|
| Contenu | `public/data/dataApp.json` (dev) · `resources/data/dataApp.json` (packagé) | Édition manuelle |
| Progression | `%APPDATA%/legendary-devops/progression.json` · `~/Library/Application Support/legendary-devops/progression.json` | electron-store, jamais à la main |
| Thème | `localStorage['devops-quiz-theme']` (clé unique) | statsStore |
| Brouillons | `localStorage['devops-quiz-draft:<module>:<sous-module>:<scope>:<mode>']` : tirage, **ordre mélangé des choix**, réponses | useQuiz ; purgés au démarrage s'ils ont plus de 30 jours ou visent une question supprimée |

> Le dossier `legendary-devops` est fixé dans `main.js` (`app.setPath('userData', …)`), indépendamment du nom affiché. Au premier lancement, si `progression.json` n'existe pas encore, celui de l'ancien dossier `devops-quiz` est **copié** (l'original reste en place comme sauvegarde) (D-27). Le test Electron fournit son propre profil et ignore ce mécanisme.

### Sécurité Electron
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` ; le preload n'utilise que `contextBridge` et `ipcRenderer`.
- **CSP** ajoutée à `index.html` au build seulement (`default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src`/`font-src 'self' data:`, `connect-src 'self'`, `object-src 'none'`). En développement, Vite a besoin de scripts en ligne (D-28).
- Liens externes (`target="_blank"`) ouverts dans le navigateur du système ; toute navigation hors de l'application est bloquée (`will-navigate`).

---

## 6. Modèle de données

### 6.1 Racine de `dataApp.json`

```json
{ "modules": [ ... ], "questions": [ ... ], "lexique": [ ... ], "objectifs": { "socle": [ ... ], "postes": [ ... ] } }
```

### 6.2 Objet `Module`

```json
{
  "id": "conteneurs-fondamentaux",
  "label": "Conteneurs — Fondamentaux",
  "description": "Virtualisation vs conteneurisation, images, Dockerfile, volumes, réseaux, Compose",
  "resume": "Docker emballe une application avec tout ce dont elle a besoin… (2 à 3 phrases)",
  "icon": "container",
  "couleur": "#2496ED",
  "priorite": "P1",
  "lien_cours": "https://www.stephane-robert.info/docs/conteneurs/moteurs-conteneurs/docker/",
  "concepts_cles": ["images", "Dockerfile", "volumes", "Docker Compose"],
  "sous_modules": [
    { "id": "conteneurs-bases", "label": "Fondamentaux (image, run, ps)",
      "resume": "Les commandes du quotidien : docker run, docker ps… (2 à 3 phrases)", "priorite": "P1" },
    { "id": "conteneurs-compose", "label": "Docker Compose", "resume": "…", "priorite": "P2" }
  ]
}
```

| Champ | Type | Oblig. | Utilisé par |
|---|---|---|---|
| `id` | string kebab-case | ✅ | partout |
| `label` | string | ✅ | Dashboard, ModuleView, sidebar |
| `description` | string | ✅ | Carte du Dashboard (liste courte de notions) |
| `resume` | string (2-3 phrases) | ✅ | En-tête de ModuleView : ce que le module apporte, en langage clair. Repli sur `description` si absent |
| `icon` | nom d'icône Lucide | ✅ | Tuile du Dashboard et de ModuleView. **Doit figurer dans la table de `ModuleIcon.jsx`** (sinon icône livre) |
| `couleur` | hex | ✅ | Liseré et tuile d'icône (texte noir ou blanc choisi automatiquement) |
| `priorite` | `"P1"` \| `"P2"` \| `"P3"` | ✅ | Badge + phrase d'explication |
| `lien_cours` | URL | ✅ | Lien « Ouvrir le cours » (navigateur du système) |
| `concepts_cles` | string[] | ✅ | Étiquettes de ModuleView |
| `sous_modules[].resume` | string (2-3 phrases) | ✅ | Carte de l'étape dans le parcours |
| `sous_modules[].priorite` | P1/P2/P3 | ⬜ | Hérite du module si absent ; badge affiché seulement si les priorités sont mélangées |
| `sous_modules[].comprendre` | objet | ⬜ (conseillé) | Étape « Comprendre » (`LearnView`), voir ci-dessous. `validate-data` signale un sous-module qui a des questions sans `comprendre` |
| `sous_modules[].ressources` | array | ⬜ | Liens externes de l'étape, affichés en fin de « Comprendre » sous « Pour aller plus loin » (D-57). Chaque élément : `type` (`video`, `cours`, `doc`, `lab`), `titre`, `url` en https, `source` facultative (« Killercoda »). Triés vidéo → cours → documentation → lab |

**Étape « Comprendre » (`sous_modules[].comprendre`)** — une page courte à lire avant le QCM (D-34) :

```json
"comprendre": {
  "objectifs": ["Lire un chemin absolu ou relatif", "…"],
  "notions": [
    { "titre": "Tout part de /", "texte": "2 à 4 phrases simples…", "codex": "fhs" }
  ],
  "schema": { "titre": "Du plus large au plus précis", "etapes": ["/", "/home", "/home/alice"] },
  "exemple": { "legende": "Se repérer dans un terminal", "code": "pwd\ncd /etc\nls -l" },
  "a_retenir": "Une phrase ou deux, l'essentiel à garder en tête."
}
```

| Champ | Oblig. | Règle |
|---|---|---|
| `objectifs` | ✅ | 2 à 4 phrases « vous saurez… » |
| `notions[]` | ✅ | `titre` + `texte` ; `codex` optionnel, doit exister dans `lexique` (bouton vers la fiche) |
| `schema` | ⬜ | `etapes` : au moins 2 éléments, affichés reliés par des flèches jaunes |
| `exemple` | ✅ | `code` copiable ; `legende` courte |
| `a_retenir` | ✅ | encadré jaune clair en fin de page |

Icônes disponibles dans `ModuleIcon.jsx` : `activity`, `book-open`, `boxes`, `cloud`, `code`, `container`, `file-code`, `gauge`, `git-branch`, `layers`, `network`, `server`, `shield-check`, `terminal`, `workflow`, `wrench`.

### 6.3 Objet `Question`

> ⚠️ **Exactement 4 choix**, ids `a`, `b`, `c`, `d`. L'`astuce` est optionnelle et ne s'affiche que sur clic.

```json
{
  "id": "q-conteneurs-001",
  "module_id": "conteneurs-fondamentaux",
  "sous_module_id": "conteneurs-bases",
  "difficulte": "intermediaire",
  "enonce": "Quelle commande liste tous les conteneurs, y compris arrêtés ?",
  "astuce": "Le flag '-a' signifie 'all' dans la plupart des commandes Docker.",
  "choix": [
    { "id": "a", "texte": "docker ps" },
    { "id": "b", "texte": "docker ps -a" },
    { "id": "c", "texte": "docker list --all" },
    { "id": "d", "texte": "docker container show" }
  ],
  "reponse_correcte": "b",
  "explication_correcte": "docker ps -a affiche tous les conteneurs, quel que soit leur état.",
  "explication_erreur": "docker ps sans flag n'affiche que les conteneurs actifs.",
  "termes_lexique": ["conteneur", "docker-ps"]
}
```

| Champ | Type | Oblig. | Description |
|---|---|---|---|
| `id` | string | ✅ | `q-{module_court}-{NNN}` |
| `module_id` / `sous_module_id` | string | ✅ | Références existantes |
| `difficulte` | `debutant` \| `intermediaire` \| `avance` | ✅ | Affichée dans la sidebar du QCM |
| `enonce` | string | ✅ | |
| `astuce` | string | ⬜ | Absente → bouton « Aucune astuce » désactivé |
| `choix` | array[4] | ✅ | `{ id, texte }` |
| `reponse_correcte` | `a`–`d` | ✅ | |
| `explication_correcte` / `explication_erreur` | string | ✅ | Encart vert / rouge |
| `termes_lexique` | string[] | ⬜ | Ids de fiches Codex |
| `extrait` | objet | ⬜ | Code, manifeste, log ou sortie de commande à lire avant de répondre (D-56) : `{ "langage": "yaml", "code": "…" }`, `titre` facultatif. Langages : `bash`, `sortie`, `log`, `yaml`, `dockerfile`, `hcl`, `json`, `python`, `ini`, `texte` (liste dans `shared/contenu.js`). Affiché sous l'énoncé et dans « Revoir mes erreurs » |

**Niveaux de difficulté** (à respecter pour tout nouveau contenu, D-56) :

| `difficulte` | Ce que la question demande | Exemple |
|---|---|---|
| `debutant` | Reconnaître une notion ou une commande | « Quelle instruction choisit l'image de départ ? » |
| `intermediaire` | Lire et appliquer : choisir la bonne commande ou la bonne config dans une situation donnée | « Que signifie cette erreur au lancement du conteneur ? » + sortie |
| `avance` | Diagnostiquer : trouver la cause dans un extrait et choisir le correctif | « Ton pod reste en Pending. Que dit cet événement ? » + `kubectl describe` |

**Guide de rédaction d'une question** (D-56) :
- Tutoiement (D-44), une seule bonne réponse sans ambiguïté, affirmations techniques vérifiées.
- Distracteurs : de vraies erreurs de débutant (une commande qui existe mais fait autre chose, un état voisin comme `CrashLoopBackOff` au lieu de `ImagePullBackOff`), jamais une commande inventée ou une réponse absurde ; longueur comparable à la bonne réponse (D-43).
- Astuce : elle oriente (« demande-toi depuis quel dossier le script démarre ») sans reprendre la réponse. `validate-data` avertit si elle contient le texte de la bonne réponse.
- `explication_erreur` dit pourquoi chaque distracteur est faux ; `explication_correcte` ajoute la commande ou le réflexe à retenir.
- Un `extrait` court (15 lignes au plus) dès qu'on peut faire lire quelque chose plutôt que réciter. Objectif : au moins 30 % de questions avec extrait par étape, la moitié en Kubernetes.

### 6.4 Objet `EntreeCodex` (clé JSON : `lexique`)

```json
{
  "id": "conteneur",
  "terme": "Conteneur",
  "categorie": "Conteneurs",
  "module_id": "conteneurs-fondamentaux",
  "en_bref": "Un conteneur, c'est ton application qui tourne dans sa propre bulle…",
  "analogie": "Comme un food truck : la cuisine complète voyage avec le camion…",
  "definition": "Instance en cours d'exécution d'une image…",
  "role_cicd": "Chaque étape d'un pipeline peut s'exécuter dans un conteneur éphémère…",
  "exemple": "docker run -d -p 8080:80 nginx",
  "voir_aussi": ["image-docker", "dockerfile"]
}
```

`analogie`, `exemple` et `voir_aussi` sont optionnels. `en_bref` (une phrase en langage courant, au tutoiement) est attendu : sans lui, `validate-data` avertit et la fiche affiche la définition à la place. La fiche se lit dans cet ordre : en bref, image du quotidien (« Pour te le représenter »), « Plus précisément » (`definition`), « À quoi ça sert en DevOps » (`role_cicd`), exemple, « Ça va avec » (D-46).

### 6.4 bis Objet `objectifs` (page « Mon objectif », facultatif)

| Champ | Type | Description |
|---|---|---|
| `socle` | string[] | Ids d'étapes que toutes les offres supposent acquises (jauge « Tes bases ») |
| `postes[].id` | string | kebab-case, unique |
| `postes[].intitule` / `resume` | string | Nom du poste et ce que demandent les offres, en une ou deux phrases |
| `postes[].indispensable` | string[] | Étapes demandées par presque toutes les offres (comptent pour la barre) |
| `postes[].apprecie` | string[] | Étapes citées comme un plus (affichées après les indispensables) |

Le référentiel est rédigé dans `contenu/p5/postes.py` ; `build.py` et `validate-data` vérifient que chaque étape existe.

### 6.5 Progression (`progression.json`)

```json
{
  "sessions": [{
    "id": "8f0c…", "date": "2026-11-04T10:30:00Z", "module_id": "conteneurs-fondamentaux",
    "score": 15, "total": 20, "successRate": 75, "duree_secondes": 342,
    "xp_gagne": 160, "xp_reponses": 130, "bonus_reussite": 0, "bonus_decouverte": 30
  }],
  "resultats_par_question": { "q-conteneurs-001": { "tentatives": 3, "reussites": 2 } },
  "stats_par_sous_module": {
    "conteneurs-bases": { "tentatives": 9, "reussites": 7, "taux_reussite": 0.78, "dernier_passage": "2026-11-04T10:30:00Z" }
  },
  "xp_total": 480, "niveau": 3, "xp_niveau_actuel": 32, "xp_pour_niveau_suivant": 722
}
```

`niveau`, `xp_niveau_actuel` et `xp_pour_niveau_suivant` sont **toujours recalculés** depuis `xp_total` (`normaliserProgression`).

---

## 7. Navigation

Trois écrans principaux reliés par des onglets (`AppHeader`), plus deux écrans de travail.

| Route | Vue | Rôle |
|---|---|---|
| `/` | `JourneyView` | Onglet **Mon parcours** : prochaine étape conseillée, niveau, vue d'ensemble, points à revoir, progression par module, dernières sessions. Premier lancement (aucune session, rien lu, introduction jamais vue) → `/bienvenue` |
| `/bienvenue` | `WelcomeView` | « Par où commencer ? » : la méthode en trois temps et trois choix de départ |
| `/modules` | `ModulesView` | Onglet **Modules** : modules regroupés par priorité |
| `/statistiques` | — | Redirige vers `/` (ancien nom de l'accueil) |
| `/codex?terme=<id>` | `CodexView` | Onglet **Codex** : cartes groupées par lettre ; `terme` ouvre la fiche en modale |
| `/module/:moduleId` | `ModuleView` | Présentation du module, parcours des sous-modules, lancement d'une révision |
| `/module/:moduleId/comprendre/:sousModuleId` | `LearnView` | Étape « Comprendre » d'un sous-module, puis passage au QCM de l'étape |
| `/quiz/:moduleId?mode=short\|long&scope=all\|seen&submodule=<id>&reprendre=1` | `QuizView` | Reprise éventuelle, session de QCM puis bilan. `reprendre=1` reprend le brouillon sans poser la question |
| `/objectif` | `ObjectiveView` | Onglet **Mon objectif** : poste visé, jauge « Tes bases », barre « Quand postuler ? » et étapes à travailler (D-52) |
| `/lexique` | — | Redirige vers `/codex` (ancien nom) |
| `*` | — | Redirige vers `/` |

```
[Mon parcours] [Modules] [Codex]            ← onglets
    │ « Prochaine étape »   │
    ▼                       ▼
 Comprendre ──S'entraîner──▶ Quiz ──fin──▶ Bilan ──▶ Module / Rejouer
    ▲                       ▲
    └──── Module ───────────┘
                   │
                   └── fiche Codex (modale)
```

---

## 8. Spécifications UI

### 8.1 Règles transverses
- **Thème jour/nuit** sur toutes les vues, mémorisé. Implémentation **uniquement** via les variantes `dark:` de Tailwind (`darkMode: 'class'`, classe `dark` posée sur `<html>`). Un composant ne lit jamais `theme` dans le store pour choisir ses couleurs.
- **Classes Tailwind écrites en entier** : jamais `'priority-' + p`. Passer par un objet de correspondance (`lib/priorites.js`), sinon Tailwind supprime la classe du CSS.
- **Contraste ≥ 4,5:1** pour tout texte, y compris les états désactivés : on atténue avec une couleur (`text-slate-500`), pas avec `opacity`.
- **Accessibilité** : focus visible, `role="dialog"` + piège de focus pour les modales, `role="alert"` pour les erreurs.
- **Jetons de couleur** : voir « Identité visuelle » ci-dessous ; jamais de couleur hexadécimale en dur dans un composant (sauf la couleur propre à chaque module, qui vient des données).
- **Couleur du module** : seul élément coloré propre à chaque module (liseré + tuile d'icône). Le reste de l'interface reste dans la palette slate/bleu.
- **Classes communes** (`index.css`) : `.panel`, `.button-primary`, `.button-secondary`, `.field`, `.segmented` (sélecteur à deux positions avec `aria-pressed`), `.tile` / `.tile-primary` / `.tile-secondary` (grandes actions), `.chip` (filtre à bascule avec `aria-pressed`), `.code-block`.
- **Rédaction** : vouvoiement, phrases courtes, boutons qui disent ce qu'ils font (« Réviser cette étape », « Reprendre la session »). Pas de jargon technique de l'application à l'écran.
- **Mouvement réduit** : `prefers-reduced-motion` coupe animations et transitions.
- **En-tête des écrans principaux** (`AppHeader`) : « Legendary DevOps » à gauche, bouton de thème **discret (icône seule) à droite**, puis la rangée d'onglets, puis le titre de la page. Le thème n'est jamais placé à côté d'un bouton de navigation (D-24). Sur les écrans de travail (Module, bilan), même bouton discret à droite du lien retour ; pendant un QCM, en bas de la barre latérale.
- **Pas de mécanique de pression** : voir « Conception AuDHD-friendly » (§ 1).

### 8.1 bis Identité visuelle « Parcours + soleil » (D-32)

Intention : **tech, mais en évolution, pas geek** — des notions reliées qui mènent à un objectif. Calme, lisible ; le thème suit le système au premier lancement (mode jour le plus souvent).

| Rôle | Nom | Valeur | Utilisation |
|---|---|---|---|
| Texte principal | Encre | `#1E2559` (`slate-900` ≈ `#1B2048`) | Titres, texte ; fond du mode nuit `#121633` (`slate-950`) |
| Couleur d'action | Indigo | `#2E3A87` (`blue-600`) | Boutons principaux, liens, onglet actif, filtres actifs, badge P1 ; en mode nuit `#5B67CF` (`blue-500`) |
| Secondaire | Lavande | `#8C96E8` (`blue-400`) | Liens et accents en mode nuit, traits de l'icône |
| Fond teinté | Brume | `#EEF0FB` (`blue-50`) | Badge P2, survols, fonds légers |
| Fond de page | — | `#FAFAFD` (`slate-50`) | Fond en mode jour |
| **Progression** | **Soleil** | `#F2C14E` (`soleil`) | **Uniquement** ce qui montre une avancée : barre d'XP, barres d'étapes, barre du QCM, lettres du Codex, objectif de l'icône. Jamais en texte sur fond clair : texte encre sur fond soleil |

- Les gammes Tailwind `slate` et `blue` sont **redéfinies** dans `tailwind.config.js` (gris teintés d'indigo, gamme indigo) : les classes existantes suivent la palette sans réécrire les composants.
- **Couleurs sémantiques conservées** : vert/rouge (avec icônes) pour juste/faux, ambre pour « à retravailler ». La couleur propre à chaque module reste un repère.
- **Priorités sans alarme** : P1 indigo plein, P2 brume, P3 contour. Plus de rouge.
- **Police** : Lexend (`@fontsource-variable/lexend`), conçue pour faciliter la lecture ; JetBrains Mono pour le code.
- **Icône / logo** : fond indigo dégradé, trois notions (points brume) reliées par un trait lavande qui monte vers un objectif soleil. Source `public/icon.svg` (aussi affichée à côté du nom dans l'en-tête), `public/icon.png` 512 px (fenêtre Electron), `build/icon.png` 1024 px (installateurs).
- Focus clavier : contour `#5B67CF`, visible sur fond clair et sombre.

### 8.2 QuizView

```
┌───────────────────────┬────────────────────────────────────────────┐
│ ← Quitter vers module │ ZONE QUESTION (défilante)                  │
│ Linux — Fondamentaux  │  Que représente le symbole ~ ?   (h2)      │
│                       │  ┌──────────────────────────────────────┐  │
│ Question              │  │ [A] Le répertoire personnel       ✅ │  │
│ 3 / 20                │  └──────────────────────────────────────┘  │
│ ███░░░░░  (répondues) │  ┌──────────────────────────────────────┐  │
│ ●●○○○○…  (pastilles)  │  │ [B] Le répertoire temporaire      ❌ │  │
│ ✓ 2 justes  ✗ 1 fausse│  └──────────────────────────────────────┘  │
│ • Niveau débutant     │  … [C] [D]                                 │
│ [💡 Astuce DevOps]    │  Encart correction + boutons Codex (noms)  │
│                       ├────────────────────────────────────────────┤
│ XP en fin de session  │ Choisissez une réponse…  [Question suivante]│
│ [Mode jour]           │ BARRE D'ACTION FIXE                        │
└───────────────────────┴────────────────────────────────────────────┘
```

- **Pas de barre globale** : le bouton de thème est dans l'en-tête de chaque écran (en bas de la sidebar pendant un QCM).
- La sidebar suit le thème. Elle affiche : position, barre des questions **répondues**, une pastille par question (verte, rouge, en cours, à venir ; masquées au-delà de 40 questions), score en direct, difficulté de la question, bouton Astuce.
- **Choix mélangés** à chaque nouvelle session (ordre figé dans le brouillon), repérés par les lettres A–D selon leur position.
- **Pas de raccourcis clavier dédiés** (D-16) : la navigation clavier standard (Tab, Entrée, Espace) suffit.
- Barre d'action fixe en bas : `Question suivante`, `Terminer la session`, `Sauvegarde…`, `Réessayer la sauvegarde`.
- Une réponse est définitive.

**États des cadres de réponse (`AnswerChoice`)**

| État | Jour | Nuit | Lettre | Icône |
|---|---|---|---|---|
| Neutre | fond blanc, bordure slate-200 | slate-900, bordure slate-800 | gris | — |
| Survol | slate-50, bordure blue-400 | slate-800, bordure blue-500 | gris | — |
| Choisi correct | emerald-50, bordure 2px emerald-500, gras | emerald-950/50 | verte | `CheckCircle2` |
| Choisi incorrect | rose-50, bordure 2px rose-500, gras | rose-950/50 | rouge | `XCircle` |
| Bonne réponse révélée | emerald-50/60, bordure emerald-400 | emerald-950/20 | verte atténuée | `CheckCircle2` atténué |
| Autres (grisé) | slate-50, texte slate-500 | slate-900/40, texte slate-400 | grise | — |

**Astuce** : désactivée (« Aucune astuce ») si le champ est absent ; un clic déplie l'encart ; masqué à la question suivante.

**Codex en modale** : les boutons du feedback portent le **nom du terme** et ouvrent `CodexModal` (même fiche `CodexCard` que la page Codex) sans quitter le QCM. « Voir aussi » enchaîne les fiches dans la modale avec un lien « Retour à <terme précédent> » ; `Échap` ou « Reprendre le QCM » ferme.

**Reprise de session** : si un brouillon contient au moins une réponse, un écran propose « Reprendre la session » ou « Recommencer à zéro ». Jamais de reprise silencieuse.

**Bilan** (pleine largeur, sans sidebar) : animation « Niveau N atteint » si le niveau a augmenté, score, durée (« 5 min 42 s »), détail des XP, confirmation de sauvegarde **après succès uniquement**. Actions : « Rejouer mes erreurs (n) » (si erreurs), « Rejouer ce QCM », « Tableau de bord ». Section « Revoir mes erreurs » : énoncé, votre réponse, bonne réponse, `explication_correcte`.

### 8.3 ModuleView

```
← Tableau de bord                                         [Mode jour]
┌─ liseré couleur du module ──────────────────────────────────────────┐
│ [icône]  P1  À maîtriser avant toute candidature                     │
│          Linux — Fondamentaux DevSecOps                (h1)          │
│          Résumé du module, 2 à 3 phrases (champ `resume`)            │
│          [FHS] [permissions] [sudo] …           (concepts_cles)      │
│ ──────────────────────────────────────────────────────────────────── │
│ Sous-modules 3 │ Questions 24 │ Maîtrisés 1 / 3 │ Réussite 72 %      │
│ Ouvrir le cours de Stéphane Robert ↗                                 │
└──────────────────────────────────────────────────────────────────────┘
Parcours du module (3/5 de largeur)       │ Réviser tout le module (2/5, collant)
 ① Arborescence & FHS                     │ Questions tirées de
 │  Résumé 2-3 phrases                    │ [Tout le module][Déjà travaillés]
 │  En bonne voie ███░ 75 %  [Réviser…]   │ ┌ Révision rapide ─────────────┐
 ② Droits et permissions                  │ │ 10 questions, ~5 min          │
 │  …                                     │ └──────────────────────────────┘
 ✓ Services systemd (maîtrisé)            │ ┌ Toutes les questions ────────┐
                                          │ │ Les 24 questions, ~12 min     │
                                          │ └──────────────────────────────┘
```

- **Parcours** : étapes numérotées, triées par priorité puis dans l'ordre du cours. La pastille prend la couleur du statut : gris (pas encore travaillé), ambre (en cours d'acquisition : moins de 70 % des questions vues réussies à la dernière tentative), bleu (en bonne voie), vert avec coche (maîtrisé : 80 % de **toute** la banque de l'étape acquise). La barre montre la part de la banque acquise et le texte « N acquises ». Calculs dans `lib/stats.js` (D-54).
- Chaque étape : titre, résumé, barre de réussite, nombre de questions, bouton secondaire « Comprendre » (« Relire » une fois lu, s'il existe un contenu `comprendre`) et bouton « S'entraîner » (ou « Questions à venir »). Sous-titre : « Pour chaque étape : comprendre les notions, puis s'entraîner avec un QCM. »
- Badge de priorité avec sa signification écrite à côté (`PriorityBadge withLabel`) ; ailleurs, info-bulle au survol et texte lu par les lecteurs d'écran.
- Les tuiles s'appellent « Révision rapide » et « Toutes les questions » (anciennement « Examen complet », qui évoquait une épreuve).
- **Réviser tout le module** : sélecteur à deux positions « Tout le module / Déjà travaillés » (le second est désactivé tant qu'aucune session n'est terminée), puis des tuiles qui disent exactement ce qui va se passer et combien de temps ça prend (environ 30 s par question). La révision rapide (10 questions au hasard) n'apparaît que si la sélection dépasse 10 questions.
- Le panneau de révision indique le **niveau des questions** (Débutant, Intermédiaire, Avancé) avec la mention « S'adapte à votre niveau général et à vos révisions de ce module » (D-40).
- Mise en page sur une colonne sous 1024 px (panneau de révision avant le parcours).

### 8.4 ModulesView (onglet Modules)

```
Legendary DevOps                                                   (☾)
[⌂ Mon parcours] [▦ Modules] [📖 Codex]
Modules
Classés par priorité de candidature. Choisissez un module pour voir son parcours.
 P1 À maîtriser avant toute candidature   [carte] [carte] [carte]
 P2 Compréhension introductive suffisante  [carte] …
 P3 Culture technique                      [carte] …
```

- Écran d'**exploration** uniquement : pas de niveau, d'XP ni de chiffres globaux (ils sont sur Mon parcours, D-23, D-31, D-35).
- **Modules regroupés par priorité** (P1, P2, P3) avec la phrase d'explication de chaque priorité.
- **Carte module** : liseré et tuile aux couleurs du module, badge, description, nombre de questions, taux de réussite (ou « Pas encore commencé »), étapes travaillées. Un module sans question a une bordure en pointillés, sans liseré, avec « Questions à venir ».

### 8.5 JourneyView (onglet Mon parcours, page d'ouverture)

- **Prochaine étape conseillée** (`NextStepCard`, barre jaune à gauche) : **un seul bouton principal** sur l'écran (D-36). Calculée par `prochaineEtape` (`lib/parcours.js`), dans cet ordre : reprendre une session en cours (brouillon) → retravailler le point le plus faible (< 70 %) → lire « Comprendre » de la première étape non commencée, ou s'entraîner dessus si elle est déjà lue → consolider une étape sous 80 % → tout est maîtrisé (lien vers Modules). Étapes parcourues par priorité, puis dans l'ordre du fichier.
- Les autres actions de l'écran (« S'entraîner » des points à revoir…) sont des boutons secondaires.
- **Révision mélangée** (`MixedReviewCard`, D-55) : sous la prochaine étape, dès que deux modules P1 ont été travaillés et qu'au moins 10 questions sont disponibles. Bouton secondaire « Lancer une révision mélangée » : 15 questions tirées des étapes P1 déjà travaillées, tous modules confondus (`/quiz/revision-melangee`), avec la même priorité au non-acquis que les autres sessions. La session est enregistrée sous le module `revision-melangee` (pas de bonus de découverte) ; le bilan et le lien retour mènent à Mon parcours.
- En bas : lien « Relire « Par où commencer ? » » et bouton discret « Repartir de zéro » (fenêtre de confirmation, bouton « Non, je garde tout » sélectionné par défaut). Il efface progression, leçons lues, introduction et sessions en cours ; le thème est gardé (D-47).

- **Carte titre** (`LevelCard`, D-59) : titre lié à la maîtrise + emoji, prochain titre et ce qui manque (« 3 étapes P1 maîtrisées sur 18 nécessaires »), badges de branche, puis en second plan le niveau, l'XP total et la barre vers le niveau suivant.
- **Vue d'ensemble** : questions répondues au moins une fois / total, taux de réussite global, sessions terminées, modules commencés / modules disponibles. **Aucune série de jours** (D-22).
- **En cours d'acquisition** : étapes travaillées sous 70 %, triées par taux croissant, puis priorité, puis révision la plus ancienne ; 5 affichées au maximum ; bouton « Retenter ». Sans résultat : invitation à commencer par un module P1. Sans point faible : un mot de félicitation.
- **Progression par module** : les modules commencés d'abord, puis les autres par priorité ; **3 lignes visibles**, le reste derrière « Voir les N autres modules » (D-48).
- **Dernières sessions** : les 5 plus récentes (date, module, score, XP).
- Calculs dans `lib/stats.js` (`statsGlobales`, `pointsFaibles`, `statsModule`), couverts par `npm test`.

### 8.5 bis WelcomeView (« Par où commencer ? »)

- Affiché au premier lancement ; ensuite accessible depuis Mon parcours. Logo, bouton de thème discret.
- La méthode en trois temps : **Comprendre** (lire l'étape), **S'entraîner** (QCM), **Revoir** (ce qui reste fragile).
- Trois tuiles : « Commencer par les bases (P1) » (même destination que la prochaine étape conseillée), « Choisir un sujet » (Modules), « Parcourir le Codex ». Chaque choix mémorise que l'introduction a été vue (`devops-quiz-intro-vue`).

### 8.5 ter LearnView (étape « Comprendre »)

- Barre de lecture jaune en haut, qui avance avec le défilement. Ouvrir la page marque l'étape comme lue (`devops-quiz-comprendre-vus`, D-34).
- En-tête « Leçon · étape n sur N » avec le bandeau couleur du module, le résumé et trois pastilles : durée de lecture estimée, nombre d'idées clés, nombre de questions.
- « Dans cette leçon, tu vas apprendre à » : objectifs en cartes (deux colonnes).
- « Les idées clés » : frise verticale, une pastille jaune numérotée par idée, chaque idée dans sa carte, avec un bouton-pastille vers la fiche Codex (une même fiche une seule fois par page).
- Schéma dans un encadré brume, cases numérotées reliées par des flèches ; « En pratique » : exemple présenté comme une fenêtre de terminal avec bouton Copier ; « Si tu ne retiens qu'une chose » en grand dans l'encadré jaune.
- Fin de leçon : « Leçon terminée, bravo ! » avec quelques confettis quand on arrive en bas, puis le bouton principal « Me tester sur cette étape (N questions) » et la navigation vers l'étape précédente et la suivante (D-49).
- Changer d'étape ouvre une page neuve affichée depuis le haut (la vue a une clé par adresse dans `App.jsx`).

### 8.6 Codex

```
Legendary DevOps                                                   (☾)
[⌂ Mon parcours] [▦ Modules] [📖 Codex]
Codex
[🔍 Rechercher un terme ou une notion   ✕]  (Toutes 6) (Conteneurs 4) (Linux 2)
 A B C D E F G H I J … Z                      ← index collé en haut
6 termes
 [B]  ┌ carte ┐
 [C]  ┌ carte ┐ ┌ carte ┐
┌ [Linux]          ┐ ┌ [Conteneurs]     ┐ ┌ [Conteneurs]     ┐
│ Bash             │ │ Conteneur        │ │ docker ps        │
│ Définition sur   │ │ …                │ │ …                │
│ 3 lignes max     │ │                  │ │                  │
│ ▌printf '%s\n'   │ │ ▌docker run …    │ │ ▌docker ps -a    │
│ Lire la fiche    │ │ Lire la fiche    │ │ Lire la fiche    │
└──────────────────┘ └──────────────────┘ └──────────────────┘
        clic → fiche complète en modale (CodexModal)
```

- **Cartes groupées par lettre** : une ligne par lettre, la lettre (tuile bleue) dans la marge de gauche et ses cartes à droite (1, 2 ou 3 colonnes selon la largeur). Chaque carte : catégorie, terme, définition sur 3 lignes maximum, première ligne de l'exemple, « Lire la fiche ». Toute la carte est cliquable.
- **Index alphabétique A–Z** collé en haut pendant le défilement : les lettres présentes sont cliquables et font défiler jusqu'à leur groupe, les autres sont grisées. Les termes qui ne commencent pas par une lettre sont rangés sous « # » (D-25).
- **Fiche complète en modale** (`CodexModal` + `CodexCard`, les mêmes que pendant un QCM) : catégorie, terme, définition, encadré « Dans un pipeline CI/CD », exemple avec « Copier », « Voir aussi » enchaînés dans la modale avec « Retour à… », module d'origine (lien vers sa page depuis la page Codex), nombre de questions qui abordent le terme. `Échap`, la croix ou « Fermer » ferment la fiche.
- **Recherche** en temps réel, insensible à la casse et aux accents, sur le terme, la définition, le rôle CI/CD et l'exemple ; compteur « N résultats sur M ».
- **Filtres par catégorie** : pastilles à bascule avec le nombre de termes (D-17).
- **État vide** : « Aucun terme ne correspond à « … » » + « Effacer les filtres ».
- **Lien direct** : `/codex?terme=<id>` ouvre la page avec la fiche en modale ; la fermer retire le paramètre.

---

## 9. Système XP, niveaux et titres

Deux mesures distinctes (D-58, D-59) :
- **Le niveau** (1 à 50) compte l'effort : il monte avec l'XP, à chaque session.
- **Le titre** dit ce qui est maîtrisé : il dépend des étapes au statut « Maîtrisé » (D-54), jamais de l'XP.

### Niveau

`XP_requis(N) = round(80 + 0,9 × N²)` pour passer du niveau N au niveau N+1. Niveau maximum : 50. Calcul dans `shared/progression.js`.

Calibrage (simulation avec le vrai code et la vraie banque) : toute la banque menée à « Maîtrisé » donne environ 9 900 XP, soit le **niveau 29** ; chaque révision complète ajoute environ 4 800 XP ; le niveau 50 arrive après 6 révisions complètes. Chaque palier coûte moins que l'ancienne courbe (`100 × N^1,8`) : la mise à jour ne fait perdre aucun niveau.

| Niveau | XP pour le suivant | XP cumulé pour l'atteindre |
|---|---|---|
| 1 | 81 | 0 |
| 10 | 170 | 909 |
| 20 | 440 | 3 669 |
| 30 | 890 | 9 968 |
| 50 | — | 39 996 |

| Action | XP |
|---|---|
| Première bonne réponse à une question, selon sa difficulté | débutant +10, intermédiaire +15, avancé +20 |
| Bonne réponse à une question déjà tentée | la moitié (5, 8 ou 10) |
| Session à 100 %, **5 questions ou plus** | +5 par question |
| Session ≥ 80 %, 5 questions ou plus (non cumulable) | +2 par question |
| Première session terminée dans un module | +30 |

Le bonus est proportionnel à la taille de la session : rejouer une seule erreur ne rapporte plus 55 XP. L'XP n'est attribué qu'à la **fin** de la session. Le palier de difficulté adaptative (D-40) utilise le niveau avec des seuils ajustés à la nouvelle courbe (20 et 35).

### Titres (`src/lib/rangs.js`)

| Titre | Condition |
|---|---|
| 🧑‍💻 Stagiaire DevOps | au départ |
| 🌱 Stagiaire DevOps confirmé·e | la moitié des étapes P1 maîtrisées |
| 🔧 Junior DevOps | toutes les étapes P1 et la moitié des P2 maîtrisées |
| 🚀 Junior DevOps confirmé·e | toutes les étapes P1 et P2 maîtrisées |
| ⚡ Légende du DevOps | toutes les étapes maîtrisées et 80 % des questions avancées acquises |

Aucun titre ne promet plus que ce que le contenu vérifie : les anciens titres « DevOps Senior » à « Staff Engineer » sont supprimés. Un nouveau titre est fêté au bilan (confettis), avant le simple niveau gagné.

**Badges de branche** : « Kubernetes · bases » quand toutes les étapes d'un module sont maîtrisées, « Kubernetes · intermédiaire » quand, en plus, 80 % de ses questions avancées sont acquises. Affichés sur la carte du titre.

---

## 10. Catalogue des modules

Le catalogue initial (40 entrées du cours de Stéphane Robert) est regroupé en **16 modules**, dont les entrées deviennent des sous-modules (D-42). Chaque sous-module a son étape « Comprendre ».

| ID | Label | Prio | Sous-modules (questions) | Total |
|---|---|---|---|---|
| `linux-fondamentaux` | Linux — Fondamentaux DevSecOps | P1 | Arborescence & FHS (16) · Droits et permissions (16) · Services systemd & logs (16) | 48 |
| `linux-parcours` | Linux — Ligne de commande et administration | P1 | Fichiers, texte et pipes (16) · Utilisateurs, groupes et paquets (16) · SSH et accès distant (16) | 48 |
| `git` | Git — Versioning & Collaboration | P1 | Workflow & staging (16) · Branches, merge & rebase (16) · Dépôt distant & merge request (16) | 48 |
| `conteneurs-fondamentaux` | Conteneurs — Docker Fondamentaux | P1 | Commandes fondamentales (16) · Écrire un Dockerfile (16) · Volumes, réseaux & Compose (16) | 48 |
| `conteneurs-complement` | Conteneurs — Registres et sécurité | P1 | Registres, étiquettes & multi-stage (16) · Sécurité des images (16) | 32 |
| `scripting` | Scripting — Bash et Python | P1 | Scripts Bash (16) · Python pour l'automatisation (16) | 32 |
| `reseau` | Réseau — Les bases pour le DevOps | P1 | Adresses IP, sous-réseaux et ports (16) · DNS, HTTP et TLS (16) · Diagnostiquer un problème réseau (16) | 48 |
| `cloud` | Cloud — Notions et Azure | P1 | Les notions du cloud (16) · Organiser ses ressources dans Azure (16) | 32 |
| `cicd` | CI/CD — Fondamentaux et GitLab CI | P1 | Principes de la CI/CD (16) · Écrire un pipeline GitLab CI (16) · Variables, artefacts, cache et règles (16) | 48 |
| `iac-terraform` | Infrastructure as Code — Terraform | P1 | Les principes de l'IaC (16) · Terraform : init, plan, apply (16) · Écrire du HCL : ressources, variables, outputs (16) · State et modules (16) | 64 |
| `kubernetes` | Kubernetes — Orchestration et GitOps | P1 | Les objets de base (16) · Réseau et exposition (16) · Exploiter et diagnostiquer (16) · Déployer avec Helm et GitOps (16) | 64 |
| `culture-devops` | Culture DevOps | P2 | Les principes DevOps (16) · Mesurer et apprendre (16) | 32 |
| `gitlab-avance` | GitLab CI — Industrialisation et sécurité | P2 | Industrialiser ses pipelines (16) · Sécurité dans le pipeline (16) | 32 |
| `ansible` | Ansible — Gestion de configuration | P2 | Comprendre et démarrer (16) · Playbooks et rôles (16) | 32 |
| `observabilite` | Observabilité — Métriques, logs et traces | P2 | Les fondamentaux de l'observabilité (16) · Métriques avec Prometheus (16) · Tableaux de bord et alertes (16) · Logs avec Loki et traces avec OpenTelemetry (16) | 64 |
| `sre-plateforme` | SRE, Platform Engineering et dépannage | P2 | SRE : objectifs de fiabilité (16) · Platform Engineering (16) · Dépannage et gestion d'incident (16) | 48 |

**Total : 720 questions** (244 débutant, 296 intermédiaire, 180 avancé), soit 16 par étape, et **123 fiches Codex**. Les 372 questions ajoutées le 6 novembre (D-51) sont surtout des mises en situation.

Liens de cours : voir `lien_cours` de chaque module dans `dataApp.json` (base : https://www.stephane-robert.info/docs/).

---

## 11. Roadmap

### ✅ Phase 0 — Fondations (terminée)
- [x] Vite + React + Tailwind + Electron
- [x] `vite.config.js` : main en ESM, preload en CommonJS
- [x] `electron/main.js` : fenêtre, IPC, lecture de `dataApp.json`
- [x] `electron/preload.js` : bridge `window.electronAPI`
- [x] Router (HashRouter, 4 écrans + redirections)
- [x] Store Zustand
- [x] Logique partagée `shared/progression.js` + tests unitaires
- [x] Test de parcours Electron/navigateur (`npm run test:electron`)

### ✅ Phase 1 — Interface QCM (terminée)
- [x] QuizView, QuestionCard, AnswerChoice, FeedbackPanel
- [x] SidebarQuiz + TipPanel animé
- [x] useQuiz : navigation, brouillon repris après fermeture, sauvegarde unique par `id`
- [x] Sauvegarde via IPC, nouvelle tentative possible en cas d'échec
- [x] CodexModal (fiche sans quitter le QCM), QuizSummary (bilan)
- [x] ModuleView (choix court/long/sous-module, filtre « déjà pratiqués »)
- [x] Thème jour/nuit mémorisé
- [x] **Corrections du 2026-11-04** : badges de priorité sans style, bouton suivant hors écran (barre fixe), progression fausse, contraste de l'état grisé, thème géré en double + sélecteurs Zustand

### ✅ Phase 1.5 — Finitions QCM et page Module (terminée le 2026-11-04)
- [x] Lettres A–D sur les choix ; ordre des choix mélangé par session et figé dans le brouillon
- [x] Barre globale supprimée, bouton de thème dans l'en-tête de chaque écran
- [x] Phrase technique retirée de l'écran de question
- [x] Sidebar : score en direct, pastilles par question, difficulté
- [x] Boutons Codex libellés avec le nom du terme (feedback, modale, page Codex)
- [x] Reprise explicite d'un brouillon ; purge des brouillons de plus de 30 jours ou orphelins
- [x] Bilan : revoir mes erreurs, rejouer mes erreurs, durée lisible, sidebar masquée
- [x] Animation de passage de niveau
- [x] **Page Module refaite** : résumé du module (`resume`), notions clés, chiffres clés, lien vers le cours, parcours des sous-modules avec résumé et statut, tuiles « Révision rapide » / « Toutes les questions » (anciennement « Examen complet ») avec durée estimée
- [x] Dashboard : tuile et couleur de chaque module, barre des étapes travaillées
- [x] Liens externes ouverts dans le navigateur du système (`setWindowOpenHandler`)

### ✅ Phase 2 — Codex (terminée le 2026-11-04)
- [x] `LexiconView.jsx` renommé `CodexView.jsx` ; fiche extraite dans `components/codex/CodexCard.jsx`, partagée avec la modale du QCM
- [x] Grille de cartes, fiche complète en modale (format retenu après essai d'une mise en page liste + fiche, D-19)
- [x] Recherche insensible aux accents, compteur de résultats, état vide avec action
- [x] Filtres par catégorie en pastilles avec compteurs
- [x] « Voir aussi » : noms des termes, enchaînement dans la modale avec « Retour à… »
- [x] Lien direct `/codex?terme=<id>`
- [x] Bouton « Copier » sur les exemples, module d'origine et nombre de questions liées
- [x] Raccourcis clavier du QCM retirés (D-16)

### ✅ Phase 3 — Tableau de bord, statistiques et parcours (terminée le 2026-11-05)
- [x] Statistiques déplacées dans un onglet dédié ; écran Modules réservé à l'exploration ; onglets Modules / Statistiques / Codex (2026-11-05)
- [x] Série de jours retirée (2026-11-05, D-22)
- [x] Modules regroupés par priorité (P1, P2, P3) avec explication
- [x] Cartes modules : taux de réussite, étapes travaillées ; modules sans question en pointillés
- [x] `WeakPointsPanel` : sous-modules < 70 %, triés par urgence, bouton « Réviser » ; états « commencer » et « aucun point faible »
- [x] Vue d'ensemble : questions répondues, taux global, sessions, modules commencés
- [x] Carte niveau avec le prochain titre à débloquer
- [x] Tests unitaires des statistiques (statuts, points faibles, vue d'ensemble)

### ✅ Phase 4 — Qualité, sécurité et packaging (code terminé le 2026-11-05)
- [x] Electron 28 → **44** (version supportée) ; `vite-plugin-electron-renderer` retiré ; dépendances d'interface en `devDependencies`
- [x] `sandbox: true`, garde de navigation (`will-navigate`), CSP ajoutée au build
- [x] `electron-builder` : NSIS (`.exe`, x64) et DMG (x64 + arm64), `dataApp.json` en `extraResources` (modifiable après installation), sortie dans `release/`
- [x] Renommage : `name: legendary-devops`, `productName: Legendary DevOps`, dossier de données fixe + copie de l'ancienne progression
- [x] Icône de l'application (`build/icon.png`) et favicon (`public/icon.svg`)
- [x] Polices Inter et JetBrains Mono embarquées, `font-sans` appliqué
- [x] `npm run validate-data` (lancé automatiquement par `npm run build`) : erreurs bloquantes, avertissements pour le contenu à compléter
- [x] Nettoyage : fichiers et dossiers inutilisés, double persistance du thème, JSDoc du preload
- [ ] **Tester les installateurs** : `npm run dist:win` sur Windows, `npm run dist:mac` sur un Mac (installation, lancement, progression conservée, `dataApp.json` modifiable dans le dossier `resources/data`)
- [ ] *(Plus tard)* Signature de code Windows / macOS : sans signature, Windows SmartScreen et macOS Gatekeeper affichent un avertissement au premier lancement

### ✅ Phase 5 — Contenu (terminée le 2026-11-05)

- [x] 16 modules, 45 sous-modules, chacun avec son étape « Comprendre » (objectifs, notions, schéma, exemple, à retenir)
- [x] 348 questions (objectif 345), environ 40 % débutant, 40 % intermédiaire, 20 % avancé par module
- [x] 123 fiches Codex (objectif 80), toutes reliées aux questions et aux notions
- [x] Choix rééquilibrés : la bonne réponse n'est la plus longue que dans environ un tiers des questions (D-43)
- [x] `validate-data` sans erreur ni avertissement

Règles pour tout nouveau contenu : un `resume` de 2-3 phrases par module et sous-module, une étape `comprendre` par sous-module (D-34), la répartition des difficultés ci-dessus, des distracteurs plausibles et de longueur comparable à la bonne réponse, et des affirmations techniques vérifiées.

- [x] Banque élargie à 16 questions par étape (720 au total), `validate-data` refuse une étape de moins de 10 questions (D-51)

Pistes ensuite : viser une vingtaine de questions par étape pour plus de variété d'une session à l'autre.

### ✅ Phases A et B de l'audit du 14 décembre 2026

- [x] A : champ `extrait` (affichage, bilan, validation), difficultés définies, guide de rédaction, contrôle des astuces (D-56)
- [x] A : ressources externes par étape, premières ressources sur les 4 étapes Kubernetes (D-57)
- [x] A : 10 questions pilotes avec extrait (4 Docker, 6 Kubernetes)
- [x] B : maîtrise mesurée sur la dernière réponse, « Maîtrisé » = 80 % de la banque acquise (D-54)
- [x] B : révision mélangée des modules P1 (D-55)

### ✅ Phases C et D de l'audit du 14 décembre 2026

- [x] C : XP selon la difficulté, bonus proportionnel à la taille de la session, courbe recalibrée (D-58)
- [x] C : titres liés à la maîtrise, badges de branche, titres au-delà de l'objectif supprimés (D-59)
- [x] D : priorités revues (Les principes DevOps en P1, Grafana et alertes en P2) et 3 nouvelles étapes P1 de 16 questions : « Isolation et durcissement » (Linux), « TLS, certificats et reverse proxy » (Réseau), « Secrets dans la CI/CD » (D-60)
- [x] D : leçons, ressources et 8 fiches Codex pour ces étapes ; 17 questions avec extrait ; `validate-data` affiche la part d'extraits P1
- [x] D : extraits dans toutes les étapes P1 (30 à 36 % par étape) : 112 nouvelles questions de lecture et de diagnostic, 94 questions existantes complétées d'un extrait
- [x] Leçons : méthode en cinq temps (comprendre, reproduire, lab, quiz, sécurité), champs `a_reproduire` et `securite`, ressources vérifiées sur toutes les étapes (D-61)

### ✅ Phases E et F de l'audit du 14 décembre 2026

- [x] E : 6 étapes Kubernetes de 25 questions (150 au total, 69 avec extrait), dont « Jobs, volumes et pods multi-conteneurs » et « Sécuriser un cluster » (RBAC, NetworkPolicy, Pod Security, Trivy, Kyverno, Falco, kube-bench, Kubescape) ; 10 fiches Codex (D-62)
- [x] E : badge « Kubernetes · intermédiaire » atteignable, vérifié par un test sur les vraies données
- [x] F : chaque étape P2 a au moins 18 questions dont 2 avec extrait ; les leçons « Comprendre » tiennent lieu de « L'essentiel » (D-62)
- [ ] Relecture du contenu par la propriétaire du projet

---

## 12. Conventions de code

| Sujet | Règle |
|---|---|
| Composants | PascalCase (`AnswerChoice.jsx`) |
| Hooks | `use` + camelCase (`useQuiz.js`) |
| Store | camelCase + `Store` (`statsStore.js`) ; lecture **toujours via un sélecteur** (`useStatsStore(s => s.x)` ou `useShallow`) |
| IDs | modules et Codex en kebab-case ; questions `q-{module_court}-{NNN}` ; sous-modules `{module}-{court}` |
| Questions | Toujours 4 choix `a`–`d` |
| Styles | Classes Tailwind utilitaires ; classes communes dans `index.css` (`.panel`, `.button-primary`…) ; thème via `dark:` ; jamais de nom de classe construit dynamiquement |
| Animations | Framer Motion |
| Electron | Communication uniquement par IPC nommé via `window.electronAPI` ; aucun accès Node dans le renderer |
| Logique métier | Calculs de progression dans `shared/` (testables sans React ni Electron) |
| Langue des noms (D-38) | **Anglais** : composants, fichiers de vues et de composants, hooks, props React, gestionnaires (`JourneyView`, `PriorityBadge`, `onSelect`, `markUnderstood`). **Français** : données (`dataApp.json`, `progression.json`), logique métier (`shared/`, `src/lib/`), clés de données du store, clés `localStorage`, textes de l'interface (`prochaineEtape`, `comprendre_vus`, `priorite`). Pas de nom mélangé (`getTitre` → `titrePourNiveau`) |
| Mise en forme | Prettier (`npm run format`, vérification `npm run format:check`) : sans point-virgule, guillemets simples, 120 colonnes, virgules finales. `dataApp.json` et les `.md` ne sont pas reformatés |
| Tests de l'interface | `data-testid` en kebab-case anglais (`next-step`, `learn-practice`, `reviser-<sous-module>`) ; le test Electron utilise `scripts/fixtures/dataApp.test.json`, jamais le contenu réel |
| Avant de livrer | `npm run format` · `npm test` · `npm run lint` · `npm run build` (inclut `validate-data`) · `npm run test:electron` |
| Contenu | Après chaque modification de `dataApp.json` : `npm run validate-data` |
| Documentation | Toute décision structurante → ce fichier, section 13 |

---

### Difficulté adaptative (D-40)

Chaque module a un **palier** calculé dans `lib/difficulte.js` à partir du niveau général et du travail fait sur ce module :

| Palier | Condition (la première vraie l'emporte) |
|---|---|
| Avancé | au moins 4 sessions terminées sur le module **et** ≥ 80 % de réussite ; ou niveau ≥ 35, au moins 1 session et ≥ 70 % |
| Intermédiaire | au moins 2 sessions et ≥ 60 % ; ou niveau ≥ 20 (sans résultat sur le module, ou ≥ 50 %) |
| Débutant | sinon |

Le palier règle les **poids du tirage** (débutant / intermédiaire / avancé) : Débutant 6 / 3 / 1, Intermédiaire 2 / 5 / 3, Avancé 1 / 3 / 6. Aucune question n'est exclue : s'il manque des questions d'un niveau, les autres complètent. La session est ensuite triée de la plus facile à la plus difficile (démarrage en douceur), au hasard à l'intérieur d'une même difficulté. Le palier est figé au début de la session et affiché sur la page du module. Tests : `npm test`.

---

## 13. Journal des décisions

| # | Date | Décision | Raison |
|---|---|---|---|
| D-01 | 2026-11-04 | **Tailwind 3.4 conservé** (au lieu de la v4 visée au départ) | Tout le code repose sur `tailwind.config.js`, `@tailwind` et `@apply` en `@layer`. La v4 n'apporte aucune fonctionnalité utile au projet aujourd'hui ; migration possible plus tard avec l'outil officiel `@tailwindcss/upgrade` |
| D-02 | 2026-11-04 | electron-store 8 conservé | Compatible avec le build actuel ; la v10 est ESM-only |
| D-03 | 2026-11-04 | ~~Electron 28 à mettre à jour en Phase 4~~ — fait, voir D-26 | — |
| D-04 | 2026-11-04 | Score et XP calculés côté main à partir des réponses brutes, `id` de session unique | Pas de double crédit, pas de calcul de confiance dans le renderer |
| D-05 | 2026-11-04 | Écran **Module** ajouté (`/module/:moduleId`) | Choisir entre module entier, sous-module, QCM court ou long avant de lancer une session |
| D-06 | 2026-11-04 | « Lexique » renommé **« Codex »** dans l'interface ; clés JSON inchangées | Terme plus proche de l'univers informatique ; ne pas casser le contenu |
| D-07 | 2026-11-04 | Projet renommé **Legendary DevOps** (titre, en-tête, README) | Identité du projet ; `package.json` inchangé jusqu'à la migration de la Phase 4 |
| D-08 | 2026-11-04 | Thème jour/nuit sur toutes les vues, sidebar comprise | Cohérence visuelle ; remplace la sidebar toujours foncée de la maquette initiale |
| D-09 | 2026-11-04 | Brouillons de session dans `localStorage` | Données jetables, propres à l'appareil ; la progression reste dans electron-store |
| D-10 | 2026-11-04 | Codex consultable en modale pendant le QCM | Ne pas perdre le fil de la session |
| D-11 | 2026-11-04 | Champs `resume` ajoutés aux modules et sous-modules | `description` reste une liste courte pour les cartes ; `resume` explique en clair sur la page Module |
| D-12 | 2026-11-04 | Lancement d'une révision par tuiles explicites (« Révision rapide », « Examen complet ») au lieu d'un menu déroulant et de boutons court/long | Chaque action dit ce qu'elle lance et combien de temps elle prend |
| D-13 | 2026-11-04 | Sous-modules présentés comme un parcours numéroté (ordre du cours) | L'ordre des sous-modules suit la progression pédagogique ; le statut coloré montre où en est l'élève |
| D-14 | 2026-11-04 | Ordre des choix mélangé par session | Éviter la mémorisation de la position de la bonne réponse |
| D-15 | 2026-11-04 | Plus de barre globale ; thème dans l'en-tête de chaque écran | Récupérer de la hauteur, surtout pendant le QCM |
| D-16 | 2026-11-04 | Raccourcis clavier du QCM retirés | Peu utiles pour le public visé ; ils ajoutaient une aide à l'écran et de la logique pour un gain faible. La navigation clavier standard reste accessible |
| D-17 | 2026-11-04 | Codex : filtre par catégorie seulement, pas de filtre par module | Les catégories recoupent déjà les modules ; deux rangées de filtres embrouillaient la recherche. Le module figure sur chaque fiche |
| D-18 | 2026-11-04 | ~~Codex en deux colonnes (liste + fiche)~~ — remplacée par D-19 | — |
| D-19 | 2026-11-04 | **Codex en grille de cartes, fiche complète en modale** | Retour de l'équipe : les cartes sont plus intuitives qu'une page fixe avec une liste latérale. La modale réutilise la fiche du QCM, et « Voir aussi » n'y masque rien |
| D-20 | 2026-11-04 | Points faibles triés par taux, puis priorité, puis ancienneté de révision ; 5 affichés | Montrer d'abord ce qui rapporte le plus à retravailler, sans noyer l'élève |
| D-21 | 2026-11-04 | ~~Série de jours~~ — retirée, voir D-22 | — |
| D-22 | 2026-11-05 | **Aucune série de jours ni mécanique de régularité** | Interface AuDHD-friendly : la pression des *streaks* crée de l'anxiété et de la culpabilité après une pause. La progression ne se perd jamais |
| D-23 | 2026-11-05 | Statistiques dans un onglet dédié ; l'écran Modules sert à explorer | Le nombre de modules va augmenter : mêler chiffres et exploration surchargerait l'écran principal |
| D-24 | 2026-11-05 | Onglets Modules / Statistiques / Codex ; bouton de thème discret (icône seule), séparé de la navigation | Navigation et réglage d'affichage n'ont pas la même priorité |
| D-25 | 2026-11-05 | Codex : cartes groupées par lettre + index A–Z collé en haut | Se repérer dans une longue liste de termes sans tout parcourir |
| D-26 | 2026-11-05 | Electron **44** | Version supportée au 5 novembre 2026 (43, 44 et 45 sont maintenues) ; Node 24 |
| D-27 | 2026-11-05 | Dossier de données fixe `legendary-devops` + copie de l'ancien `devops-quiz` | Le nom affiché peut changer sans déplacer la progression ; l'ancienne progression est reprise sans être effacée |
| D-28 | 2026-11-05 | CSP injectée au build seulement | En développement, le rechargement à chaud de Vite utilise des scripts en ligne |
| D-31 | 2026-11-05 | La page de progression devient l'**accueil** (`/`) ; onglets Accueil / Modules / Codex ; Modules passe en `/modules` | Elle réunit progression, points à revoir et sessions : c'est le bon point de départ à chaque ouverture |
| D-32 | 2026-11-05 | **Identité « Parcours + soleil »** : piste B (indigo, lavande, Lexend, icône « notions reliées ») avec le jaune de la piste C à la place du vert ; le jaune signifie la progression ; priorités sans rouge ; thème par défaut = système | Choix de la propriétaire du projet après comparaison de trois pistes (audit du 5 novembre). Remplace l'apparence « outil de développeur » (gris/bleu Tailwind, mode nuit par défaut, icône infini) |
| D-33 | 2026-11-05 | Le dépôt Git est le dossier du projet côté **Windows**, piloté avec le Git de **WSL** via `/mnt/c/…` (`core.fileMode false`) ; npm et Electron restent côté Windows | Un seul dossier pour coder et versionner ; la clé SSH GitHub est configurée dans WSL, pas sous Windows. Usage personnel : la propriétaire est la principale testeuse |
| D-34 | 2026-11-05 | Étape **« Comprendre »** par sous-module (`comprendre` dans `dataApp.json`, page `LearnView`) : proposée en premier, jamais obligatoire ; l'étape lue est mémorisée localement | Apprendre avant d'être testée ; un QCM sans explication préalable met en échec. Pas de blocage : on peut aller directement au QCM |
| D-35 | 2026-11-05 | L'onglet Accueil devient **« Mon parcours »** (`JourneyView`) | « Accueil » ne disait rien du contenu ; « Statistiques » écarté (la page sert surtout à savoir quoi faire ensuite) |
| D-36 | 2026-11-05 | **Un seul bouton principal** sur Mon parcours : « Prochaine étape conseillée », calculée par `prochaineEtape` (reprendre → retravailler → comprendre/s'entraîner → consolider) | Éviter le choix à faire à chaque ouverture ; une seule action évidente (AuDHD) |
| D-37 | 2026-11-05 | Écran **« Par où commencer ? »** (`/bienvenue`) au premier lancement, puis accessible depuis Mon parcours | Expliquer la méthode Comprendre → S'entraîner → Revoir avant de montrer des chiffres vides |
| D-38 | 2026-11-05 | **Convention de nommage** : anglais pour le code d'interface React, français pour les données et la logique métier ; **Prettier** ajouté | Cohérence du code : les deux langues étaient mélangées au hasard (`AccueilView`, `getTitre`, `onReviser`) |
| D-39 | 2026-11-05 | Badges de priorité : composant `PriorityBadge` avec info-bulle (ou légende écrite sur la page Module) ; vocabulaire unique « Toutes les questions » | La signification de P1/P2/P3 n'était écrite que sur l'onglet Modules ; « Examen complet » subsistait à côté de « Toutes les questions » |
| D-40 | 2026-11-05 | **Difficulté adaptative** : palier par module (niveau général + sessions + réussite sur le module), tirage pondéré, session triée du plus facile au plus difficile | Demande de la propriétaire : les questions doivent évoluer de débutant à avancé avec le niveau et les révisions. Pondérer plutôt qu'exclure évite les sessions vides tant que le contenu avancé est mince |
| D-41 | 2026-11-05 | Info-bulle des badges lisible (texte 14 px, fond encre / blanc, s'ouvre vers la gauche sur les cartes) ; navigation « Étape précédente / suivante » sur « Comprendre », page affichée depuis le haut ; icône « Revoir » = loupe avec coche | Retours de test : info-bulle coupée par la carte, page ouverte en bas, pas de retour à l'étape précédente, icône circulaire peu parlante |
| D-42 | 2026-11-05 | Les 40 entrées du catalogue initial sont regroupées en **16 modules** (un par lot de la Phase 5), les entrées devenant des sous-modules | 40 modules de 3 à 8 questions auraient donné un écran Modules illisible et des sessions trop courtes ; 16 modules de 15 à 33 questions restent lisibles et permettent la difficulté adaptative |
| D-43 | 2026-11-05 | Les choix sont rééquilibrés pour que la bonne réponse ne se repère pas à sa longueur (la plus longue dans environ 34 % des cas, contre 81 % au premier jet) | Un QCM où « la plus longue est la bonne » ne mesure plus la compréhension |
| D-44 | 2026-11-05 | **Tutoiement** dans toute l'application (interface et contenu), textes réécrits pour être plus naturels ; « À retravailler » devient **« En cours d'acquisition »** | Demande de la propriétaire : les mots ont une importance, le vouvoiement et les tournures administratives donnaient un ton robotique |
| D-45 | 2026-11-05 | **Célébrations** : mot de félicitation varié à chaque bonne réponse, titre de bilan selon le score, confettis (composant `Celebration`, 1,8 s, sans son) pour une session à 80 % et plus, un niveau gagné ou une leçon terminée | Donner une récompense immédiate (dopamine) sans pression ni compte à rebours ; respect de « réduire les animations » |
| D-46 | 2026-11-05 | Fiches Codex : champ **`en_bref`** (phrase simple) et **`analogie`** facultative, affichés avant la définition technique | Les fiches commençaient par une définition de dictionnaire, peu claire pour un premier contact |
| D-47 | 2026-11-05 | Bouton **« Repartir de zéro »** dans Mon parcours (IPC `reset-progression`, confirmation obligatoire) | Pouvoir recommencer sans aller supprimer des fichiers dans %APPDATA% |
| D-48 | 2026-11-05 | Progression par module limitée à **3 lignes + « Voir plus »** | 16 modules d'un coup surchargeaient l'écran |
| D-49 | 2026-11-05 | Nouvelle mise en page de « Comprendre » (barre de lecture, frise des idées clés, terminal, bravo de fin) | L'ancienne page était une suite de blocs semblables, peu engageante |
| D-50 | 2026-11-06 | **Taille des sessions plafonnée** : 35 questions pour une session complète de module, 15 pour une étape, 10 pour la révision rapide (`tailleSession`). Le tirage favorise les questions jamais vues (×3), ratées à la dernière tentative (×2,5) ou sous 50 % (×2), et rend rares celles réussies deux fois à 80 % et plus (×0,3) ; la progression garde `derniere` par question | Demande de la propriétaire : « s'il y a 60 questions je vais devoir faire les 60 ». Revoir d'abord ce qui n'est pas acquis donne des sessions utiles sans tout refaire |
| D-51 | 2026-11-06 | **Banque élargie à 16 questions par étape** (720 au lieu de 348), surtout des mises en situation ; les nouveaux lots (`bq_*.py`) sont assemblés **après** les lots d'origine pour garder les identifiants des 348 questions existantes (et l'historique) ; `validate-data` refuse une étape de moins de 10 questions | Les sessions repassaient les mêmes questions, sans réflexion. Avec au moins 16 questions par étape, une session de 15 varie et peut privilégier le non-acquis |
| D-52 | 2026-11-06 | Page **« Mon objectif »** (`/objectif`) : choix du poste visé (stage DevOps, CI/CD, cloud/plateforme, SRE), jauge « Tes bases » sur le socle commun, barre « Quand postuler ? » (moyenne des étapes indispensables, repères 40 / 70 / 90 %, une étape indispensable sous 40 % bloque le repère « Tu peux postuler ») et liste des étapes à travailler. Une étape est acquise à 70 % de questions réussies (dernière réponse) | Demande de la propriétaire : savoir si elle doit encore travailler les bases, lesquelles, et quand commencer à postuler. Référentiel construit à partir d'offres de stage et d'alternance relevées en novembre 2026 |
| D-53 | 2026-11-06 | **Pas de percentile** (« top 40 % des candidat·es », « top 20 % des pairs ») | L'application est hors ligne et ne connaît aucune autre personne : un tel chiffre serait inventé. La barre se compare aux offres, ce qui est vérifiable ; l'explication est écrite sur la page |
| D-54 | 2026-12-14 | **Maîtrise sur la dernière réponse** : une question est acquise si la dernière réponse était juste (`questionAcquise`, partagée avec « Mon objectif ») ; le taux d'une étape porte sur ses questions vues ; « Maîtrisé » exige 80 % de toute la banque de l'étape acquise | Avec le taux cumulé, 2/10 puis 10/10 restait à 60 % (il fallait 30 bonnes réponses d'affilée) ; à l'inverse, une seule bonne réponse sur une étape peu vue pouvait afficher « Maîtrisé ». L'ancien historique sans `derniere` reste lu (au moins une réussite sur deux) |
| D-55 | 2026-12-14 | **Révision mélangée** des modules P1 déjà travaillés, proposée en action secondaire sur Mon parcours | En entretien, les questions arrivent sans dire de quel module elles viennent ; mélanger oblige à reconnaître le sujet. Seules les étapes déjà vues sont tirées, pour ne pas mettre en échec |
| D-56 | 2026-12-14 | Champ **`extrait`** sur les questions, niveaux de difficulté définis (reconnaître, appliquer, diagnostiquer) et guide de rédaction | Les questions de rappel ne mènent pas au niveau junior : il faut lire un Dockerfile, un manifeste ou une sortie `kubectl` et dire ce qui cloche |
| D-57 | 2026-12-14 | Champ **`ressources`** par étape (vidéo, cours, documentation, lab), affiché en fin de « Comprendre » | Méthode conseillée : comprendre avec une vidéo, reproduire dans un lab, puis se tester. L'application ne remplace pas la pratique, elle y renvoie |
| D-58 | 2026-12-14 | **XP recalibré** : gain selon la difficulté (10, 15, 20, moitié en révision), bonus proportionnel à la taille de la session (5 questions minimum), courbe `80 + 0,9 × N²` | L'ancienne courbe menait au niveau 7 à 9 pour tout le programme et le bonus fixe de 50 XP récompensait surtout les petites sessions. Les seuils de la difficulté adaptative suivent la courbe (20 et 35). Aucun niveau déjà atteint n'est perdu |
| D-59 | 2026-12-14 | **Titres liés à la maîtrise** (`lib/rangs.js`) : Stagiaire → Stagiaire confirmé·e → Junior → Junior confirmé·e → Légende ; badges de branche « bases » et « intermédiaire » | Un titre « Staff Engineer » au bout d'un QCM junior serait faux. Le niveau reste un compteur d'effort, le titre dit ce qui est acquis |
| D-60 | 2026-12-14 | **Phase D** : « Les principes DevOps » en P1, « Tableaux de bord et alertes » en P2 ; nouvelles étapes P1 sécurité Linux, TLS et reverse proxy, secrets en CI/CD | Culture DevOps, secrets et TLS reviennent dès le premier entretien junior ; Grafana s'apprend sur le poste. Conseils DevSecOps reçus : capabilities, namespaces, cgroups |
| D-61 | 2026-12-14 | **Leçons en cinq temps** : boutons de méthode, « À toi de reproduire », « Côté sécurité » après le quiz ; ressources vidéo (Xavki, Nana), cours (Stéphane Robert), lab (Killercoda, KodeKloud, Isovalent) | Méthode d'apprentissage recommandée par les conseils DevSecOps reçus ; liens vérifiés un par un |
| D-62 | 2026-12-14 | **Phases E et F** : 6 étapes Kubernetes de 25 questions alignées sur les domaines CKAD plus la sécurité ; 2 questions avec extrait par étape P2 | Rendre « Kubernetes intermédiaire » crédible ; les étapes P2 n'avaient aucun extrait |

## D-63 · Version téléphone synchronisée sur le Wi-Fi (1.2.0)

- Le PC fait référence. « Ouvrir sur mon téléphone » allume un serveur HTTP (`electron/telephone.js`, port 47610), éteint par défaut, qui sert `dist/` et deux routes : `GET /api/progression` et `POST /api/sync`.
- Accès : code aléatoire dans le QR code, gardé en cookie HttpOnly et dans l'adresse (raccourci iPhone). « Nouveau code » révoque les téléphones associés.
- Le téléphone garde sa progression en local et une file de sessions à envoyer (`src/lib/synchro.js`). Le PC rejoue chaque session avec sa date d'origine (`integrerSessions`) : la réponse la plus récente fixe « derniere », les tentatives s'additionnent, un identifiant déjà vu ne compte pas deux fois.
- Chaque résultat est daté et chaque session garde ses réponses brutes.
- Hors ligne : service worker (`public/sw.js`) en contexte sécurisé seulement, donc Android avec l'adresse du PC autorisée dans Chrome. Sur iPhone, il faut le Wi-Fi ; une session faite hors réseau attend dans la file.
- Mise en page téléphone : barre de quiz compacte sous `md`, onglets resserrés.

## D-64 · Simulateur « En combien de temps ? » (1.3.0)

- `src/lib/simulation.js` (testé) calcule, par étape d'un poste, le temps restant : leçon (180 mots/min, 6 min par exercice), vidéos et cours et lab (réglables) si l'étape n'est pas commencée, quiz (1 min par réponse × rythme × 1,15 de révisions) jusqu'au seuil de l'objectif (40, 70 ou 90 %), plus 20 h par projet perso.
- Affiché sur Mon objectif (`TimeSimulator.jsx`), réglages gardés dans le stockage local.

## D-65 · Paramètres et rappels d'encouragement (1.4.0)

- Page `/parametres` (`SettingsView.jsx`) : rappels (PC), tutos, thème, remise à zéro.
- `electron/rappels.js` (testé) : un rappel est dû après l'heure choisie, si l'intervalle (1, 2 ou 7 jours) depuis le dernier envoi est passé et, en option, si aucune session n'a eu lieu ce jour-là. Le processus principal vérifie chaque minute et envoie une `Notification`.
- Réglages dans `rappels.json` (electron-store). Arrière-plan : icône `Tray` quand rappels ou partage téléphone sont actifs ; fermer la fenêtre la cache. Lancement avec Windows : `setLoginItemSettings` avec `--arriere-plan`. Une seule instance (`requestSingleInstanceLock`).
- Pas de rappels sur le téléphone : la page le dit.
