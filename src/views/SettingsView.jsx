import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, BookOpen, Palette, RotateCcw } from 'lucide-react'
import useStatsStore from '../store/statsStore'
import AppHeader from '../components/shared/AppHeader'
import ConfirmDialog from '../components/shared/ConfirmDialog'
import PhoneButton from '../components/shared/PhoneButton'
import ThemeToggle from '../components/shared/ThemeToggle'

const FREQUENCES = [
  { id: 'quotidien', libelle: 'Chaque jour' },
  { id: '2jours', libelle: 'Tous les 2 jours' },
  { id: 'hebdo', libelle: 'Chaque semaine' },
]
const api = () => (typeof window !== 'undefined' ? window.electronAPI?.rappels : undefined)

function Section({ id, icone: Icone, titre, children }) {
  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id} className="text-lg font-bold flex items-center gap-2">
        <Icone size={20} aria-hidden="true" />
        {titre}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Case({ id, checked, onChange, disabled, children }) {
  return (
    <label htmlFor={id} className="flex items-start gap-3 min-h-11 py-1 cursor-pointer">
      <input
        id={id}
        type="checkbox"
        className="w-5 h-5 mt-0.5 shrink-0 accent-blue-600"
        checked={checked}
        disabled={disabled}
        onChange={e => onChange(e.target.checked)}
      />
      <span className={disabled ? 'opacity-50' : ''}>{children}</span>
    </label>
  )
}

/** Rappels d'encouragement (D-65) : PC uniquement, notifications du système. */
function Rappels() {
  const [r, setR] = useState(null)
  const [message, setMessage] = useState(null)
  useEffect(() => {
    void api()
      ?.lire()
      .then(x => x.success && setR(x.etat))
  }, [])
  if (!api())
    return <p className="muted">Les rappels arrivent sur ton PC, depuis l'appli Legendary DevOps : règle-les là-bas.</p>
  if (!r) return <p className="muted">Chargement…</p>
  const changer = async modif => {
    const suivant = { ...r, ...modif }
    setR(suivant)
    const x = await api().ecrire(suivant)
    if (x.success) setR(x.etat)
    else setMessage(x.error)
  }
  const off = !r.actif
  return (
    <div className="space-y-4" data-testid="rappels">
      {!r.notifications && (
        <p
          role="alert"
          className="text-sm rounded-xl p-3 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        >
          Les notifications ne sont pas disponibles sur ce système.
        </p>
      )}
      <Case id="rappels-actif" checked={r.actif} onChange={v => changer({ actif: v })}>
        <strong>Recevoir des rappels d'encouragement</strong>
        <span className="block muted text-sm">Un petit message pour garder le rythme, adapté à ta progression.</span>
      </Case>
      <div className={off ? 'opacity-50 pointer-events-none' : ''} aria-disabled={off}>
        <p className="text-sm font-semibold">Fréquence</p>
        <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Fréquence">
          {FREQUENCES.map(f => (
            <button
              key={f.id}
              type="button"
              className="chip text-sm px-3 py-1.5"
              aria-pressed={r.frequence === f.id}
              disabled={off}
              onClick={() => changer({ frequence: f.id })}
            >
              {f.libelle}
            </button>
          ))}
        </div>
        <label htmlFor="rappels-heure" className="flex flex-wrap items-center gap-3 mt-4 text-sm font-semibold">
          À partir de
          <input
            id="rappels-heure"
            type="time"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-base"
            value={r.heure}
            disabled={off}
            onChange={e => e.target.value && changer({ heure: e.target.value })}
          />
        </label>
        <div className="mt-3 space-y-1 text-sm">
          <Case id="rappels-pause" checked={r.siPause} disabled={off} onChange={v => changer({ siPause: v })}>
            Seulement si je n'ai pas encore révisé ce jour-là
          </Case>
          <Case id="rappels-fond" checked={r.arrierePlan} disabled={off} onChange={v => changer({ arrierePlan: v })}>
            Garder l'appli en arrière-plan quand je ferme la fenêtre
            <span className="block muted">
              Elle reste près de l'horloge de Windows. Clic droit sur son icône, puis « Quitter », pour l'arrêter.
            </span>
          </Case>
          <Case id="rappels-demarrage" checked={r.demarrage} disabled={off} onChange={v => changer({ demarrage: v })}>
            Lancer Legendary DevOps à l'ouverture de Windows, en arrière-plan
          </Case>
        </div>
        <button
          type="button"
          className="button-secondary mt-3"
          disabled={off}
          onClick={async () => {
            const x = await api().tester()
            setMessage(x.success ? 'Notification envoyée : regarde en bas à droite de l’écran.' : x.error)
          }}
        >
          Essayer une notification
        </button>
      </div>
      {message && (
        <p role="status" className="text-sm muted">
          {message}
        </p>
      )}
      <p className="muted text-xs">Les rappels arrivent tant que l'appli tourne, fenêtre ouverte ou en arrière-plan.</p>
    </div>
  )
}

/** Paramètres (D-65) : rappels, tutos, apparence et remise à zéro. */
export default function SettingsView() {
  const navigate = useNavigate()
  const resetProgress = useStatsStore(st => st.resetProgress)
  const surTelephone = useStatsStore(st => !!st.synchro)
  const [confirmation, setConfirmation] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)
  return (
    <main className="page">
      <div className="max-w-3xl mx-auto">
        <AppHeader title="Paramètres" />
        <div className="space-y-5">
          <Section id="titre-rappels" icone={Bell} titre="Rappels d'encouragement">
            <Rappels />
          </Section>

          <Section id="titre-tutos" icone={BookOpen} titre="Tutos">
            <ul className="space-y-3">
              <li>
                <Link className="button-secondary" to="/bienvenue">
                  Relire « Par où commencer ? »
                </Link>
              </li>
              {window.electronAPI?.telephone && (
                <li className="flex flex-wrap items-center gap-3">
                  <PhoneButton />
                  <span className="muted text-sm">Le tuto Android et iPhone est dans la fenêtre du QR code.</span>
                </li>
              )}
            </ul>
          </Section>

          <Section id="titre-apparence" icone={Palette} titre="Apparence">
            <ThemeToggle />
          </Section>

          <Section id="titre-zero" icone={RotateCcw} titre="Repartir de zéro">
            {surTelephone ? (
              <p className="muted">
                Ta progression vient de ton PC : pour repartir de zéro, fais-le depuis l'appli sur ton PC.
              </p>
            ) : (
              <>
                <p className="muted text-sm">
                  Efface tes XP, ton niveau, tes sessions, tes résultats et les leçons déjà lues. Le thème et ces
                  réglages sont gardés.
                </p>
                <button
                  type="button"
                  className="button-secondary mt-3 text-red-700 dark:text-red-300"
                  onClick={() => setConfirmation(true)}
                  data-testid="reset-progress"
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Repartir de zéro
                </button>
                {erreur && (
                  <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
                    {erreur}
                  </p>
                )}
              </>
            )}
          </Section>
        </div>
        {confirmation && (
          <ConfirmDialog
            title="Repartir de zéro ?"
            confirmLabel="Oui, tout effacer"
            cancelLabel="Non, je garde tout"
            busy={enCours}
            onCancel={() => setConfirmation(false)}
            onConfirm={async () => {
              setEnCours(true)
              const r = await resetProgress()
              setEnCours(false)
              setConfirmation(false)
              if (r.success) navigate('/bienvenue')
              else setErreur(r.error)
            }}
          >
            Tes XP, ton niveau, tes sessions, tes résultats et les leçons déjà lues seront effacés. On ne pourra pas
            revenir en arrière. Le thème jour ou nuit, lui, est gardé.
          </ConfirmDialog>
        )}
      </div>
    </main>
  )
}
