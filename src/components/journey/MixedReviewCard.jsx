import { Link } from 'react-router-dom'
import { Shuffle } from 'lucide-react'
import { REVISION_MELANGEE } from '../../../shared/progression'

/**
 * Révision mélangée (D-55) : 15 questions tirées de tous les modules P1 déjà travaillés.
 * Action secondaire (bouton en contour) : la prochaine étape conseillée reste l'action principale.
 */
export default function MixedReviewCard({ nbModules, nbQuestions }) {
  return (
    <section className="panel flex flex-wrap items-center gap-5" data-testid="mixed-review">
      <span
        className="w-12 h-12 shrink-0 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
        aria-hidden="true"
      >
        <Shuffle size={22} />
      </span>
      <div className="flex-1 min-w-[14rem]">
        <h2 className="text-lg font-bold">Révision mélangée</h2>
        <p className="muted text-sm mt-1">
          Des questions de tes {nbModules} modules P1 déjà travaillés, dans le désordre, comme en entretien. Environ 8
          min.
        </p>
        <p className="muted text-xs mt-1">{nbQuestions} questions possibles</p>
      </div>
      <Link className="button-secondary" to={'/quiz/' + REVISION_MELANGEE + '?mode=long'}>
        Lancer une révision mélangée
      </Link>
    </section>
  )
}
