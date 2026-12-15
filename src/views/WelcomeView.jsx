import { Link } from 'react-router-dom'
import { useShallow } from 'zustand/react/shallow'
import {
  BookOpen,
  BookOpenCheck,
  FlaskConical,
  Hand,
  LayoutGrid,
  ListChecks,
  Route,
  ShieldCheck,
  Target,
} from 'lucide-react'
import useStatsStore from '../store/statsStore'
import { prochaineEtape } from '../lib/parcours'
import ThemeToggle from '../components/shared/ThemeToggle'

const ETAPES = [
  {
    icone: BookOpenCheck,
    titre: 'Comprendre',
    texte: 'Une courte leçon : les idées clés, un schéma, un exemple concret et l’essentiel à retenir.',
  },
  {
    icone: Hand,
    titre: 'Reproduire',
    texte: 'Les manipulations à refaire toi-même pour que la leçon rentre vraiment.',
  },
  {
    icone: FlaskConical,
    titre: 'Pratiquer en lab',
    texte: 'Des vidéos, des cours et des labs gratuits, choisis pour cette étape.',
  },
  {
    icone: ListChecks,
    titre: 'Te tester',
    texte: 'Un QCM corrigé et expliqué tout de suite. Tes erreurs reviennent dans Mon parcours.',
  },
  {
    icone: ShieldCheck,
    titre: 'Côté sécurité',
    texte: 'Le bon réflexe de sécurité à garder pour chaque sujet.',
  },
]

/** Premier lancement (ou à la demande) : comment fonctionne l'application et par où commencer. */
export default function WelcomeView() {
  const { modules, questions, resultats, comprendreVus, markIntroSeen } = useStatsStore(
    useShallow(s => ({
      modules: s.modules,
      questions: s.questions,
      resultats: s.resultats_par_question,
      comprendreVus: s.comprendre_vus,
      markIntroSeen: s.markIntroSeen,
    })),
  )
  const premiere = prochaineEtape({ modules, questions, resultats, comprendreVus })

  return (
    <main className="page" data-testid="welcome">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
            <img src={import.meta.env.BASE_URL + 'icon.svg'} alt="" width="32" height="32" className="w-8 h-8" />
            Legendary DevOps
          </span>
          <ThemeToggle subtle />
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-12">Par où commencer ?</h1>
        <p className="mt-3 text-lg leading-relaxed max-w-prose text-slate-700 dark:text-slate-300">
          Ici, tu apprends le DevOps et le DevSecOps à ton rythme, sans chrono et sans pression. Chaque étape suit la
          même méthode en cinq temps.
        </p>

        <ol className="panel mt-8 divide-y divide-slate-200 dark:divide-slate-700 py-1">
          {ETAPES.map(({ icone: Icone, titre, texte }, i) => (
            <li key={titre} className="flex items-start gap-4 py-3">
              <span
                className="w-9 h-9 shrink-0 rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-200 flex items-center justify-center"
                aria-hidden="true"
              >
                <Icone size={18} />
              </span>
              <div>
                <h2 className="font-bold">
                  {i + 1}. {titre}
                </h2>
                <p className="muted text-sm mt-0.5 leading-relaxed">{texte}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="text-xl font-bold mt-12">Par quoi tu veux commencer ?</h2>
        <div className="mt-4 space-y-3">
          <Link to={premiere.lien} onClick={markIntroSeen} className="tile tile-primary">
            <Route size={22} aria-hidden="true" className="shrink-0" />
            <span className="flex-1">
              <span className="block font-bold text-base">Commencer par les bases</span>
              <span className="block text-sm opacity-90">
                On te guide étape par étape. Première étape : {premiere.titre}
              </span>
            </span>
          </Link>
          <Link to="/objectif" onClick={markIntroSeen} className="tile tile-secondary">
            <Target size={22} aria-hidden="true" className="shrink-0" />
            <span className="flex-1">
              <span className="block font-bold text-base">Choisir mon objectif</span>
              <span className="block text-sm muted">
                Socle commun, puis stage DevOps, CI/CD, Cloud, SRE ou DevSecOps : ce que demandent les offres et le
                temps qu’il te faut
              </span>
            </span>
          </Link>
          <Link to="/modules" onClick={markIntroSeen} className="tile tile-secondary">
            <LayoutGrid size={22} aria-hidden="true" className="shrink-0" />
            <span className="flex-1">
              <span className="block font-bold text-base">Choisir moi-même un sujet</span>
              <span className="block text-sm muted">Tous les modules, de Linux à Kubernetes et la cybersécurité</span>
            </span>
          </Link>
          <Link to="/codex" onClick={markIntroSeen} className="tile tile-secondary">
            <BookOpen size={22} aria-hidden="true" className="shrink-0" />
            <span className="flex-1">
              <span className="block font-bold text-base">Feuilleter le Codex</span>
              <span className="block text-sm muted">Le petit dictionnaire du DevOps, expliqué simplement</span>
            </span>
          </Link>
        </div>

        <p className="mt-8 text-sm muted max-w-prose">
          Aussi dans l’appli : réviser sur ton téléphone grâce au bouton en haut, et régler des rappels d’encouragement
          dans les paramètres (la roue dentée).
        </p>

        <p className="mt-4 text-sm">
          <Link className="text-blue-600 dark:text-blue-400 hover:underline" to="/" onClick={markIntroSeen}>
            Voir Mon parcours
          </Link>
        </p>
      </div>
    </main>
  )
}
