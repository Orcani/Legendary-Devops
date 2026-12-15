import { CloudOff, RefreshCw, Wifi } from 'lucide-react'
import useStatsStore from '../../store/statsStore'
import { pluriel } from '../../lib/format'

const heure = iso => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

/** Téléphone uniquement (D-63) : état de la synchronisation avec l'appli PC ; un appui relance l'échange. */
export default function SyncStatus() {
  const synchro = useStatsStore(s => s.synchro)
  const synchroniser = useStatsStore(s => s.synchroniser)
  if (!synchro) return null
  const enCours = synchro.etat === 'en-cours'
  const horsLigne = synchro.etat === 'hors-ligne'
  const attente = synchro.enAttente ? ' · ' + pluriel(synchro.enAttente, 'session à envoyer', 'sessions à envoyer') : ''
  const texte = enCours
    ? 'Synchronisation…'
    : horsLigne
      ? (synchro.erreur || 'PC injoignable') + attente
      : 'Synchronisé' + (synchro.derniere ? ' à ' + heure(synchro.derniere) : '') + attente
  const Icone = enCours ? RefreshCw : horsLigne ? CloudOff : Wifi
  return (
    <button
      type="button"
      onClick={() => void synchroniser()}
      disabled={enCours}
      data-testid="sync-status"
      title="Synchroniser avec l'appli sur ton PC"
      className={
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold max-w-[60vw] truncate ' +
        (horsLigne
          ? 'text-amber-800 bg-amber-50 dark:text-amber-200 dark:bg-amber-950/60'
          : 'text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-800')
      }
    >
      <Icone size={14} aria-hidden="true" className={enCours ? 'animate-spin shrink-0' : 'shrink-0'} />
      <span className="truncate">{texte}</span>
    </button>
  )
}
