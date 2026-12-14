import { NIVEAU_MAX } from '../../../shared/progression'

/**
 * Titre (lié à la maîtrise, D-59), ce qui manque pour le suivant, badges de branche,
 * puis niveau et XP en second plan : un compteur d'effort, pas une mesure de compétence.
 */
export default function LevelCard({ level, totalXp, levelXp, nextLevelXp, rank, badges = [] }) {
  const pct = nextLevelXp ? Math.min(100, Math.round((levelXp / nextLevelXp) * 100)) : 100
  return (
    <section className="panel flex flex-col justify-between gap-5" aria-label="Titre et niveau" data-testid="rank-card">
      <div>
        <p className="muted text-sm">Ton titre</p>
        <h2 className="text-2xl font-bold mt-1" data-testid="rank-title">
          <span aria-hidden="true">{rank.rang.emoji}</span> {rank.rang.titre}
        </h2>
        {rank.suivant ? (
          <p className="muted text-sm mt-2">
            Prochain titre : <span aria-hidden="true">{rank.suivant.emoji}</span>{' '}
            <span className="font-semibold">{rank.suivant.titre}</span> · {rank.manque}
          </p>
        ) : (
          <p className="muted text-sm mt-2">Tout est maîtrisé, questions avancées comprises. Bravo !</p>
        )}
        {badges.length > 0 && (
          <ul className="flex flex-wrap gap-2 mt-4" aria-label="Branches maîtrisées" data-testid="branch-badges">
            {badges.map(b => (
              <li
                key={b.module.id}
                className={
                  'text-xs font-semibold px-2.5 py-1 rounded-lg ' +
                  (b.niveau === 'intermediaire'
                    ? 'bg-soleil-clair text-encre'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300')
                }
              >
                {b.libelle}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <div className="flex justify-between gap-4 text-sm mb-2">
          <span className="muted">
            {level === NIVEAU_MAX
              ? 'Niveau ' + NIVEAU_MAX + ', le maximum'
              : 'Niveau ' + level + ' · ' + levelXp + ' / ' + nextLevelXp + ' XP vers le niveau ' + (level + 1)}
          </span>
          <strong className="text-blue-600 dark:text-blue-400 whitespace-nowrap" data-testid="total-xp">
            {totalXp} XP
          </strong>
        </div>
        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full rounded-full bg-soleil transition-all" style={{ width: pct + '%' }} />
        </div>
      </div>
    </section>
  )
}
