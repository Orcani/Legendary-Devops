import test from 'node:test'
import assert from 'node:assert/strict'
import { enregistrerSession, calculerNiveauDepuisXP } from '../shared/progression.js'
import { questionsDisponibles, tirerQuestions } from '../src/lib/selection.js'
import { questionAcquise, maitriseEtape, evaluerPoste, evaluerSocle, prochainRepere } from '../src/lib/objectif.js'
const questions = Array.from({ length: 12 }, (_, i) => ({
  id: 'q' + i,
  module_id: 'm',
  sous_module_id: i < 6 ? 's1' : 's2',
  choix: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
  reponse_correcte: 'a',
}))
const make = (id, n = 2, correct = n) => ({
  id,
  module_id: 'm',
  duree_secondes: 10,
  answers: questions.slice(0, n).map((q, i) => ({ questionId: q.id, selectedChoice: i < correct ? 'a' : 'b' })),
})
test('premier passage, réponses et bonus parfait', () => {
  const r = enregistrerSession({}, make('first', 5), questions)
  // 5 × 10 XP + bonus 5 × 5 XP + découverte 30 XP
  assert.equal(r.session.xp_gagne, 105)
  assert.equal(r.progression.niveau, 2)
  assert.equal(r.progression.sessions.length, 1)
})
test('nouvelle tentative : 5 XP, compteurs et statistiques cumulés', () => {
  const first = enregistrerSession({}, make('first', 2, 1), questions)
  const next = enregistrerSession(first.progression, make('second'), questions)
  assert.equal(next.session.xp_reponses, 10)
  assert.equal(next.session.bonus_decouverte, 0)
  const { date, ...q1 } = next.progression.resultats_par_question.q1
  assert.deepEqual(q1, { tentatives: 2, reussites: 1, derniere: true })
  assert.ok(date, 'chaque résultat est daté')
  assert.equal(next.progression.stats_par_sous_module.s1.taux_reussite, 0.75)
})
test('80 % donne 2 XP de bonus par question, 100 % en donne 5', () => {
  const r = enregistrerSession({}, make('first', 5, 4), questions)
  assert.equal(r.session.bonus_reussite, 10)
  assert.equal(r.session.xp_gagne, 80)
  assert.equal(enregistrerSession({}, make('p', 10), questions).session.bonus_reussite, 50)
})
test('pas de bonus sous 5 questions : rejouer une erreur ne rapporte plus 55 XP', () => {
  const r = enregistrerSession({}, make('one', 1), questions)
  assert.equal(r.session.bonus_reussite, 0)
  assert.equal(r.session.xp_gagne, 40)
})
test('XP selon la difficulté, moitié pour une question déjà tentée', async () => {
  const { xpBonneReponse } = await import('../shared/progression.js')
  assert.equal(xpBonneReponse('debutant', false), 10)
  assert.equal(xpBonneReponse('intermediaire', false), 15)
  assert.equal(xpBonneReponse('avance', false), 20)
  assert.equal(xpBonneReponse('avance', true), 10)
  assert.equal(xpBonneReponse(undefined, false), 10)
})
test('nouvelle courbe : jamais plus chère que l’ancienne, aucun niveau perdu', async () => {
  const { xpRequis } = await import('../shared/progression.js')
  for (let n = 1; n < 50; n++) assert.ok(xpRequis(n) <= Math.round(100 * n ** 1.8), 'niveau ' + n)
})
test('un pourcentage arrondi à 80 % ne déclenche pas le bonus', () => {
  const many = Array.from({ length: 101 }, (_, i) => ({ ...questions[0], id: 'q' + i }))
  const s = {
    id: 'round',
    module_id: 'm',
    answers: many.map((q, i) => ({ questionId: q.id, selectedChoice: i < 80 ? 'a' : 'b' })),
  }
  assert.equal(enregistrerSession({}, s, many).session.bonus_reussite, 0)
})
test('réessai de la même session après redémarrage sans double crédit', () => {
  const first = enregistrerSession({}, make('same'), questions)
  const restored = JSON.parse(JSON.stringify(first.progression))
  assert.deepEqual(enregistrerSession(restored, make('same'), questions).progression, restored)
})
test('validation avant toute mutation', () => {
  const prog = enregistrerSession({}, make('first'), questions).progression
  const snapshot = structuredClone(prog)
  const bad = make('bad')
  bad.answers[1].questionId = 'unknown'
  assert.throws(() => enregistrerSession(prog, bad, questions))
  assert.deepEqual(prog, snapshot)
  assert.throws(() => enregistrerSession(prog, { ...bad, answers: [bad.answers[0], bad.answers[0]] }, questions))
})
test('persistance : sérialisation, relecture et nouveau gain', () => {
  const saved = JSON.stringify(enregistrerSession({}, make('a'), questions).progression)
  const next = enregistrerSession(JSON.parse(saved), make('b'), questions)
  assert.equal(next.progression.xp_total, 60)
  assert.equal(next.progression.sessions.length, 2)
})
test('niveau maximum et seuil exact', () => {
  assert.equal(calculerNiveauDepuisXP(80).niveau, 1)
  assert.equal(calculerNiveauDepuisXP(81).niveau, 2)
  assert.equal(calculerNiveauDepuisXP(1e9).niveau, 50)
})
const modules = [{ id: 'm', sous_modules: [{ id: 's1' }, { id: 's2' }] }]
test('sélections : module, sous-module, déjà pratiqués et sous-module inconnu', () => {
  const base = { questions, modules, resultats: { q0: { tentatives: 1 } }, moduleId: 'm' }
  assert.equal(questionsDisponibles(base).length, 12)
  assert.equal(questionsDisponibles({ ...base, sousModuleId: 's2' }).length, 6)
  assert.equal(questionsDisponibles({ ...base, scope: 'seen' }).length, 6)
  assert.equal(questionsDisponibles({ ...base, sousModuleId: 'unknown' }).length, 0)
  assert.equal(questionsDisponibles({ ...base, resultats: {}, scope: 'seen' }).length, 0)
})

test('tirage court limité à 10, long exhaustif, sans doublons ni mutation', () => {
  const original = structuredClone(questions)
  assert.equal(tirerQuestions(questions, 10).length, 10)
  assert.equal(tirerQuestions(questions, 0).length, 12)
  assert.equal(new Set(tirerQuestions(questions, 10).map(q => q.id)).size, 10)
  assert.equal(tirerQuestions(questions.slice(0, 2), 10).length, 2)
  assert.deepEqual(questions, original)
})

// --- Statistiques du tableau de bord (src/lib/stats.js) ---
test('statuts des étapes : dernière réponse, seuil 70 % et 80 % de la banque pour « Maîtrisé »', async () => {
  const { statutEtape } = await import('../src/lib/stats.js')
  assert.equal(statutEtape({ vues: 0, acquises: 0, nbQuestions: 16 }), 'non-commence')
  assert.equal(statutEtape({ vues: 4, acquises: 2, nbQuestions: 16 }), 'en-acquisition')
  assert.equal(statutEtape({ vues: 4, acquises: 3, nbQuestions: 16 }), 'en-progres')
  // Tout juste sur les questions vues, mais trop peu de la banque : pas encore maîtrisé.
  assert.equal(statutEtape({ vues: 4, acquises: 4, nbQuestions: 16 }), 'en-progres')
  assert.equal(statutEtape({ vues: 13, acquises: 13, nbQuestions: 16 }), 'maitrise')
})

test('maîtrise : un mauvais départ ne bloque plus, une réponse chanceuse ne suffit pas', async () => {
  const { statsSousModule } = await import('../src/lib/stats.js')
  const qs = Array.from({ length: 10 }, (_, i) => ({
    id: 'q' + i,
    choix: questions[0].choix,
    reponse_correcte: 'a',
    module_id: 'm',
    sous_module_id: 's',
  }))
  // Session 1 : 2 justes sur 10. Session 2 : 10 sur 10.
  let prog = {}
  const passer = (id, justes) => {
    const answers = qs.map((q, i) => ({ questionId: q.id, selectedChoice: i < justes ? 'a' : 'b' }))
    prog = enregistrerSession(prog, { id, module_id: 'm', answers }, qs).progression
  }
  passer('s1', 2)
  assert.equal(statsSousModule('s', qs, prog.resultats_par_question).statut, 'en-acquisition')
  passer('s2', 10)
  const s = statsSousModule('s', qs, prog.resultats_par_question)
  assert.equal(s.statut, 'maitrise')
  assert.equal(s.taux, 1)
  // Une seule bonne réponse sur une banque de 16 : en bonne voie, pas maîtrisé.
  const banque = Array.from({ length: 16 }, (_, i) => ({ id: 'b' + i, sous_module_id: 't' }))
  assert.equal(
    statsSousModule('t', banque, { b0: { tentatives: 1, reussites: 1, derniere: true } }).statut,
    'en-progres',
  )
})

test('ancien historique sans « derniere » : au moins une réussite sur deux', async () => {
  const { questionAcquise } = await import('../src/lib/stats.js')
  assert.equal(questionAcquise({ tentatives: 4, reussites: 1 }), false)
  assert.equal(questionAcquise({ tentatives: 2, reussites: 1 }), true)
  assert.equal(questionAcquise({ tentatives: 5, reussites: 5, derniere: false }), false)
  assert.equal(questionAcquise(undefined), false)
})

test('points faibles : sous 70 %, triés du plus bas au plus haut, non travaillés exclus', async () => {
  const { pointsFaibles } = await import('../src/lib/stats.js')
  const mods = [{ id: 'm', priorite: 'P1', sous_modules: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] }]
  const qs = ['a', 'b', 'c', 'd'].map(s => ({ id: 'q-' + s, module_id: 'm', sous_module_id: s }))
  const r = {
    'q-a': { tentatives: 4, reussites: 1, derniere: false },
    'q-b': { tentatives: 2, reussites: 1, derniere: false },
    'q-c': { tentatives: 2, reussites: 2, derniere: true },
  }
  assert.deepEqual(
    pointsFaibles(mods, qs, r).map(p => p.sousModule.id),
    ['a', 'b'],
  )
})

test('vue d’ensemble : questions répondues, taux global, modules non commencés', async () => {
  const { statsGlobales } = await import('../src/lib/stats.js')
  const mods = [
    { id: 'm1', sous_modules: [] },
    { id: 'm2', sous_modules: [] },
    { id: 'm3', sous_modules: [] },
  ]
  const qs = [
    { id: 'x', module_id: 'm1' },
    { id: 'y', module_id: 'm1' },
    { id: 'z', module_id: 'm2' },
  ]
  const g = statsGlobales(mods, qs, { x: { tentatives: 3, reussites: 2 }, y: { tentatives: 1, reussites: 1 } }, [
    { module_id: 'm1' },
  ])
  assert.equal(g.questionsRepondues, 2)
  assert.equal(g.taux, 0.75)
  // m3 n'a pas de question : il n'est pas compté comme « à découvrir »
  assert.deepEqual(
    g.modulesNonCommences.map(m => m.id),
    ['m2'],
  )
  assert.equal(g.modulesCommences, 1)
  assert.equal(g.modulesAvecQuestions, 2)
  // Aucune mécanique de série (choix AuDHD-friendly, D-22)
  assert.equal('serie' in g, false)
})

// --- Parcours conseillé (src/lib/parcours.js) ---
const MODULES_PARCOURS = [
  { id: 'git', priorite: 'P1', label: 'Git', sous_modules: [{ id: 'g1', label: 'Bases' }] },
  {
    id: 'linux',
    priorite: 'P1',
    label: 'Linux',
    sous_modules: [
      { id: 'l1', label: 'Arborescence', comprendre: { objectifs: ['x'] } },
      { id: 'l2', label: 'Droits' },
    ],
  },
  { id: 'cloud', priorite: 'P2', label: 'Cloud', sous_modules: [{ id: 'c1', label: 'Bases' }] },
]
const QUESTIONS_PARCOURS = [
  { id: 'q-g1', module_id: 'git', sous_module_id: 'g1' },
  { id: 'q-l1', module_id: 'linux', sous_module_id: 'l1' },
  { id: 'q-l2', module_id: 'linux', sous_module_id: 'l2' },
  { id: 'q-c1', module_id: 'cloud', sous_module_id: 'c1' },
]

test('prochaine étape : une session commencée passe avant tout', async () => {
  const { prochaineEtape } = await import('../src/lib/parcours.js')
  const e = prochaineEtape({
    modules: MODULES_PARCOURS,
    questions: QUESTIONS_PARCOURS,
    resultats: {},
    brouillons: [{ moduleId: 'linux', sousModuleId: 'l2', portee: 'all', mode: 'long', repondues: 3, total: 10 }],
  })
  assert.equal(e.type, 'reprendre')
  assert.match(e.lien, /^\/quiz\/linux\?mode=long&scope=all&submodule=l2&reprendre=1$/)
})

test('prochaine étape : un point faible passe avant une nouvelle étape', async () => {
  const { prochaineEtape } = await import('../src/lib/parcours.js')
  const e = prochaineEtape({
    modules: MODULES_PARCOURS,
    questions: QUESTIONS_PARCOURS,
    resultats: { 'q-l2': { tentatives: 4, reussites: 1 } },
  })
  assert.equal(e.type, 'reviser')
  assert.equal(e.lien, '/quiz/linux?submodule=l2&mode=long')
})

test('prochaine étape : première étape P1, « Comprendre » d’abord si pas encore lu', async () => {
  const { prochaineEtape } = await import('../src/lib/parcours.js')
  const r = { 'q-g1': { tentatives: 1, reussites: 1 } }
  const e1 = prochaineEtape({ modules: MODULES_PARCOURS, questions: QUESTIONS_PARCOURS, resultats: r })
  assert.equal(e1.type, 'comprendre')
  assert.equal(e1.lien, '/module/linux/comprendre/l1')
  const e2 = prochaineEtape({
    modules: MODULES_PARCOURS,
    questions: QUESTIONS_PARCOURS,
    resultats: r,
    comprendreVus: ['l1'],
  })
  assert.equal(e2.type, 'entrainer')
  assert.equal(e2.lien, '/quiz/linux?submodule=l1&mode=long')
})

test('prochaine étape : consolider puis terminé', async () => {
  const { prochaineEtape } = await import('../src/lib/parcours.js')
  // l2 a 4 questions : 3 acquises sur 3 vues = en bonne voie, pas encore maîtrisé (75 % de la banque).
  const questions = [
    ...QUESTIONS_PARCOURS,
    ...['b', 'c', 'd'].map(x => ({ id: 'q-l2' + x, module_id: 'linux', sous_module_id: 'l2' })),
  ]
  const juste = { tentatives: 1, reussites: 1, derniere: true }
  const r = Object.fromEntries(questions.map(q => [q.id, juste]))
  delete r['q-l2d']
  const e = prochaineEtape({ modules: MODULES_PARCOURS, questions, resultats: r })
  assert.equal(e.type, 'consolider')
  assert.match(e.detail, /3 questions sur 4 acquises/)
  assert.equal(
    prochaineEtape({ modules: MODULES_PARCOURS, questions, resultats: { ...r, 'q-l2d': juste } }).type,
    'termine',
  )
})

test('brouillons en cours : lus depuis le stockage, sans les brouillons vides ou en cours d’envoi', async () => {
  const { brouillonsEnCours, PREFIXE_BROUILLON } = await import('../src/lib/brouillons.js')
  const donnees = {
    [PREFIXE_BROUILLON + 'linux::all:short']: JSON.stringify({ ids: ['a', 'b'], answers: { a: {} }, startedAt: 2 }),
    [PREFIXE_BROUILLON + 'git:g1:all:long']: JSON.stringify({ ids: ['c'], answers: {}, startedAt: 3 }),
    [PREFIXE_BROUILLON + 'cloud::all:long']: JSON.stringify({
      ids: ['d'],
      answers: { d: {} },
      startedAt: 1,
      finishing: true,
    }),
    autre: 'x',
  }
  const stockage = { ...donnees, getItem: k => donnees[k] }
  const liste = brouillonsEnCours(stockage)
  assert.equal(liste.length, 1)
  assert.deepEqual(
    [liste[0].moduleId, liste[0].sousModuleId, liste[0].mode, liste[0].repondues],
    ['linux', null, 'short', 1],
  )
})

test('palier de difficulté : niveau général et révisions du module', async () => {
  const { palierDifficulte } = await import('../src/lib/difficulte.js')
  assert.equal(palierDifficulte({ niveau: 1, sessionsModule: 0, tauxModule: null }), 'debutant')
  assert.equal(palierDifficulte({ niveau: 1, sessionsModule: 2, tauxModule: 0.65 }), 'intermediaire')
  assert.equal(palierDifficulte({ niveau: 1, sessionsModule: 5, tauxModule: 0.5 }), 'debutant') // beaucoup révisé mais fragile
  assert.equal(palierDifficulte({ niveau: 21, sessionsModule: 0, tauxModule: null }), 'intermediaire') // nouveau module, bon niveau général
  assert.equal(palierDifficulte({ niveau: 21, sessionsModule: 1, tauxModule: 0.3 }), 'debutant')
  assert.equal(palierDifficulte({ niveau: 2, sessionsModule: 4, tauxModule: 0.85 }), 'avance')
  assert.equal(palierDifficulte({ niveau: 36, sessionsModule: 1, tauxModule: 0.75 }), 'avance')
})

test('tirage adapté : proportion selon le palier, du plus facile au plus difficile', async () => {
  const { tirerQuestionsAdaptees } = await import('../src/lib/difficulte.js')
  const pool = ['debutant', 'intermediaire', 'avance'].flatMap(d =>
    Array.from({ length: 30 }, (_, i) => ({ id: d + i, difficulte: d })),
  )
  let graine = 7
  const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647
  const compter = palier => {
    const n = { debutant: 0, intermediaire: 0, avance: 0 }
    for (let i = 0; i < 200; i++) for (const q of tirerQuestionsAdaptees(pool, 10, palier, hasard)) n[q.difficulte]++
    return n
  }
  const deb = compter('debutant'),
    av = compter('avance')
  assert.ok(deb.debutant > deb.intermediaire && deb.intermediaire > deb.avance)
  assert.ok(av.avance > av.intermediaire && av.intermediaire > av.debutant)
  const tirage = tirerQuestionsAdaptees(pool, 10, 'intermediaire', hasard)
  assert.equal(tirage.length, 10)
  assert.equal(new Set(tirage.map(q => q.id)).size, 10)
  const rangs = tirage.map(q => ['debutant', 'intermediaire', 'avance'].indexOf(q.difficulte))
  assert.deepEqual(
    rangs,
    [...rangs].sort((a, b) => a - b),
  )
  assert.equal(tirerQuestionsAdaptees(pool, 0, 'avance', hasard).length, 90) // « Toutes les questions »
})

test('tailles de session et priorité aux questions nouvelles ou ratées', async () => {
  const { tailleSession } = await import('../src/lib/selection.js')
  const { prioriteHistorique } = await import('../src/lib/difficulte.js')
  assert.equal(tailleSession({ mode: 'long', disponibles: 60 }), 35)
  assert.equal(tailleSession({ mode: 'long', sousModuleId: 'x', disponibles: 22 }), 15)
  assert.equal(tailleSession({ mode: 'long', sousModuleId: 'x', disponibles: 8 }), 8)
  assert.equal(tailleSession({ mode: 'short', disponibles: 60 }), 10)
  assert.equal(prioriteHistorique(undefined), 3)
  assert.equal(prioriteHistorique({ tentatives: 3, reussites: 2, derniere: false }), 2.5)
  assert.equal(prioriteHistorique({ tentatives: 3, reussites: 3, derniere: true }), 0.3)
})

test('objectif : étapes acquises, repères et étapes bloquantes', () => {
  assert.equal(questionAcquise(undefined), false)
  assert.equal(questionAcquise({ tentatives: 2, reussites: 1, derniere: false }), false)
  assert.equal(questionAcquise({ tentatives: 2, reussites: 1, derniere: true }), true)
  assert.equal(questionAcquise({ tentatives: 2, reussites: 1 }), true) // ancien historique sans « derniere »
  const modules = [
    {
      id: 'm',
      sous_modules: [
        { id: 's1', label: 'Un' },
        { id: 's2', label: 'Deux' },
      ],
    },
  ]
  const ok = ids => Object.fromEntries(ids.map(id => [id, { tentatives: 1, reussites: 1, derniere: true }]))
  assert.deepEqual(maitriseEtape('s1', questions, ok(['q0', 'q1', 'q2'])), {
    acquises: 3,
    total: 6,
    ratio: 0.5,
    commencee: true,
  })
  const poste = { indispensable: ['s1', 's2'], apprecie: [] }
  // Rien de fait : aucun repère, tout est à travailler.
  const vide = evaluerPoste(poste, modules, questions, {})
  assert.equal(vide.repere, null)
  assert.equal(prochainRepere(vide).id, 'bases')
  assert.equal(vide.aTravailler.length, 2)
  // s1 complet, s2 vide : moyenne 50 % → bases posées, mais s2 bloque « Tu peux postuler ».
  const moitie = evaluerPoste(poste, modules, questions, ok(['q0', 'q1', 'q2', 'q3', 'q4', 'q5']))
  assert.equal(moitie.repere.id, 'bases')
  assert.equal(moitie.bloquantes.length, 1)
  assert.equal(moitie.aTravailler[0].sousModule.id, 's2')
  // s1 complet, s2 à 4/6 (67 %) : moyenne 83 %, plus rien de bloquant → on peut postuler.
  const pret = evaluerPoste(poste, modules, questions, ok(['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9']))
  assert.equal(pret.prete, true)
  assert.equal(pret.repere.id, 'prete')
  assert.equal(prochainRepere(pret).id, 'solide')
  const socle = evaluerSocle(['s1', 's2', 'inconnu'], modules, questions, ok(['q0', 'q1', 'q2', 'q3', 'q4', 'q5']))
  assert.equal(socle.etapes.length, 2)
  assert.equal(socle.solide, false)
  assert.equal(socle.aConsolider[0].sousModule.id, 's2')
})

// --- Révision mélangée (D-55) ---
test('révision mélangée : questions des modules P1 déjà travaillés, session multi-modules sans bonus de découverte', async () => {
  const { REVISION_MELANGEE } = await import('../shared/progression.js')
  const { questionsRevisionMelangee, revisionMelangeeDisponible } = await import('../src/lib/selection.js')
  const mods = [
    { id: 'a', priorite: 'P1', sous_modules: [{ id: 'a1' }, { id: 'a2' }] },
    { id: 'b', priorite: 'P1', sous_modules: [{ id: 'b1' }] },
    { id: 'c', priorite: 'P2', sous_modules: [{ id: 'c1' }] },
  ]
  const qs = ['a1', 'a1', 'a2', 'b1', 'b1', 'c1'].map((sm, i) => ({
    id: 'm' + i,
    module_id: sm[0],
    sous_module_id: sm,
    choix: questions[0].choix,
    reponse_correcte: 'a',
  }))
  const resultats = {
    m0: { tentatives: 1, reussites: 1 },
    m3: { tentatives: 1, reussites: 0 },
    m5: { tentatives: 1, reussites: 1 },
  }
  const pool = questionsRevisionMelangee({ questions: qs, modules: mods, resultats })
  // a2 jamais vue et c1 en P2 : exclues.
  assert.deepEqual(
    pool.map(q => q.id),
    ['m0', 'm1', 'm3', 'm4'],
  )
  assert.equal(revisionMelangeeDisponible(pool), false) // moins de 10 questions
  const answers = pool.map(q => ({ questionId: q.id, selectedChoice: 'a' }))
  const { session } = enregistrerSession({}, { id: 'mix', module_id: REVISION_MELANGEE, answers }, qs)
  assert.equal(session.score, 4)
  assert.equal(session.bonus_decouverte, 0)
  // Hors révision mélangée, une question d'un autre module reste refusée.
  assert.throws(() => enregistrerSession({}, { id: 'x', module_id: 'a', answers }, qs), /inconnue/)
})

// --- Titres et badges liés à la maîtrise (D-59) ---
test('titres : stagiaire, confirmé·e à 50 % des P1, junior avec P1 + moitié des P2, légende avec les avancées', async () => {
  const { rangActuel, badgesBranches } = await import('../src/lib/rangs.js')
  const mods = [
    { id: 'k', label: 'Kubernetes — Orchestration', priorite: 'P1', sous_modules: [{ id: 'k1' }, { id: 'k2' }] },
    { id: 'o', label: 'Observabilité — Métriques', priorite: 'P2', sous_modules: [{ id: 'o1' }, { id: 'o2' }] },
  ]
  const qs = []
  for (const sm of ['k1', 'k2', 'o1', 'o2'])
    for (let i = 0; i < 5; i++)
      qs.push({ id: sm + '-' + i, module_id: sm[0], sous_module_id: sm, difficulte: i === 4 ? 'avance' : 'debutant' })
  const juste = { tentatives: 1, reussites: 1, derniere: true }
  // Une étape est maîtrisée avec 4 questions acquises sur 5 (80 %) : on laisse la question avancée de côté.
  const maitriser = (r, sm, avancee = false) => {
    for (let i = 0; i < (avancee ? 5 : 4); i++) r[sm + '-' + i] = juste
    return r
  }
  const rang = r => rangActuel({ modules: mods, questions: qs, resultats: r }).rang.id
  assert.equal(rang({}), 'stagiaire')
  assert.equal(rang(maitriser({}, 'k1')), 'stagiaire-confirme')
  const p1 = maitriser(maitriser({}, 'k1'), 'k2')
  assert.equal(rang(p1), 'stagiaire-confirme')
  assert.match(rangActuel({ modules: mods, questions: qs, resultats: p1 }).manque, /P2/)
  assert.equal(rang(maitriser({ ...p1 }, 'o1')), 'junior')
  const tout = maitriser(maitriser({ ...p1 }, 'o1'), 'o2')
  assert.equal(rang(tout), 'junior-confirme')
  const legende = ['k1', 'k2', 'o1', 'o2'].reduce((r, sm) => maitriser(r, sm, true), {})
  assert.equal(rang(legende), 'legende')
  // Badges : bases quand le module est maîtrisé, intermédiaire avec ses questions avancées.
  assert.deepEqual(
    badgesBranches({ modules: mods, questions: qs, resultats: p1 }).map(b => b.libelle),
    ['Kubernetes · bases'],
  )
  const k8sAvance = maitriser(maitriser({ ...p1 }, 'k1', true), 'k2', true)
  assert.deepEqual(
    badgesBranches({ modules: mods, questions: qs, resultats: k8sAvance }).map(b => b.libelle),
    ['Kubernetes · intermédiaire'],
  )
})

// --- Phase E : la branche Kubernetes réelle permet d'atteindre « intermédiaire » ---
test('Kubernetes : 6 étapes d’au moins 25 questions, badge intermédiaire atteignable, pas avant', async () => {
  const { readFileSync } = await import('node:fs')
  const { badgesBranches } = await import('../src/lib/rangs.js')
  const data = JSON.parse(readFileSync(new URL('../public/data/dataApp.json', import.meta.url), 'utf8'))
  const k8s = data.modules.find(m => m.id === 'kubernetes')
  const qs = data.questions.filter(q => q.module_id === 'kubernetes')
  assert.ok(k8s.sous_modules.length >= 6)
  for (const sm of k8s.sous_modules)
    assert.ok(qs.filter(q => q.sous_module_id === sm.id).length >= 25, sm.id + ' a moins de 25 questions')
  const juste = { tentatives: 1, reussites: 1, derniere: true }
  const badge = filtre => {
    const r = Object.fromEntries(qs.filter(filtre).map(q => [q.id, juste]))
    return badgesBranches({ modules: [k8s], questions: qs, resultats: r }).map(b => b.niveau)
  }
  assert.deepEqual(
    badge(() => true),
    ['intermediaire'],
  )
  assert.ok(!badge(q => q.difficulte !== 'avance').includes('intermediaire'))
})

// --- Synchronisation téléphone ↔ PC (D-63) ---
test('synchronisation : la réponse la plus récente gagne, les tentatives s’additionnent, aucun doublon', async () => {
  const { integrerSessions, dateDeSession } = await import('../shared/progression.js')
  const qs = [
    {
      id: 'q1',
      module_id: 'm',
      sous_module_id: 's1',
      difficulte: 'debutant',
      reponse_correcte: 'a',
      choix: ['a', 'b', 'c', 'd'].map(id => ({ id })),
    },
  ]
  const session = (id, choix, date) => ({
    id,
    module_id: 'm',
    duree_secondes: 5,
    date,
    answers: [{ questionId: 'q1', selectedChoice: choix }],
  })
  // Sur le PC : réponse juste à 10 h. Sur le téléphone, hors ligne : réponse fausse à 9 h, envoyée après.
  const midi = new Date('2026-12-15T12:00:00.000Z')
  const pc = enregistrerSession({}, session('pc', 'a'), qs, '2026-12-15T10:00:00.000Z').progression
  const r = integrerSessions(pc, [session('tel', 'b', '2026-12-15T09:00:00.000Z')], qs, midi)
  assert.deepEqual(r.acceptees, ['tel'])
  const q1 = r.progression.resultats_par_question.q1
  assert.equal(q1.tentatives, 2)
  assert.equal(q1.derniere, true, 'la réponse de 9 h ne remplace pas celle de 10 h')
  assert.equal(q1.date, '2026-12-15T10:00:00.000Z')
  assert.deepEqual(
    r.progression.sessions.map(s => s.id),
    ['tel', 'pc'],
    'sessions triées par date',
  )
  // Une réponse plus récente du téléphone remplace celle du PC.
  const r2 = integrerSessions(r.progression, [session('tel2', 'b', '2026-12-15T11:00:00.000Z')], qs, midi)
  assert.equal(r2.progression.resultats_par_question.q1.derniere, false)
  // Renvoyer les mêmes sessions (réseau coupé avant la réponse) ne change rien.
  const r3 = integrerSessions(
    r2.progression,
    [session('tel', 'b', '2026-12-15T09:00:00.000Z'), session('tel2', 'b', '2026-12-15T11:00:00.000Z')],
    qs,
    midi,
  )
  assert.equal(r3.progression.xp_total, r2.progression.xp_total)
  assert.equal(r3.progression.sessions.length, 3)
  // Une session invalide est refusée sans bloquer les autres ; une date dans le futur est ramenée à maintenant.
  const r4 = integrerSessions(
    r3.progression,
    [{ id: 'x', module_id: 'm', answers: [{ questionId: 'inconnue', selectedChoice: 'a' }] }],
    qs,
    midi,
  )
  assert.equal(r4.refusees.length, 1)
  const maintenant = new Date('2026-12-15T12:00:00.000Z')
  assert.equal(dateDeSession('2030-01-01T00:00:00Z', maintenant), maintenant.toISOString())
  assert.equal(dateDeSession('pas une date', maintenant), maintenant.toISOString())
  // Les réponses brutes sont gardées pour pouvoir rejouer une session.
  assert.deepEqual(r3.progression.sessions[0].answers, [{ questionId: 'q1', selectedChoice: 'b' }])
})

test('téléphone : la progression du PC fait foi, les sessions pas encore reçues sont rejouées par-dessus', async () => {
  const { apresReponsePC, sessionAEnvoyer } = await import('../src/lib/synchro.js')
  const qs = [
    {
      id: 'q1',
      module_id: 'm',
      sous_module_id: 's1',
      difficulte: 'debutant',
      reponse_correcte: 'a',
      choix: ['a', 'b', 'c', 'd'].map(id => ({ id })),
    },
  ]
  const s = (id, date) => ({
    id,
    module_id: 'm',
    duree_secondes: 3,
    date,
    answers: [{ questionId: 'q1', selectedChoice: 'a' }],
  })
  const pc = enregistrerSession({}, s('pc'), qs, '2026-12-01T08:00:00.000Z').progression
  const file = [s('envoyee', '2026-12-01T09:00:00.000Z'), s('pas-encore', '2026-12-01T10:00:00.000Z')]
  const r = apresReponsePC(pc, file, ['envoyee'], qs)
  assert.deepEqual(
    r.file.map(x => x.id),
    ['pas-encore'],
  )
  assert.deepEqual(
    r.progression.sessions.map(x => x.id),
    ['pc', 'pas-encore'],
  )
  assert.deepEqual(Object.keys(sessionAEnvoyer({ ...s('x'), score: 1, xp_gagne: 10 })).sort(), [
    'answers',
    'date',
    'duree_secondes',
    'id',
    'module_id',
  ])
})

test('téléphone : serveur Wi-Fi protégé par le code, synchronisation de bout en bout', async () => {
  const { creerServeurTelephone, adressesLocales } = await import('../electron/telephone.js')
  const os = await import('node:os')
  const path = await import('node:path')
  const fs = await import('node:fs')
  const { integrerSessions, normaliserProgression } = await import('../shared/progression.js')
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ldo-tel-'))
  fs.writeFileSync(path.join(dossier, 'index.html'), '<html><head><meta charset="UTF-8" /></head></html>')
  fs.writeFileSync(path.join(dossier, 'sw.js'), '// sw')
  const qs = [
    {
      id: 'q1',
      module_id: 'm',
      sous_module_id: 's1',
      difficulte: 'debutant',
      reponse_correcte: 'a',
      choix: ['a', 'b', 'c', 'd'].map(id => ({ id })),
    },
  ]
  let prog = normaliserProgression()
  const reglages = new Map()
  const activites = []
  const serveur = creerServeurTelephone({
    dossierApp: dossier,
    lireContenu: () => ({ questions: qs }),
    lireProgression: () => prog,
    integrer: sessions => {
      const r = integrerSessions(prog, sessions, qs)
      prog = r.progression
      return r
    },
    reglages: { get: k => reglages.get(k), set: (k, v) => reglages.set(k, v) },
    surActivite: e => activites.push(e),
    port: 47699,
  })
  const etat = await serveur.demarrer()
  try {
    const base = 'http://127.0.0.1:47699'
    const cle = reglages.get('cle')
    assert.ok(cle && cle.length >= 20, 'code d’accès aléatoire')
    assert.equal((await fetch(base + '/')).status, 401, 'sans code : refusé')
    assert.equal((await fetch(base + '/api/progression')).status, 401)
    assert.equal((await fetch(base + '/?cle=mauvais')).status, 401)
    assert.equal((await fetch(base + '/sw.js')).status, 200, 'le service worker reste accessible')
    assert.equal((await fetch(base + '/../package.json')).status, 401)
    const page = await fetch(base + '/?cle=' + cle)
    assert.equal(page.status, 200)
    assert.match(await page.text(), /name="ldo-mode" content="telephone"/)
    const cookie = page.headers.get('set-cookie').split(';')[0]
    assert.match(page.headers.get('set-cookie'), /HttpOnly/)
    const h = { cookie, 'Content-Type': 'application/json' }
    assert.notEqual(
      (await fetch(base + '/%2e%2e/%2e%2e/package.json', { headers: h })).status,
      200,
      'pas de sortie du dossier',
    )
    const sync = await fetch(base + '/api/sync', {
      method: 'POST',
      headers: h,
      body: JSON.stringify({
        sessions: [
          {
            id: 't1',
            module_id: 'm',
            duree_secondes: 4,
            date: '2026-12-15T09:00:00.000Z',
            answers: [{ questionId: 'q1', selectedChoice: 'a' }],
          },
        ],
      }),
    })
    const r = await sync.json()
    assert.deepEqual(r.acceptees, ['t1'])
    assert.equal(r.progression.sessions.length, 1)
    assert.equal(activites.length, 1, 'la fenêtre du PC est prévenue')
    assert.equal(
      (await (await fetch(base + '/api/progression', { headers: h })).json()).progression.xp_total,
      prog.xp_total,
    )
    // Nouveau code : l'ancien cookie ne passe plus.
    serveur.nouveauCode()
    assert.equal((await fetch(base + '/api/progression', { headers: h })).status, 401)
    assert.ok(Array.isArray(adressesLocales()))
    assert.equal(etat.actif, true)
  } finally {
    await serveur.arreter()
  }
  assert.deepEqual(
    adressesLocales({
      'vEthernet (WSL)': [{ family: 'IPv4', address: '172.20.0.1', internal: false }],
      'Wi-Fi': [{ family: 'IPv4', address: '192.168.1.20', internal: false }],
      lo: [{ family: 'IPv4', address: '127.0.0.1', internal: true }],
    }).map(a => a.ip),
    ['192.168.1.20', '172.20.0.1'],
    'la carte Wi-Fi passe avant les cartes virtuelles',
  )
})

test('simulateur : temps restant par activité, étapes commencées et projets', async () => {
  const { simulerPoste, REGLAGES_DEFAUT, HEURES_PAR_PROJET } = await import('../src/lib/simulation.js')
  const choix = ['a', 'b', 'c', 'd'].map(id => ({ id }))
  const questions = Array.from({ length: 10 }, (_, i) => ({
    id: 'q' + i,
    sous_module_id: 's1',
    reponse_correcte: 'a',
    choix,
  }))
  const modules = [
    {
      id: 'm',
      label: 'Module',
      sous_modules: [
        {
          id: 's1',
          comprendre: { notions: Array(180).fill('mot').join(' '), a_reproduire: ['un', 'deux'] },
          ressources: [{ type: 'video' }, { type: 'lab' }],
        },
      ],
    },
  ]
  const poste = { indispensable: ['s1', 'inconnue'], apprecie: [] }
  const base = { modules, questions, resultats: {}, aujourdhui: new Date(2026, 11, 15) }
  const r = simulerPoste(poste, { ...base, reglages: { ...REGLAGES_DEFAUT, projets: 0 } })
  // Leçon : 180 mots = 1 min + 2 exercices × 6 min ; 7 questions × 2,2 × 1,15 ; 60 min de vidéo ; 90 min de lab.
  assert.ok(Math.abs(r.heuresParPart.lecon * 60 - 13) < 0.01)
  assert.ok(Math.abs(r.heuresParPart.quiz * 60 - 7 * 2.2 * 1.15) < 0.01)
  assert.equal(r.heuresParPart.ressources, 1)
  assert.equal(r.heuresParPart.labs, 1.5)
  assert.equal(r.questionsRestantes, 7)
  assert.equal(r.etapes, 1)
  // Étape déjà lue : seuls les quiz restent. Projets : 20 h chacun.
  const lue = simulerPoste(poste, { ...base, comprendreVus: ['s1'], reglages: { ...REGLAGES_DEFAUT, projets: 2 } })
  assert.equal(lue.heuresParPart.lecon + lue.heuresParPart.ressources + lue.heuresParPart.labs, 0)
  assert.equal(lue.heuresParPart.projets, 2 * HEURES_PAR_PROJET)
  // Objectif déjà atteint : rien à faire sur l'étape.
  const resultats = Object.fromEntries(
    questions.slice(0, 7).map(q => [q.id, { tentatives: 1, reussites: 1, derniere: true }]),
  )
  const fait = simulerPoste(poste, { ...base, resultats, reglages: { ...REGLAGES_DEFAUT, projets: 0 } })
  assert.equal(fait.heures, 0)
  // Semaines et date d'arrivée suivent les heures par semaine.
  const s = simulerPoste(poste, { ...base, reglages: { ...REGLAGES_DEFAUT, projets: 1, heures: 10 } })
  assert.ok(Math.abs(s.semaines - s.heures / 10) < 1e-9)
  assert.ok(s.arrivee > base.aujourdhui)
})

test('rappels : heure, fréquence, pas de rappel si déjà révisé ce jour-là, messages adaptés', async () => {
  const { rappelDu, messageRappel, normaliserRappels, RAPPELS_DEFAUT } = await import('../electron/rappels.js')
  const r = { ...RAPPELS_DEFAUT, actif: true, heure: '18:30', frequence: 'quotidien' }
  const soir = new Date(2026, 11, 15, 19, 0)
  assert.equal(rappelDu({ reglages: { ...r, actif: false }, maintenant: soir }), false, 'éteint par défaut')
  assert.equal(rappelDu({ reglages: r, maintenant: new Date(2026, 11, 15, 18, 0) }), false, 'avant l’heure')
  assert.equal(rappelDu({ reglages: r, maintenant: soir }), true)
  assert.equal(
    rappelDu({ reglages: r, dernierEnvoi: new Date(2026, 11, 15, 18, 31), maintenant: soir }),
    false,
    'un seul par jour',
  )
  assert.equal(rappelDu({ reglages: r, dernierEnvoi: new Date(2026, 11, 14, 18, 31), maintenant: soir }), true)
  assert.equal(
    rappelDu({ reglages: { ...r, frequence: 'hebdo' }, dernierEnvoi: new Date(2026, 11, 10), maintenant: soir }),
    false,
  )
  assert.equal(
    rappelDu({ reglages: { ...r, frequence: 'hebdo' }, dernierEnvoi: new Date(2026, 11, 8), maintenant: soir }),
    true,
  )
  const revise = new Date(2026, 11, 15, 9, 0)
  assert.equal(rappelDu({ reglages: r, derniereSession: revise, maintenant: soir }), false, 'déjà révisé aujourd’hui')
  assert.equal(rappelDu({ reglages: { ...r, siPause: false }, derniereSession: revise, maintenant: soir }), true)
  assert.equal(normaliserRappels({ heure: '25:00', frequence: 'x' }).heure, '18:30')
  assert.equal(normaliserRappels({ frequence: 'x' }).frequence, 'quotidien')
  assert.match(messageRappel({ sessions: [] }, soir).titre, /première session/)
  const prog = jours => ({ xp_total: 420, sessions: [{ date: new Date(2026, 11, 15 - jours, 10).toISOString() }] })
  assert.match(messageRappel(prog(5), soir).titre, /reprend/)
  assert.match(messageRappel(prog(2), soir).titre, /2 jours/)
  assert.ok(messageRappel(prog(1), soir).texte.length > 10)
})
