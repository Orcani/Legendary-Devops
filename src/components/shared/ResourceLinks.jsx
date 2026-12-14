import { ExternalLink, FlaskConical, FileText, PlayCircle, BookOpen } from 'lucide-react'

import { TYPES_RESSOURCE } from '../../../shared/contenu'

// Ordre de la méthode : comprendre avec une vidéo ou un cours, pratiquer dans un lab, puis le QCM de l'application.
const ICONES = { video: PlayCircle, cours: BookOpen, doc: FileText, lab: FlaskConical }

/** Liens externes d'une étape, triés vidéo → cours → documentation → lab. Ouverts dans le navigateur du système. */
export default function ResourceLinks({ resources = [] }) {
  if (!resources.length) return null
  const triees = [...resources].sort(
    (a, b) => (TYPES_RESSOURCE[a.type]?.rang || 9) - (TYPES_RESSOURCE[b.type]?.rang || 9),
  )
  return (
    <section className="mt-10" aria-labelledby="titre-ressources" data-testid="learn-resources">
      <h2 id="titre-ressources" className="text-xl font-bold">
        Regarder, lire, pratiquer
      </h2>
      <p className="muted text-sm mt-1">
        Une vidéo pour comprendre, un cours pour approfondir, un lab pour pratiquer sans rien casser.
      </p>
      <ul className="mt-3 space-y-2">
        {triees.map(r => {
          const type = TYPES_RESSOURCE[r.type] || TYPES_RESSOURCE.doc
          const Icone = ICONES[r.type] || FileText
          return (
            <li key={r.url}>
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="panel !p-4 flex items-center gap-3 hover:border-blue-400 dark:hover:border-blue-500"
              >
                <Icone size={20} className="shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold">{r.titre}</span>
                  <span className="muted text-xs">{type.libelle + (r.source ? ' · ' + r.source : '')}</span>
                </span>
                <ExternalLink size={16} className="shrink-0 muted" aria-label="S’ouvre dans le navigateur" />
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
