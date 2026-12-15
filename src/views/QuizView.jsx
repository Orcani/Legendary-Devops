import { useCallback, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useShallow } from 'zustand/react/shallow'
import { History } from 'lucide-react'
import useStatsStore from '../store/statsStore'
import useQuiz from '../hooks/useQuiz'
import { questionsDisponibles, questionsRevisionMelangee, tailleSession, MAX_SESSION_ETAPE } from '../lib/selection'
import { REVISION_MELANGEE } from '../../shared/progression'
import { palierModule } from '../lib/difficulte'
import SidebarQuiz from '../components/quiz/SidebarQuiz'
import QuestionCard from '../components/quiz/QuestionCard'
import QuizSummary from '../components/quiz/QuizSummary'
import CodexModal from '../components/codex/CodexModal'

export default function QuizView() {
  const { moduleId } = useParams()
  const [params] = useSearchParams()
  const { modules, questions, resultats_par_question, saveSession, niveau, sessions } = useStatsStore(
    useShallow(s => ({
      modules: s.modules,
      questions: s.questions,
      resultats_par_question: s.resultats_par_question,
      saveSession: s.saveSession,
      niveau: s.niveau,
      sessions: s.sessions,
    })),
  )
  const melangee = moduleId === REVISION_MELANGEE
  const module = modules.find(m => m.id === moduleId)
  const submoduleId = params.get('submodule')
  const scope = params.get('scope') === 'seen' ? 'seen' : 'all'
  const mode = params.get('mode') === 'short' ? 'short' : 'long'
  // La sélection reste figée pendant la session, même lorsque la sauvegarde actualise les stats.
  const [pool] = useState(() =>
    (melangee ? questionsRevisionMelangee : questionsDisponibles)({
      questions,
      modules,
      resultats: resultats_par_question,
      moduleId,
      sousModuleId: submoduleId,
      scope,
    }),
  )
  const [history] = useState(() => resultats_par_question)
  const [level] = useState(() =>
    palierModule({ moduleId, niveau, sessions, questions, resultats: resultats_par_question }),
  )
  const [codexTerm, setCodexTerm] = useState(null)
  const closeCodex = useCallback(() => setCodexTerm(null), [])
  const label = melangee
    ? 'Révision mélangée'
    : submoduleId
      ? module?.sous_modules.find(sm => sm.id === submoduleId)?.label
      : module?.label
  // `reprendre=1` (bouton « Reprendre » de Mon parcours) : reprise directe, sans redemander.
  const quiz = useQuiz({
    moduleId,
    questions: pool,
    limit: melangee
      ? Math.min(MAX_SESSION_ETAPE, pool.length)
      : tailleSession({ mode, sousModuleId: submoduleId, disponibles: pool.length }),
    level,
    history,
    autoResume: params.get('reprendre') === '1',
    sessionKey: [moduleId, submoduleId || '', scope, mode].join(':'),
    onSaveSession: saveSession,
  })

  if (!pool.length)
    return (
      <main className="page">
        <h1 className="text-2xl font-bold">Pas encore de questions ici</h1>
        <Link className="button-primary mt-4" to={module ? '/module/' + moduleId : '/modules'}>
          Revenir au module
        </Link>
      </main>
    )

  // Bilan : pleine largeur, sans la sidebar de progression.
  if (quiz.isFinished)
    return (
      <main className="page">
        <QuizSummary
          summary={quiz.sessionSummary}
          moduleLabel={label}
          moduleId={melangee ? null : moduleId}
          mistakes={quiz.mistakes}
          onRestart={quiz.restartQuiz}
          onReplayMistakes={quiz.replayMistakes}
        />
        {codexTerm && <CodexModal key={codexTerm} termId={codexTerm} onClose={closeCodex} />}
      </main>
    )

  // Session interrompue : reprendre ou recommencer, jamais de reprise silencieuse.
  if (quiz.pendingResume)
    return (
      <main className="page flex items-center justify-center">
        <section className="panel max-w-lg w-full text-center" data-testid="resume-prompt">
          <History size={32} className="mx-auto text-blue-500" aria-hidden="true" />
          <h1 className="text-2xl font-bold mt-4">Tu avais commencé cette session</h1>
          <p className="muted mt-2">
            {label} : tu en étais à {quiz.answeredCount} question{quiz.answeredCount > 1 ? 's' : ''} sur{' '}
            {quiz.totalQuestions}. On continue, ou on repart du début ?
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <button className="button-primary" onClick={quiz.resumeSession} autoFocus>
              Reprendre la session
            </button>
            <button className="button-secondary" onClick={() => quiz.restartQuiz()}>
              Repartir du début
            </button>
          </div>
        </section>
      </main>
    )

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
      <SidebarQuiz
        moduleLabel={label}
        moduleId={melangee ? null : moduleId}
        currentIndex={quiz.currentIndex}
        totalQuestions={quiz.totalQuestions}
        answeredCount={quiz.answeredCount}
        results={quiz.results}
        correctCount={quiz.correctCount}
        incorrectCount={quiz.incorrectCount}
        difficulty={quiz.currentQuestion?.difficulte}
        tip={quiz.currentQuestion?.astuce}
        showTip={quiz.showTip}
        onToggleTip={quiz.toggleTip}
      />
      {/* Colonne : zone de question défilante + barre d'action fixe en bas, toujours visible. */}
      <main className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-10">
          <div className="max-w-3xl mx-auto">
            {quiz.draftError && (
              <p role="alert" className="mb-4">
                {quiz.draftError}
              </p>
            )}
            <QuestionCard
              question={quiz.currentQuestion}
              choices={quiz.currentChoices}
              selectedChoice={quiz.selectedChoice}
              onSelectChoice={quiz.selectChoice}
              onOpenCodex={setCodexTerm}
            />
            {quiz.saveError && (
              <div role="alert" className="panel mt-6">
                <p>Échec de sauvegarde : {quiz.saveError}. Tes réponses sont gardées, tu peux réessayer.</p>
                <button className="button-primary mt-3" onClick={quiz.retrySave} disabled={quiz.isSaving}>
                  Réessayer la sauvegarde
                </button>
              </div>
            )}
          </div>
        </div>
        <footer className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 sm:px-6 md:px-10 py-3 md:py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
            <p className="muted text-sm">{quiz.isAnswered ? '' : 'Choisis une réponse pour continuer.'}</p>
            <button className="button-primary" disabled={!quiz.isAnswered || quiz.isSaving} onClick={quiz.nextQuestion}>
              {quiz.isSaving
                ? 'Sauvegarde…'
                : quiz.finishing
                  ? 'Réessayer la sauvegarde'
                  : quiz.currentIndex + 1 === quiz.totalQuestions
                    ? 'Terminer la session'
                    : 'Question suivante'}
            </button>
          </div>
        </footer>
      </main>
      {codexTerm && <CodexModal key={codexTerm} termId={codexTerm} onClose={closeCodex} />}
    </div>
  )
}
