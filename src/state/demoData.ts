import { APP_MODE } from '../appMode'
// Données de démo : voir guidelines/Guidelines.md, section « Données de démo ».

export type IngredientId =
  | 'riz'
  | 'haricots'
  | 'legumes-feuilles'
  | 'huile-oignon'
  | 'poisson'
  | 'plantain'
  | 'tomate-oignon'
  | 'akassa'
  | 'niebe'
  | 'tomate'
  | 'poisson-fume'

export type Ingredient = { id: IngredientId; label: string; price: number }
export type Portion = { food: string; amount: string; image?: string }

/** Option simple du plan (petit déjeuner, collation) : photo éventuelle, nom, portions. */
export type PlanOption = {
  id: string
  title: string
  image?: string
  portions: Portion[]
}

export type MealOption = PlanOption & {
  minutes: number
  forFamily: boolean
  image: string
  ingredients: Ingredient[]
}

export type MealMoment = 'petit-dejeuner' | 'dejeuner' | 'collation' | 'diner'
/** Repas du plan hors dîner (le dîner a ses filtres, écran 5). */
export type OtherMoment = Exclude<MealMoment, 'diner'>
export const mealMoments: MealMoment[] = ['petit-dejeuner', 'dejeuner', 'collation', 'diner']
export const mealMomentLabels: Record<MealMoment, string> = {
  'petit-dejeuner': 'Petit déjeuner',
  dejeuner: 'Déjeuner',
  collation: 'Collation',
  diner: 'Dîner',
}

export type Plan = {
  patientId: string
  published: boolean
  /** Objectif écrit par le nutritionniste (écran 11). */
  goalText: string
  /** Plan publié à revoir (patient inactif, par exemple). */
  needsReview?: boolean
  /** Date de la dernière mise à jour (ISO). */
  updatedAt: string
  dinnerOptions: MealOption[]
  otherMeals: { 'petit-dejeuner': PlanOption[]; dejeuner: MealOption[]; collation: PlanOption[] }
}

/** actif : suivi en cours ; invite : invitation envoyée ; termine : suivi terminé (10c). */
export type PatientStatus = 'actif' | 'invite' | 'termine'
export const endReasons = {
  objectif: 'Objectif atteint',
  'fin-prevue': "Fin de l'accompagnement prévu",
  arret: 'La patiente a arrêté',
} as const
export type EndReason = keyof typeof endReasons

export type Patient = {
  id: string
  status: PatientStatus
  /** Prochain rendez-vous, date et heure (ISO). */
  appointmentAt: string
  /** Dernière activité connue hors repas enregistrés (ISO). */
  lastActiveAt?: string
  /** Dernière relance WhatsApp (ISO). */
  remindedAt?: string
  endReason?: EndReason
  endedAt?: string
  name: string
  goal: string
  followedSince: string
  phone: string
  /** Code d'invitation envoyé par le nutritionniste (lien WhatsApp ou SMS). */
  inviteCode: string
  nextAppointment: string
  nextAppointmentTime: string
}

export type MealStatus = 'suivi' | 'change' | 'saute'
export type MealReason = 'budget' | 'temps' | 'ingredient_manquant' | 'repas_familial' | 'envie' | 'autre'

export const changeKinds = {
  'plus-grande': 'Portion plus grande',
  'plus-petite': 'Portion plus petite',
  'autre-ingredient': 'Autre ingrédient',
  'autre-plat': 'Autre plat',
  'plus-tard': 'Mangé plus tard',
} as const
export type ChangeKind = keyof typeof changeKinds

export const skipReasons = {
  'pas-le-temps': 'Pas le temps',
  'pas-les-aliments': 'Pas les aliments',
  'pas-faim': 'Pas faim',
  'mange-dehors': 'Mangé dehors',
  'famille-autre': 'La famille a mangé autre chose',
  autre: 'Autre',
} as const
export type SkipReason = keyof typeof skipReasons

/** Repas enregistré par le patient, lu par la fiche du nutritionniste. */
export type ConfirmedMeal = {
  id: string
  patientId: string
  /** Date et heure de l'enregistrement (ISO). */
  date: string
  moment: MealMoment
  optionId: string
  optionTitle: string
  status: MealStatus
  /** Motif normalisé pour le suivi partagé. Vide lorsque le repas est suivi. */
  reason?: MealReason
  /** Ce qu'il restait à acheter, en F. */
  toBuy: number
  missing: { label: string; price: number }[]
  /** Statut « Changé » : ce qui a changé et le détail libre. */
  changes?: ChangeKind[]
  changeNote?: string
  /** Statut « Sauté » : la raison. */
  skipReason?: SkipReason
  /** Partagé avec le nutritionniste au moment de l'enregistrement (écran 14). */
  shared: boolean
}

export const weeklyFeelings = { difficile: 'Difficile', moyenne: 'Moyenne', bien: 'Bien' } as const
export type WeeklyFeeling = keyof typeof weeklyFeelings
export const weeklyDifficulties = {
  'pas-le-temps': 'Pas le temps',
  'famille-autre': 'La famille mange autre chose',
  prix: 'Prix',
  introuvables: 'Aliments introuvables',
  motivation: 'Motivation',
} as const
export type WeeklyDifficulty = keyof typeof weeklyDifficulties
/** 8 · Point de la semaine envoyé au nutritionniste. */
export type WeeklyCheck = {
  id: string
  patientId: string
  date: string
  feeling: WeeklyFeeling
  difficulty: WeeklyDifficulty | null
  /** Poids en kg, facultatif. */
  weight: number | null
}

/** Personne qui cuisine, destinataire du partage (écran 7). */
export type Cook = { name: string; role: string; phone: string }
export type DifficultyKind = 'prix' | 'temps'
export type Difficulty = {
  id: string
  patientId: string
  kind: DifficultyKind
  text: string
  /** Montant manquant (difficulté « Prix »). */
  amount?: number
  date: string
  /** Évite d'enregistrer deux fois la même difficulté le même jour. */
  key?: string
}
export const difficultyLabels: Record<DifficultyKind, string> = { prix: 'Prix', temps: 'Temps' }
export type Note = { id: string; patientId: string; text: string; date: string; topics?: string[] }
export type WeeklyPoint = { label: string; percent: number }
/** Les 8 aliments de la grille « Ce que vous avez déjà ». */
export type GridFood = 'riz' | 'haricots' | 'tomate' | 'oignon' | 'legumes-feuilles' | 'poisson' | 'poulet' | 'manioc'
/** minutes à null : « Plus », sans limite de temps. */
export type Filters = { have: GridFood[]; budget: number; minutes: number | null }

export type LinkRequestReason = 'code-invalide' | 'pas-de-code' | 'code-oublie' | 'pas-moi'
export type LinkRequest = {
  id: string
  patientId: string
  reason: LinkRequestReason
  date: string
  status: 'nouvelle' | 'traitee'
}

export const linkRequestReasons: Record<LinkRequestReason, string> = {
  'code-invalide': 'Code invalide',
  'pas-de-code': "N'a pas de code",
  'code-oublie': 'Code PIN oublié',
  'pas-moi': 'Identité à vérifier',
}

/** Réglages du patient (écran 14). */
export type PatientSettings = {
  reminders: boolean
  sharing: boolean
  /** Date du dernier changement du partage (ISO). */
  sharingChangedAt: string | null
}

/** Fiche du nutritionniste : saisie par lui, vue par ses patients (sauf l'e-mail). */
export type NutritionistProfile = {
  name: string
  role: string
  officePhone: string
  cabinet?: string
  address?: string
  /** Adresse de connexion, fournie par le serveur, non modifiable dans l'app. */
  email?: string
}

export type AppData = {
  nutritionist: NutritionistProfile
  patients: Patient[]
  plans: Plan[]
  confirmedMeals: ConfirmedMeal[]
  settings: Record<string, PatientSettings>
  weeklyChecks: WeeklyCheck[]
  cooks: Record<string, Cook>
  difficulties: Difficulty[]
  weeklyPoints: Record<string, WeeklyPoint[]>
  notes: Note[]
  filters: Record<string, Filters>
  linkRequests: LinkRequest[]
  nutritionistPrefs: { newMeals: boolean; linkRequests: boolean; weeklyChecks: boolean }
  /** Option proposée préremplie dans le formulaire d'ajout du nutritionniste. */
  prefilledDinnerOption: MealOption
}

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

/**
 * Horloge de la démo : on est le jeudi 29 octobre 2026 (plan mis à jour le 28, rendez-vous le 5 novembre),
 * à l'heure réelle. Tous les enregistrements et les « aujourd'hui » s'en servent.
 */
const DEMO_TODAY = { year: 2026, month: 9, day: 29 }
export const demoNow = () => {
  const d = new Date()
  // Les vraies apps vivent à la date du jour ; seule la démo est figée.
  if (APP_MODE !== 'demo') return d
  d.setFullYear(DEMO_TODAY.year, DEMO_TODAY.month, DEMO_TODAY.day)
  return d
}
export const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/** Lundi 0 h de la semaine de cette date. */
export const weekStart = (date: Date) => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

/** « Aujourd'hui », « Hier », puis « Lundi 26 octobre ». */
export const dayLabel = (iso: string) => {
  const date = new Date(iso)
  const today = demoNow()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (isSameDay(date, today)) return "Aujourd'hui"
  if (isSameDay(date, yesterday)) return 'Hier'
  const text = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return text[0].toUpperCase() + text.slice(1)
}

/** « 28 oct. » */
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

// Option 1 : ajoutée par Dr Tokpo pendant la démo, absente du plan au départ.
const option1: MealOption = {
  id: 'option-1',
  title: 'Riz, haricots et légumes feuilles',
  minutes: 30,
  forFamily: true,
  image: img('option-1-plat.jpg'),
  ingredients: [
    { id: 'riz', label: 'Riz', price: 150 },
    { id: 'haricots', label: 'Haricots', price: 150 },
    { id: 'legumes-feuilles', label: 'Légumes feuilles', price: 100 },
    { id: 'huile-oignon', label: 'Huile et oignon', price: 300 },
  ],
  portions: [
    { food: 'Riz', amount: '1 poing', image: img('riz.jpg') },
    { food: 'Haricots', amount: '1 louche', image: img('haricots.png') },
    { food: 'Légumes feuilles', amount: "la moitié de l'assiette", image: img('legumes-feuilles.jpg') },
  ],
}

const option2: MealOption = {
  id: 'option-2',
  title: 'Poisson, plantain et salade',
  minutes: 30,
  forFamily: false,
  image: img('option-2-poisson-plantain.jpg'),
  ingredients: [
    { id: 'poisson', label: 'Poisson', price: 600 },
    { id: 'plantain', label: 'Plantain', price: 300 },
    { id: 'tomate-oignon', label: 'Tomate et oignon', price: 100 },
  ],
  portions: [
    { food: 'Poisson', amount: 'la taille de la paume' },
    { food: 'Plantain', amount: '1 poing' },
    { food: 'Salade', amount: "la moitié de l'assiette" },
  ],
}

const option3: MealOption = {
  id: 'option-3',
  title: 'Akassa et sauce tomate au niébé',
  minutes: 40,
  forFamily: false,
  image: img('option-3-akassa.jpg'),
  ingredients: [
    { id: 'akassa', label: 'Akassa', price: 400 },
    { id: 'niebe', label: 'Niébé', price: 250 },
    { id: 'tomate', label: 'Tomate', price: 350 },
    { id: 'poisson-fume', label: 'Poisson fumé', price: 200 },
  ],
  portions: [
    { food: 'Akassa', amount: '1 poing' },
    { food: 'Sauce', amount: '1 louche' },
  ],
}

/** Déjeuner : les 3 options du dîner, mêmes ingrédients, prix et portions. */
const lunch = (o: MealOption): MealOption => ({ ...o, id: `dejeuner-${o.id}` })

const otherMeals: Plan['otherMeals'] = {
  'petit-dejeuner': [
    {
      id: 'bouillie-mil-akara',
      title: 'Bouillie de mil et akara',
      image: img('petit-dejeuner.jpg'),
      portions: [
        { food: 'Bouillie', amount: '1 bol' },
        { food: 'Akara', amount: '3 boules' },
      ],
    },
    { id: 'bouillie-mais-oeuf', title: 'Bouillie de maïs et œuf', portions: [{ food: 'Bouillie', amount: '1 bol' }] },
  ],
  dejeuner: [lunch(option1), lunch(option2), lunch(option3)],
  collation: [
    {
      id: 'fruit-de-saison',
      title: 'Fruit de saison',
      image: img('collation.jpg'),
      portions: [{ food: 'Fruit', amount: '1 fruit' }],
    },
  ],
}

/** Résumé de chaque repas sur l'écran 12 (nom court et photo). */
export const planMomentCards: Record<OtherMoment, { title: string; image: string }> = {
  'petit-dejeuner': { title: 'Bouillie de mil', image: img('petit-dejeuner.jpg') },
  dejeuner: { title: 'Riz, haricots, légumes', image: img('option-1-plat.jpg') },
  collation: { title: 'Fruit de saison', image: img('collation.jpg') },
}
export const dinnerImage = img('diner.jpg')

/** Portions en gestes simples, en bas de l'écran 12. */
export const portionGestures = [
  { food: 'Féculent', amount: '1 poing' },
  { food: 'Haricots', amount: '1 louche' },
  { food: 'Légumes', amount: "la moitié de l'assiette" },
]

/** Toutes les options du plan pour un moment. */
export const planOptions = (plan: Plan, moment: MealMoment): PlanOption[] =>
  moment === 'diner' ? plan.dinnerOptions : plan.otherMeals[moment]

/** Retrouve l'option d'un repas enregistré (le dîner peut venir de l'option préremplie). */
export const findPlanOption = (plan: Plan, moment: MealMoment, optionId: string): PlanOption | undefined =>
  planOptions(plan, moment).find((o) => o.id === optionId) ??
  (moment === 'diner' && optionId === option1.id ? option1 : undefined)

/**
 * Historique de démo de cette semaine : lundi à mercredi, plus le matin, le midi et la collation d'aujourd'hui.
 * 9 Suivis, 4 Changés, 2 Sautés, seulement avec les options du plan et les raisons prévues.
 */
const seedMeals = (): ConfirmedMeal[] => {
  const hours: Record<MealMoment, number> = { 'petit-dejeuner': 7, dejeuner: 13, collation: 16, diner: 20 }
  const all: PlanOption[] = [...Object.values(otherMeals).flat(), option2, option3]
  const rows: [number, MealMoment, string, MealStatus, Partial<ConfirmedMeal>?][] = [
    // Koffi A. : rien depuis 5 jours.
    [5, 'dejeuner', 'dejeuner-option-2', 'suivi', { patientId: 'koffi' }],
    [5, 'diner', 'option-2', 'change', { patientId: 'koffi', changes: ['autre-ingredient'], reason: 'ingredient_manquant' }],
    [6, 'diner', 'option-2', 'suivi'],
    [5, 'diner', 'option-3', 'saute', { skipReason: 'pas-le-temps', reason: 'temps' }],
    [4, 'diner', 'option-2', 'suivi'],
    [3, 'petit-dejeuner', 'bouillie-mil-akara', 'suivi'],
    [3, 'dejeuner', 'dejeuner-option-1', 'suivi'],
    [3, 'collation', 'fruit-de-saison', 'suivi'],
    [3, 'diner', 'option-2', 'change', { changes: ['plus-grande'], reason: 'budget' }],
    [2, 'petit-dejeuner', 'bouillie-mais-oeuf', 'suivi'],
    [2, 'dejeuner', 'dejeuner-option-2', 'change', { changes: ['autre-ingredient'], reason: 'budget' }],
    [2, 'collation', 'fruit-de-saison', 'saute', { skipReason: 'pas-faim', reason: 'envie' }],
    [2, 'diner', 'option-3', 'suivi'],
    [1, 'petit-dejeuner', 'bouillie-mil-akara', 'suivi'],
    [1, 'dejeuner', 'dejeuner-option-3', 'change', { changes: ['plus-tard'], reason: 'budget' }],
    [1, 'collation', 'fruit-de-saison', 'suivi'],
    [1, 'diner', 'option-2', 'saute', { skipReason: 'famille-autre', reason: 'repas_familial' }],
    [0, 'petit-dejeuner', 'bouillie-mil-akara', 'suivi'],
    [0, 'dejeuner', 'dejeuner-option-1', 'suivi'],
    [0, 'collation', 'fruit-de-saison', 'change', { changes: ['plus-petite'], reason: 'autre' }],
  ]
  const base = new Date(DEMO_TODAY.year, DEMO_TODAY.month, DEMO_TODAY.day)
  return rows.map(([daysAgo, moment, optionId, status, extra], i) => {
    const date = new Date(base)
    date.setDate(base.getDate() - daysAgo)
    date.setHours(hours[moment], 30)
    return {
      id: `demo-${i + 1}`,
      patientId: 'awa',
      date: date.toISOString(),
      moment,
      optionId,
      optionTitle: all.find((o) => o.id === optionId)!.title,
      status,
      toBuy: 0,
      missing: [],
      shared: true,
      ...extra,
    }
  })
}

export const initialData: AppData = {
  nutritionist: { name: 'Dr Tokpo', role: 'Nutritionniste', officePhone: '+2290197213045', cabinet: 'Cabinet Dr Tokpo', address: 'Cotonou', email: 'dr.tokpo@cabinet.bj' },
  patients: [
    {
      id: 'awa',
      name: 'Awa S.',
      goal: 'Mieux manger',
      followedSince: '2026-10-01',
      phone: '+229 01 52 38 47 21',
      inviteCode: 'TKP427',
      nextAppointment: '5 novembre',
      nextAppointmentTime: '10 h',
      status: 'actif',
      appointmentAt: new Date(2026, 10, 5, 10, 0).toISOString(),
    },
    {
      id: 'koffi',
      name: 'Koffi A.',
      goal: 'Perte de poids',
      followedSince: '2026-09-15',
      phone: '+229 01 66 20 14 08',
      inviteCode: 'KFA512',
      nextAppointment: '6 novembre',
      nextAppointmentTime: '9 h',
      status: 'actif',
      appointmentAt: new Date(2026, 10, 6, 9, 0).toISOString(),
      lastActiveAt: new Date(2026, 9, 24, 20, 30).toISOString(),
    },
    {
      id: 'mariam',
      name: 'Mariam D.',
      goal: 'Prise de poids',
      followedSince: '2026-10-27',
      phone: '+229 01 45 71 09 63',
      inviteCode: 'MRD318',
      nextAppointment: '12 novembre',
      nextAppointmentTime: '15 h',
      status: 'invite',
      appointmentAt: new Date(2026, 10, 12, 15, 0).toISOString(),
    },
  ],
  prefilledDinnerOption: option1,
  plans: [
    {
      patientId: 'awa',
      // Brouillon : tant que le plan n'est pas publié, Awa voit l'écran 2b.
      published: false,
      goalText: 'Mieux manger, sans sauter de repas',
      updatedAt: new Date(2026, 9, 28, 18, 0).toISOString(),
      dinnerOptions: [option2, option3],
      otherMeals,
    },
    {
      patientId: 'koffi',
      published: true,
      needsReview: true,
      goalText: 'Perdre du poids, avec des portions stables',
      updatedAt: new Date(2026, 9, 12, 11, 0).toISOString(),
      dinnerOptions: [option2, option3],
      otherMeals,
    },
    {
      patientId: 'mariam',
      published: false,
      goalText: 'Prendre du poids, avec trois repas par jour',
      updatedAt: new Date(2026, 9, 27, 16, 0).toISOString(),
      dinnerOptions: [],
      otherMeals: { 'petit-dejeuner': [], dejeuner: [], collation: [] },
    },
  ],
  confirmedMeals: seedMeals(),
  settings: { awa: { reminders: true, sharing: true, sharingChangedAt: null } },
  weeklyChecks: [
    {
      id: 'demo-check-1',
      patientId: 'awa',
      date: new Date(2026, 9, 25, 19, 0).toISOString(),
      feeling: 'moyenne',
      difficulty: 'prix',
      weight: 74,
    },
  ],
  cooks: { awa: { name: 'Maman', role: 'Cuisine le soir', phone: '+229 01 97 64 12 30' } },
  // Difficultés de l'écran 5b déjà reçues cette semaine.
  difficulties: [
    { id: 'demo-d1', patientId: 'awa', kind: 'prix', text: 'Budget trop juste pour le dîner', amount: 200, date: new Date(2026, 9, 26, 19, 0).toISOString() },
    { id: 'demo-d2', patientId: 'awa', kind: 'prix', text: 'Budget trop juste pour le dîner', amount: 300, date: new Date(2026, 9, 28, 19, 0).toISOString() },
    { id: 'demo-d3', patientId: 'awa', kind: 'temps', text: 'Pas assez de temps pour cuisiner', date: new Date(2026, 9, 27, 19, 0).toISOString() },
  ],
  weeklyPoints: {
    awa: [
      { label: 'Semaine du 12 oct.', percent: 40 },
      { label: 'Semaine du 19 oct.', percent: 52 },
      { label: 'Cette semaine', percent: 60 },
    ],
    koffi: [
      { label: 'Semaine du 12 oct.', percent: 55 },
      { label: 'Semaine du 19 oct.', percent: 48 },
    ],
  },
  notes: [],
  linkRequests: [],
  nutritionistPrefs: { newMeals: true, linkRequests: true, weeklyChecks: true },
  filters: {
    awa: { have: ['riz', 'haricots', 'legumes-feuilles'], budget: 1000, minutes: 30 },
  },
}

/** Grille des aliments. Photo absente : le libellé s'affiche avec une icône. */
export const gridFoods: { id: GridFood; label: string; short: string; image?: string }[] = [
  { id: 'riz', label: 'Riz', short: 'riz', image: img('riz.jpg') },
  { id: 'haricots', label: 'Haricots', short: 'haricots', image: img('haricots.png') },
  { id: 'tomate', label: 'Tomate', short: 'tomate', image: img('tomate.png') },
  { id: 'oignon', label: 'Oignon', short: 'oignon', image: img('oignon.png') },
  { id: 'legumes-feuilles', label: 'Légumes', short: 'légumes', image: img('legumes-feuilles.jpg') },
  { id: 'poisson', label: 'Poisson', short: 'poisson' },
  { id: 'poulet', label: 'Poulet', short: 'poulet' },
  { id: 'manioc', label: 'Manioc', short: 'manioc' },
]

export const budgetChoices: { value: number; label: string }[] = [
  { value: 500, label: '500\u00a0F' },
  { value: 1000, label: '1\u00a0000\u00a0F' },
  { value: 2000, label: '2\u00a0000\u00a0F' },
  { value: 0, label: 'Rien' },
]

export const timeChoices: { value: number | null; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 h' },
  { value: null, label: 'Plus' },
]

/**
 * Correspondance grille → ingrédients du plan (voir guidelines, « Données de démo »).
 * Un ingrédient est déjà là si tous les aliments listés sont cochés. Liste vide : toujours à acheter.
 */
export const ingredientFromGrid: Record<IngredientId, GridFood[]> = {
  riz: ['riz'],
  haricots: ['haricots'],
  'legumes-feuilles': ['legumes-feuilles'],
  poisson: ['poisson'],
  tomate: ['tomate'],
  'tomate-oignon': ['tomate', 'oignon'],
  'huile-oignon': [],
  plantain: [],
  akassa: [],
  niebe: [], // le niébé n'est pas les haricots
  'poisson-fume': [], // le poisson fumé n'est pas le poisson
}

export const hasIngredient = (ingredient: Ingredient, filters: Filters) => {
  const needs = ingredientFromGrid[ingredient.id]
  return needs.length > 0 && needs.every((f) => filters.have.includes(f))
}

/** Prix du plat complet (vue nutritionniste). */
export const fullPrice = (option: MealOption) => option.ingredients.reduce((sum, i) => sum + i.price, 0)

/** Ingrédients qui manquent avec ce que le patient a déjà. */
export const missingIngredients = (option: MealOption, filters: Filters) =>
  option.ingredients.filter((i) => !hasIngredient(i, filters))

/** Ce qu'il reste à acheter (vue patient). */
export const toBuy = (option: MealOption, filters: Filters) =>
  missingIngredients(option, filters).reduce((sum, i) => sum + i.price, 0)

export const overBudget = (option: MealOption, filters: Filters) => toBuy(option, filters) > filters.budget
export const overTime = (option: MealOption, filters: Filters) =>
  filters.minutes !== null && option.minutes > filters.minutes

/** Règle des options : total à acheter ≤ budget et temps ≤ temps disponible. */
export const isPossible = (option: MealOption, filters: Filters) => !overBudget(option, filters) && !overTime(option, filters)

/** Option de repli : celle du plan qui demande le moins à acheter. */
export const closestOption = (options: MealOption[], filters: Filters) =>
  options.reduce<MealOption | undefined>(
    (best, o) => (!best || toBuy(o, filters) < toBuy(best, filters) ? o : best),
    undefined,
  )

export const formatMinutes = (minutes: number | null) =>
  minutes === null ? 'Sans limite' : minutes >= 60 && minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`

/** Prix écrit « 1 000 F ». */
export const formatPrice = (value: number) =>
  `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0F`

/** Téléphone masqué : « +229 01 •• •• 47 21 ». */
export const maskPhone = (phone: string) => {
  const parts = phone.split(' ')
  return parts.map((p, i) => (i > 1 && i < parts.length - 2 ? '••' : p)).join(' ')
}

export const initials = (name: string) =>
  name
    .replace('.', '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()

/** Repas du jour enregistré le plus récent pour ce moment. */
export const todaysMeal = (meals: ConfirmedMeal[], patientId: string, moment: MealMoment = 'diner') => {
  const today = demoNow()
  return [...meals]
    .reverse()
    .find((m) => m.patientId === patientId && m.moment === moment && isSameDay(new Date(m.date), today))
}

/** Repas partagés avec le nutritionniste : ce que voit sa fiche. */
export const sharedMeals = (meals: ConfirmedMeal[], patientId: string) =>
  meals.filter((m) => m.patientId === patientId && m.shared)

/** Repas du jour hors dîner, affichés sur l'accueil et dans le message de partage. */
export const todayFixedMeals = [
  { moment: 'petit-dejeuner' as const, label: 'Petit déjeuner', short: 'Matin', ...planMomentCards['petit-dejeuner'] },
  { moment: 'dejeuner' as const, label: 'Déjeuner', short: 'Midi', ...planMomentCards.dejeuner },
]
