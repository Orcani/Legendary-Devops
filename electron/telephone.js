// Version téléphone (D-63) : un petit serveur HTTP, visible seulement sur le réseau local, sert l'application
// au navigateur du téléphone et reçoit ses sessions. Éteint par défaut ; chaque requête doit porter le code
// d'accès, transmis une seule fois par le QR code puis gardé dans un cookie.
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
import QRCode from 'qrcode'

export const PORT_TELEPHONE = 47610
const COOKIE = 'ldo_cle'
// Sans code : ce que le téléphone demande sans cookie (installation de l'appli, service worker).
const PUBLICS = new Set(['/manifest.webmanifest', '/sw.js', '/icon.png', '/icon.svg', '/favicon.ico'])
const TAILLE_MAX_REQUETE = 2 * 1024 * 1024

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
}

/** Adresses IPv4 privées de la machine (Wi-Fi, Ethernet), les plus probables d'abord. */
export function adressesLocales(interfaces = os.networkInterfaces()) {
  const privee = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
  const liste = []
  for (const [nom, adresses] of Object.entries(interfaces))
    for (const a of adresses || [])
      if ((a.family === 'IPv4' || a.family === 4) && !a.internal && privee(a.address))
        liste.push({ nom, ip: a.address })
  // Les cartes virtuelles (WSL, Hyper-V, VirtualBox, Docker) ne sont pas joignables par le téléphone.
  const virtuelle = n => /vethernet|wsl|hyper-v|virtualbox|vmware|docker|vbox|loopback/i.test(n)
  return liste.sort((a, b) => virtuelle(a.nom) - virtuelle(b.nom) || (a.ip.startsWith('192.168.') ? -1 : 1))
}

const egal = (a, b) => {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

const lireCookie = (req, nom) =>
  (req.headers.cookie || '')
    .split(';')
    .map(c => c.trim().split('='))
    .find(([k]) => k === nom)?.[1]

/**
 * @param {object} o
 * @param {string} o.dossierApp - dossier dist/ (index.html, assets)
 * @param {() => object} o.lireContenu - contenu de dataApp.json
 * @param {() => object} o.lireProgression
 * @param {(sessions: object[]) => { progression: object, acceptees: string[], refusees: object[] }} o.integrer
 * @param {{ get: (k: string) => any, set: (k: string, v: any) => void }} o.reglages - garde le code d'accès
 * @param {(evt: object) => void} [o.surActivite] - synchronisation reçue, pour prévenir la fenêtre du PC
 * @param {number} [o.port]
 */
export function creerServeurTelephone({
  dossierApp,
  lireContenu,
  lireProgression,
  integrer,
  reglages,
  surActivite,
  port = PORT_TELEPHONE,
}) {
  let serveur = null
  let derniereActivite = null

  const code = () => {
    let cle = reglages.get('cle')
    if (!cle) {
      cle = crypto.randomBytes(18).toString('base64url')
      reglages.set('cle', cle)
    }
    return cle
  }

  const envoyer = (res, statut, corps, type = 'text/plain; charset=utf-8', entetes = {}) => {
    res.writeHead(statut, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...entetes,
    })
    res.end(corps)
  }
  const json = (res, statut, objet) => envoyer(res, statut, JSON.stringify(objet), TYPES['.json'])

  const lireCorps = req =>
    new Promise((resolve, reject) => {
      let taille = 0
      const morceaux = []
      req.on('data', m => {
        taille += m.length
        if (taille > TAILLE_MAX_REQUETE) {
          reject(new Error('Requête trop volumineuse.'))
          req.destroy()
        } else morceaux.push(m)
      })
      req.on('end', () => resolve(Buffer.concat(morceaux).toString('utf8')))
      req.on('error', reject)
    })

  const fichierStatique = (res, chemin) => {
    const racine = path.resolve(dossierApp)
    const cible = path.resolve(racine, '.' + decodeURIComponent(chemin))
    if (cible !== racine && !cible.startsWith(racine + path.sep)) return envoyer(res, 403, 'Interdit')
    const fichier = chemin === '/' || chemin === '/index.html' ? path.join(racine, 'index.html') : cible
    fs.readFile(fichier, (err, contenu) => {
      if (err) return envoyer(res, 404, 'Introuvable')
      // La page sait qu'elle tourne sur le téléphone : progression locale et synchronisation avec le PC.
      if (fichier.endsWith('index.html'))
        contenu = contenu
          .toString('utf8')
          .replace(
            '<meta charset="UTF-8" />',
            '<meta charset="UTF-8" />\n    <meta name="ldo-mode" content="telephone" />',
          )
      const type = TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream'
      // Le service worker doit toujours être relu pour que les mises à jour arrivent.
      const cache = /\/assets\//.test(chemin) ? 'public, max-age=31536000, immutable' : 'no-cache'
      envoyer(res, 200, contenu, type, { 'Cache-Control': cache })
    })
  }

  async function traiter(req, res) {
    const url = new URL(req.url, 'http://local')
    const cle = code()
    if (req.method === 'GET' && PUBLICS.has(url.pathname)) return fichierStatique(res, url.pathname)
    // Visite depuis le QR code : le code est gardé dans un cookie. Il reste aussi dans l'adresse, pour qu'un
    // raccourci d'écran d'accueil (iPhone : cookies séparés) se reconnecte tout seul.
    const codeUrl = url.searchParams.get('cle')
    if (codeUrl !== null && url.pathname === '/') {
      if (!egal(codeUrl, cle))
        return envoyer(res, 401, 'Code invalide : scanne à nouveau le QR code affiché sur ton PC.')
      res.setHeader('Set-Cookie', `${COOKIE}=${cle}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Strict`)
      return fichierStatique(res, '/')
    }
    if (!egal(lireCookie(req, COOKIE), cle))
      return envoyer(res, 401, 'Accès refusé : scanne le QR code affiché par Legendary DevOps sur ton PC.')

    if (url.pathname === '/api/progression' && req.method === 'GET') {
      derniereActivite = new Date().toISOString()
      return json(res, 200, { progression: lireProgression() })
    }
    if (url.pathname === '/api/sync' && req.method === 'POST') {
      try {
        const { sessions } = JSON.parse(await lireCorps(req))
        const r = integrer(Array.isArray(sessions) ? sessions : [])
        derniereActivite = new Date().toISOString()
        surActivite?.({ date: derniereActivite, acceptees: r.acceptees.length, refusees: r.refusees.length })
        return json(res, 200, r)
      } catch (e) {
        return json(res, 400, { erreur: e.message })
      }
    }
    if (url.pathname === '/data/dataApp.json' && req.method === 'GET')
      return envoyer(res, 200, JSON.stringify(lireContenu()), TYPES['.json'])
    if (req.method !== 'GET') return envoyer(res, 405, 'Méthode non autorisée')
    return fichierStatique(res, url.pathname)
  }

  return {
    demarrer() {
      if (serveur) return Promise.resolve(this.etat())
      return new Promise((resolve, reject) => {
        const s = http.createServer((req, res) => {
          traiter(req, res).catch(e => envoyer(res, 500, 'Erreur : ' + e.message))
        })
        s.once('error', e =>
          reject(
            new Error(e.code === 'EADDRINUSE' ? `Le port ${port} est déjà utilisé par un autre programme.` : e.message),
          ),
        )
        // Toutes les interfaces : le téléphone vient du Wi-Fi. Le code protège l'accès.
        s.listen(port, '0.0.0.0', () => {
          serveur = s
          resolve(this.etat())
        })
      })
    },
    arreter() {
      if (!serveur) return Promise.resolve(this.etat())
      return new Promise(resolve => {
        serveur.close(() => resolve(this.etat()))
        serveur.closeAllConnections?.()
        serveur = null
      })
    },
    /** Nouveau code : les téléphones déjà associés doivent rescanner le QR code. */
    nouveauCode() {
      reglages.set('cle', '')
      code()
      return this.etat()
    },
    async etat() {
      if (!serveur) return { actif: false, port }
      const adresses = adressesLocales()
      const adresse = adresses[0]?.ip
      const lien = adresse ? `http://${adresse}:${port}/?cle=${code()}` : null
      return {
        actif: true,
        port,
        adresse,
        autresAdresses: adresses.slice(1).map(a => a.ip),
        // L'adresse à autoriser dans Chrome sur Android, sans le code.
        origine: adresse ? `http://${adresse}:${port}` : null,
        lien,
        qr: lien ? await QRCode.toDataURL(lien, { margin: 1, width: 280 }) : null,
        derniereActivite,
      }
    },
  }
}
