// Vocabulaire des champs de contenu facultatifs, partagé par l'interface et `validate-data`.

/** Langages d'un extrait de question (`questions[].extrait.langage`, D-56) et leur libellé. */
export const LANGAGES_EXTRAIT = {
  bash: 'Terminal',
  sortie: 'Sortie de commande',
  log: 'Journal',
  yaml: 'YAML',
  dockerfile: 'Dockerfile',
  hcl: 'Terraform (HCL)',
  json: 'JSON',
  python: 'Python',
  ini: 'Configuration',
  texte: 'Texte',
}

/** Types de ressources d'une étape (`sous_modules[].ressources[].type`, D-57), dans l'ordre de la méthode. */
export const TYPES_RESSOURCE = {
  video: { libelle: 'Vidéo', rang: 1 },
  cours: { libelle: 'Cours', rang: 2 },
  doc: { libelle: 'Documentation', rang: 3 },
  lab: { libelle: 'Lab pratique', rang: 4 },
}
