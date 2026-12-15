import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, Smartphone, X } from 'lucide-react'

const api = () => (typeof window !== 'undefined' ? window.electronAPI?.telephone : undefined)
const heure = iso => (iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : null)

/**
 * PC uniquement (D-63) : allume le serveur Wi-Fi et affiche le QR code à scanner avec le téléphone.
 * Le serveur reste allumé fenêtre fermée, jusqu'à « Arrêter » ou la fermeture de l'appli.
 */
export default function PhoneButton() {
  const [ouvert, setOuvert] = useState(false)
  const [etat, setEtat] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  const appeler = useCallback(async action => {
    setOccupe(true)
    const r = await api()[action]()
    setOccupe(false)
    if (r.success) {
      setEtat(r.etat)
      setErreur(null)
    } else setErreur(r.error)
  }, [])

  useEffect(() => {
    if (!api()) return
    void api()
      .etat()
      .then(r => r.success && setEtat(r.etat))
    return api().surActivite(
      () =>
        void api()
          .etat()
          .then(r => r.success && setEtat(r.etat)),
    )
  }, [])

  if (!api()) return null
  const actif = etat?.actif
  return (
    <>
      <button
        type="button"
        data-testid="telephone-ouvrir"
        className={
          'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ' +
          (actif
            ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800')
        }
        onClick={() => {
          setOuvert(true)
          if (!actif) void appeler('demarrer')
        }}
      >
        <Smartphone size={16} aria-hidden="true" />
        {actif ? 'Partage Wi-Fi actif' : 'Ouvrir sur mon téléphone'}
      </button>
      {ouvert && (
        <Fenetre
          etat={etat}
          erreur={erreur}
          occupe={occupe}
          onFermer={() => setOuvert(false)}
          onArreter={async () => {
            await appeler('arreter')
            setOuvert(false)
          }}
          onDemarrer={() => appeler('demarrer')}
          onNouveauCode={() => appeler('nouveauCode')}
        />
      )}
    </>
  )
}

function Fenetre({ etat, erreur, occupe, onFermer, onArreter, onDemarrer, onNouveauCode }) {
  const fermer = useRef(null)
  useEffect(() => {
    const avant = document.activeElement
    fermer.current?.focus()
    const touche = e => e.key === 'Escape' && onFermer()
    document.addEventListener('keydown', touche)
    return () => {
      document.removeEventListener('keydown', touche)
      avant?.focus()
    }
  }, [onFermer])
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-5"
      onClick={e => e.target === e.currentTarget && onFermer()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-telephone"
        className="panel w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
        data-testid="telephone-fenetre"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="titre-telephone" className="text-xl font-bold flex items-center gap-2">
            <Smartphone size={20} aria-hidden="true" />
            Ouvrir sur mon téléphone
          </h2>
          <button
            ref={fermer}
            type="button"
            className="p-1.5 rounded-lg muted hover:bg-slate-200/70 dark:hover:bg-slate-800"
            onClick={onFermer}
            aria-label="Fermer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {erreur && (
          <p
            role="alert"
            className="mt-4 rounded-xl p-3 text-sm bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            {erreur}
          </p>
        )}
        {!etat?.actif ? (
          <div className="mt-4">
            <p className="muted">{occupe ? 'Démarrage…' : 'Le partage sur le Wi-Fi est éteint.'}</p>
            {!occupe && (
              <button type="button" className="button-primary mt-4" onClick={onDemarrer}>
                Allumer
              </button>
            )}
          </div>
        ) : !etat.adresse ? (
          <p className="mt-4">
            Aucun réseau Wi-Fi ou Ethernet trouvé sur ce PC. Connecte-le au même Wi-Fi que ton téléphone, puis rouvre
            cette fenêtre.
          </p>
        ) : (
          <div className="mt-5 grid gap-6 sm:grid-cols-[auto_1fr]">
            <div className="flex flex-col items-center gap-2">
              <img
                src={etat.qr}
                alt="QR code à scanner avec le téléphone"
                width="220"
                height="220"
                className="rounded-xl bg-white p-2"
                data-testid="telephone-qr"
              />
              <span className="text-xs muted font-mono">{etat.origine}</span>
            </div>
            <div className="text-sm leading-relaxed space-y-3">
              <Tuto origine={etat.origine} />
              {etat.derniereActivite && (
                <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Dernière synchronisation à {heure(etat.derniereActivite)}.
                </p>
              )}
              <p className="muted text-xs">
                Le partage ne sort pas de ton réseau et n'accepte que les appareils qui ont scanné ce QR code. Si
                Windows te demande l'accès au réseau, autorise les réseaux privés.
              </p>
            </div>
          </div>
        )}
        {etat?.actif && (
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className="button-secondary" onClick={onNouveauCode} disabled={occupe}>
              <RefreshCw size={14} aria-hidden="true" />
              Nouveau code
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={onArreter}
              disabled={occupe}
              data-testid="telephone-arreter"
            >
              Arrêter le partage
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

/** Tuto pas à pas (D-63), pour ne pas avoir à chercher ailleurs. Android d'abord : hors ligne possible. */
function Tuto({ origine }) {
  const [systeme, setSysteme] = useState('android')
  const onglet = (id, libelle) => (
    <button
      type="button"
      role="tab"
      aria-selected={systeme === id}
      onClick={() => setSysteme(id)}
      className={
        'px-3 py-1.5 rounded-lg text-sm font-semibold ' +
        (systeme === id
          ? 'bg-blue-600 text-white dark:bg-blue-500'
          : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800')
      }
    >
      {libelle}
    </button>
  )
  const adresse = <strong className="font-mono text-base select-all whitespace-nowrap">{origine}</strong>
  return (
    <div data-testid="telephone-tuto">
      <div role="tablist" aria-label="Ton téléphone" className="flex gap-2">
        {onglet('android', 'Android')}
        {onglet('iphone', 'iPhone')}
      </div>
      {systeme === 'android' ? (
        <>
          <p className="mt-3 font-semibold">Une seule fois, pour que l'appli marche aussi sans Wi-Fi :</p>
          <ol className="list-decimal pl-5 mt-1 space-y-1.5">
            <li>Mets ton téléphone sur le même Wi-Fi que ce PC.</li>
            <li>
              Dans Chrome, tape <code className="font-mono">chrome://flags</code> dans la barre d'adresse, puis cherche{' '}
              <code className="font-mono">insecure origins</code>.
            </li>
            <li>
              Dans le réglage « Insecure origins treated as secure », écris l'adresse {adresse}, passe le menu à côté
              sur « Enabled », puis touche « Relaunch » en bas de l'écran.
            </li>
            <li>Scanne le QR code avec l'appareil photo et ouvre le lien dans Chrome.</li>
            <li>
              Menu <strong>⋮</strong> en haut à droite, puis « Ajouter à l'écran d'accueil » et « Installer ».
            </li>
          </ol>
          <p className="mt-3 font-semibold">Ensuite, au quotidien :</p>
          <ul className="list-disc pl-5 mt-1 space-y-1">
            <li>Ouvre Legendary DevOps depuis son icône, avec ou sans Wi-Fi.</li>
            <li>
              Le badge en haut indique « Synchronisé ». Sans Wi-Fi, tes sessions attendent sur le téléphone et partent
              dès que tu reviens sur ton Wi-Fi avec l'appli PC ouverte. Le partage se rallume tout seul à chaque
              lancement, jusqu'à ce que tu l'arrêtes.
            </li>
            <li>
              Si l'adresse affichée sous le QR code change un jour (box redémarrée), refais l'étape 3 avec la nouvelle.
            </li>
          </ul>
        </>
      ) : (
        <>
          <ol className="list-decimal pl-5 mt-3 space-y-1.5">
            <li>Mets ton iPhone sur le même Wi-Fi que ce PC.</li>
            <li>Scanne le QR code avec l'appareil photo : l'appli s'ouvre dans Safari.</li>
            <li>Touche le bouton Partager, puis « Sur l'écran d'accueil ».</li>
          </ol>
          <p className="mt-3 muted">
            Sur iPhone, l'appli a besoin du Wi-Fi et de ce partage allumé. Une session coupée en route est gardée et
            envoyée au retour du Wi-Fi.
          </p>
        </>
      )}
    </div>
  )
}
