import { useEffect, useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { HEURES_PAR_PROJET, OBJECTIFS, PARTS, REGLAGES_DEFAUT, RYTHMES, simulerPoste } from '../../lib/simulation'

const CLE = 'devops-quiz-simulation'
const COULEURS = {
  lecon: 'bg-blue-700 dark:bg-blue-400',
  quiz: 'bg-blue-400 dark:bg-blue-600',
  ressources: 'bg-teal-500',
  labs: 'bg-orange-500',
  projets: 'bg-soleil',
}
const virgule = n => n.toString().replace('.', ',')
const duree = m => (!m ? 'aucun' : m >= 60 ? virgule(m / 60) + ' h' : m + ' min')
const heures = h => (h < 1 ? '< 1 h' : Math.round(h) + ' h')
const semaines = s => (s < 1 ? '< 1' : String(Math.round(s)))
const court = p => (p.id === 'socle' ? 'Socle commun' : p.intitule.replace(/^Stage /, '').split(' · ')[0])

function lireReglages() {
  try {
    return { ...REGLAGES_DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || '{}') }
  } catch {
    return REGLAGES_DEFAUT
  }
}

function Curseur({ id, libelle, valeur, affichage, min, max, step, onChange }) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between gap-3 text-sm font-semibold">
        {libelle}
        <output htmlFor={id} className="text-base font-bold">
          {affichage}
        </output>
      </label>
      <input
        id={id}
        type="range"
        className="w-full h-10 accent-blue-600 dark:accent-blue-400"
        min={min}
        max={max}
        step={step}
        value={valeur}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
  )
}

function Choix({ libelle, options, valeur, onChange }) {
  return (
    <div>
      <p className="text-sm font-semibold">{libelle}</p>
      <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label={libelle}>
        {options.map(o => (
          <button
            key={o.id}
            type="button"
            className="chip text-sm px-3 py-1.5"
            aria-pressed={o.id === valeur}
            onClick={() => onChange(o.id)}
          >
            {o.libelle}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * « En combien de temps ? » (D-64) : temps restant pour le poste choisi en haut de la page,
 * selon les heures par semaine et le temps passé sur les vidéos, labs et projets.
 */
export default function TimeSimulator({
  poste: posteDeLaPage,
  postes,
  socle,
  modules,
  questions,
  resultats,
  comprendreVus,
  onChoisirPoste,
}) {
  const [r, setR] = useState(lireReglages)
  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(r))
    } catch {
      /* stockage indisponible */
    }
  }, [r])
  const maj = cle => v => setR(x => ({ ...x, [cle]: v }))
  // Cible du simulateur : le poste choisi en haut de la page, ou le socle commun à toutes les offres.
  const SOCLE = { id: 'socle', intitule: 'Socle commun', indispensable: socle, apprecie: [] }
  const [cibleId, setCibleId] = useState(null)
  useEffect(() => setCibleId(null), [posteDeLaPage.id])
  const poste = cibleId === 'socle' ? SOCLE : posteDeLaPage
  const cibles = [SOCLE, ...postes]
  const donnees = { modules, questions, resultats, comprendreVus, reglages: r }
  const sim = simulerPoste(poste, donnees)
  const tous = cibles.map(p => ({
    p,
    sim: p.id === poste.id ? sim : simulerPoste(p, donnees),
  }))
  const max = Math.max(1, ...tous.map(t => t.sim.heures))
  const maxModule = Math.max(1, ...sim.parModule.map(([, h]) => h))
  const objectif = OBJECTIFS.find(o => o.id === r.objectif)
  const atteint = sim.heures < 0.05

  return (
    <section className="panel mt-5" aria-labelledby="titre-simulateur" data-testid="simulateur">
      <h2 id="titre-simulateur" className="text-lg font-bold flex items-center gap-2">
        <CalendarClock size={20} aria-hidden="true" />
        En combien de temps ?
      </h2>
      <p className="muted text-sm mt-1">
        Une estimation à partir de ta progression et du contenu de l'appli. Règle ton rythme pour voir quand tu atteins
        ton objectif.
      </p>

      <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 mt-5">
        <div className="space-y-5">
          <Curseur
            id="sim-heures"
            libelle="Heures par semaine"
            valeur={r.heures}
            affichage={virgule(r.heures) + ' h'}
            min={1}
            max={40}
            step={0.5}
            onChange={maj('heures')}
          />
          <Choix
            libelle="Ce que je vise"
            options={cibles.map(p => ({ id: p.id, libelle: court(p) }))}
            valeur={poste.id}
            onChange={id => {
              if (id === 'socle') return setCibleId('socle')
              setCibleId(null)
              if (id !== posteDeLaPage.id) onChoisirPoste?.(id)
            }}
          />
          <Choix libelle="Objectif" options={OBJECTIFS} valeur={r.objectif} onChange={maj('objectif')} />
          <Choix libelle="Ton rythme de mémorisation" options={RYTHMES} valeur={r.rythme} onChange={maj('rythme')} />
          <Curseur
            id="sim-ressources"
            libelle="Vidéos et cours, par étape"
            valeur={r.ressources}
            affichage={duree(r.ressources)}
            min={0}
            max={180}
            step={15}
            onChange={maj('ressources')}
          />
          <Curseur
            id="sim-labs"
            libelle="Labs de pratique, par étape"
            valeur={r.labs}
            affichage={duree(r.labs)}
            min={0}
            max={240}
            step={15}
            onChange={maj('labs')}
          />
          <Curseur
            id="sim-projets"
            libelle="Projets perso sur GitHub"
            valeur={r.projets}
            affichage={r.projets ? `${r.projets} × ${HEURES_PAR_PROJET} h` : 'aucun'}
            min={0}
            max={3}
            step={1}
            onChange={maj('projets')}
          />
          <label className="flex items-center gap-3 text-sm min-h-11">
            <input
              type="checkbox"
              className="w-5 h-5 accent-blue-600"
              checked={r.apprecies}
              onChange={e => maj('apprecies')(e.target.checked)}
            />
            Ajouter les étapes « appréciées » des offres
          </label>
        </div>

        <div>
          <div
            className="rounded-2xl bg-blue-600 text-white dark:bg-blue-500/20 dark:text-white p-5"
            aria-live="polite"
          >
            <p className="text-sm opacity-90">
              {poste.id === 'socle' ? 'Socle commun à toutes les offres' : poste.intitule} · {objectif.libelle}
            </p>
            <p className="text-5xl font-extrabold mt-2 leading-none" data-testid="sim-semaines">
              {atteint ? 'Atteint' : semaines(sim.semaines)}
              {!atteint && <span className="text-lg font-semibold ml-2">semaine{sim.semaines >= 1.5 ? 's' : ''}</span>}
            </p>
            <p className="text-sm mt-2 opacity-90">
              {atteint
                ? 'Tu as déjà ce niveau.'
                : `Arrivée vers le ${sim.arrivee.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}, à ${virgule(r.heures)} h par semaine.`}
            </p>
            <dl className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-white/30 text-sm">
              <div>
                <dt className="opacity-80">Travail</dt>
                <dd className="text-xl font-bold">{Math.round(sim.heures)} h</dd>
              </div>
              <div>
                <dt className="opacity-80">Questions</dt>
                <dd className="text-xl font-bold">{sim.questionsRestantes}</dd>
              </div>
              <div>
                <dt className="opacity-80">Étapes</dt>
                <dd className="text-xl font-bold">{sim.etapes}</dd>
              </div>
            </dl>
          </div>

          {!atteint && (
            <>
              <div
                className="flex h-3 rounded-full overflow-hidden mt-4 bg-slate-200 dark:bg-slate-800"
                aria-hidden="true"
              >
                {PARTS.map(p =>
                  sim.heuresParPart[p.id] ? (
                    <i
                      key={p.id}
                      className={COULEURS[p.id]}
                      style={{ width: (sim.heuresParPart[p.id] / sim.heures) * 100 + '%' }}
                    />
                  ) : null,
                )}
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs muted">
                {PARTS.filter(p => sim.heuresParPart[p.id] > 0).map(p => (
                  <li key={p.id} className="inline-flex items-center gap-1.5">
                    <span className={'w-2.5 h-2.5 rounded-sm ' + COULEURS[p.id]} aria-hidden="true" />
                    {p.libelle} {heures(sim.heuresParPart[p.id])}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 className="font-semibold mt-6 mb-2 text-sm">Tous les postes à ce rythme</h3>
          <ul className="space-y-2 text-sm">
            {tous.map(({ p, sim: t }) => (
              <li key={p.id} className="grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3">
                <span className={p.id === poste.id ? 'font-bold' : ''}>{court(p)}</span>
                <span className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                  <span
                    className={'block h-full rounded-full ' + (p.id === poste.id ? 'bg-soleil' : 'bg-blue-400')}
                    style={{ width: (t.heures / max) * 100 + '%' }}
                  />
                </span>
                <span className="text-right whitespace-nowrap">
                  {t.heures < 0.05 ? 'Atteint' : semaines(t.semaines) + ' sem.'}
                </span>
              </li>
            ))}
          </ul>

          {sim.parModule.length > 0 && (
            <>
              <h3 className="font-semibold mt-6 mb-2 text-sm">Où passe le temps · {court(poste)}</h3>
              <ul className="space-y-2 text-sm">
                {sim.parModule.map(([m, h]) => (
                  <li key={m} className="grid grid-cols-[minmax(0,1fr)_6rem_3rem] items-center gap-3">
                    <span className="truncate">{m}</span>
                    <span
                      className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                      aria-hidden="true"
                    >
                      <span
                        className="block h-full rounded-full bg-blue-400"
                        style={{ width: (h / maxModule) * 100 + '%' }}
                      />
                    </span>
                    <span className="text-right">{heures(h)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <details className="mt-6 text-sm">
        <summary className="font-semibold cursor-pointer">Comment c'est calculé</summary>
        <ul className="list-disc pl-5 mt-2 space-y-1 muted max-w-prose">
          <li>
            Pour chaque étape du poste pas encore commencée : la leçon (180 mots par minute, 6 min par exercice « À toi
            de reproduire »), puis le temps réglé pour les vidéos et cours, et pour le lab quand l'étape en propose.
          </li>
          <li>
            Les questions : environ 1 min par réponse, multiplié par ton rythme (une question se rate souvent avant
            d'être acquise), plus 15 % de révisions.
          </li>
          <li>
            L'objectif est atteint quand chaque étape a la part de questions acquises voulue : 40 %, 70 % ou 90 %.
          </li>
          <li>
            Les projets perso comptent {HEURES_PAR_PROJET} h chacun : c'est ce qu'un recruteur regarde en plus des
            connaissances.
          </li>
        </ul>
      </details>
    </section>
  )
}
