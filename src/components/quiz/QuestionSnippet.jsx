import { LANGAGES_EXTRAIT } from '../../../shared/contenu'

/**
 * Extrait à lire avant de répondre : manifeste, Dockerfile, pipeline, log ou sortie de commande.
 * Affiché comme le terminal de l'étape « Comprendre », sans coloration (lisible et sans dépendance).
 */
export default function QuestionSnippet({ snippet }) {
  if (!snippet?.code) return null
  const libelle = snippet.titre || LANGAGES_EXTRAIT[snippet.langage] || 'Extrait'
  return (
    <figure
      className="mb-8 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950"
      data-testid="question-snippet"
    >
      <figcaption className="border-b border-slate-800 px-4 py-2 text-xs font-semibold text-slate-400">
        {libelle}
      </figcaption>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-sm leading-relaxed text-slate-100" tabIndex={0}>
        <code>{snippet.code}</code>
      </pre>
    </figure>
  )
}
