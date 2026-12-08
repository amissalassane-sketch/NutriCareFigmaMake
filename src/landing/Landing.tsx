import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ChefHat,
  ChevronDown,
  ClipboardList,
  Coins,
  EyeOff,
  HandPlatter,
  KeyRound,
  LineChart,
  Lock,
  MessageCircle,
  Ruler,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Stethoscope,
  Timer,
  TriangleAlert,
  Unlock,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import Logo from '../components/Logo'
import { isSliding, slide } from '../components/ui/slide'
import { LEGAL_PAGES, legalHref, type LegalPage as LegalPageName } from '../legal/routes'
import { CONTACT_EMAIL } from '../legal/contact'

const base = import.meta.env.BASE_URL
const shot = (name: string) => `${base}landing/${name}.webp`
/** Capture de l'app patient déjà placée dans un vrai cadre d'iPhone (cadre Apple Design Resources). */
const iphone = (name: string) => shot(`${name}-iphone`)
const photo = (name: string) => `${base}images/${name}`
const PRO = `${base}?app=pro`
const PATIENT = `${base}?app=patient`
const DEMO = `${base}?app=demo`

/* ---------- Briques ---------- */

/** Clic sur un lien à rond citron : le rond glisse, puis la page change. */
function slideNavigate(e: MouseEvent<HTMLAnchorElement>) {
  // Ctrl/Cmd/Maj-clic ou clic du milieu : comportement normal du navigateur
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const el = e.currentTarget
  if (isSliding(el)) return
  slide(el, () => window.location.assign(el.href))
}

/** Même bouton que l'app : pilule vert forêt, rond citron à gauche. */
function PrimaryLink({ href, label, icon: Icon = ArrowRight, className = '' }: { href: string; label: string; icon?: LucideIcon; className?: string }) {
  return (
    <a
      href={href}
      onClick={slideNavigate}
      className={`slide-btn flex h-14 min-w-0 items-center gap-3 rounded-full bg-forest pl-1.5 pr-6 text-[17px] font-bold text-white transition hover:bg-[#0f3326] active:scale-[0.99] [--dot:44px] [--slide-extra:18px] [--slide-label:-38px] ${className}`}
    >
      <span className="slide-dot flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon text-ink">
        <Icon size={24} strokeWidth={2} aria-hidden />
      </span>
      <span className="slide-label truncate">{label}</span>
    </a>
  )
}

function SecondaryLink({ href, label, icon: Icon, className = '' }: { href: string; label: string; icon?: LucideIcon; className?: string }) {
  return (
    <a
      href={href}
      className={`flex h-14 min-w-0 items-center justify-center gap-3 rounded-full bg-white px-6 text-[17px] font-bold text-pine transition hover:bg-lemon-soft active:scale-[0.99] ${className}`}
    >
      {Icon && <Icon size={22} strokeWidth={2} aria-hidden className="shrink-0" />}
      <span className="truncate">{label}</span>
    </a>
  )
}

function Eyebrow({ children, tone = 'light' }: { children: ReactNode; tone?: 'light' | 'dark' }) {
  return (
    <p
      className={`inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-bold uppercase tracking-[0.08em] ${
        tone === 'dark' ? 'bg-white/10 text-lemon' : 'bg-lemon-soft text-pine'
      }`}
    >
      {children}
    </p>
  )
}

function SectionTitle({ eyebrow, title, intro, id, tone = 'light' }: { eyebrow: string; title: string; intro?: string; id: string; tone?: 'light' | 'dark' }) {
  return (
    <div className="max-w-[680px]">
      <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
      <h2 id={id} className={`mt-4 text-[32px] leading-[1.15] md:text-[44px] ${tone === 'dark' ? 'text-white' : 'text-ink'}`}>
        {title}
      </h2>
      {intro && <p className={`mt-4 text-[18px] ${tone === 'dark' ? 'text-white/75' : 'text-muted'}`}>{intro}</p>}
    </div>
  )
}

/** Cadre de téléphone autour d'une vraie capture de l'app. */
function Phone({ src, alt, className = '', eager = false }: { src: string; alt: string; className?: string; eager?: boolean }) {
  return (
    <img
      src={src}
      alt={alt}
      width={703}
      height={1411}
      loading={eager ? 'eager' : 'lazy'}
      className={`block h-auto w-full drop-shadow-[0_30px_40px_rgba(20,32,26,0.28)] ${className}`}
    />
  )
}

/** Cadre de navigateur autour d'une capture de l'espace nutritionniste. */
function Browser({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_30px_60px_-24px_rgba(20,32,26,0.3)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-line bg-canvas px-4" aria-hidden>
        <span className="size-2.5 rounded-full bg-line" />
        <span className="size-2.5 rounded-full bg-line" />
        <span className="size-2.5 rounded-full bg-line" />
      </div>
      <img src={src} alt={alt} width={1920} height={1200} loading="lazy" className="block h-auto w-full" />
    </div>
  )
}

function Feature({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-lemon-soft text-pine">
        <Icon size={24} strokeWidth={2} aria-hidden />
      </span>
      <div>
        <h3 className="text-[19px] text-ink">{title}</h3>
        <p className="mt-1 text-[16px] text-muted">{text}</p>
      </div>
    </li>
  )
}

/* ---------- Sections ---------- */

const nav = [
  { href: '#comment', label: 'Comment ça marche' },
  { href: '#patients', label: 'Patients' },
  { href: '#nutritionnistes', label: 'Nutritionnistes' },
  { href: '#confiance', label: 'Confiance' },
  { href: '#questions', label: 'Questions' },
]

function Header() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className={`sticky top-0 z-30 transition ${scrolled ? 'border-b border-line bg-canvas/90 backdrop-blur' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center gap-6 px-4 md:px-8">
        <a href={base} aria-label="NutriCare, accueil">
          <Logo />
        </a>
        <nav aria-label="Sections" className="mx-auto hidden items-center gap-1 xl:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="whitespace-nowrap rounded-full px-3 py-2 text-[15px] font-bold text-muted transition hover:bg-white hover:text-ink">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 xl:ml-0">
          <a href={PRO} className="hidden h-11 items-center whitespace-nowrap rounded-full px-4 text-[15px] font-bold text-pine transition hover:bg-white sm:flex">
            Espace nutritionniste
          </a>
          <a href={PATIENT} onClick={slideNavigate} className="slide-btn flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-forest pl-1.5 pr-4 text-[15px] font-bold text-white transition hover:bg-[#0f3326] [--dot:32px] [--slide-extra:10px] [--slide-label:-30px]">
            <span className="slide-dot flex size-8 items-center justify-center rounded-full bg-lemon text-ink">
              <KeyRound size={18} strokeWidth={2} aria-hidden />
            </span>
            <span className="slide-label">J'ai un code</span>
          </a>
        </div>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 pb-16 pt-8 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-14">
      <div>
        <Eyebrow>Pour les nutritionnistes et leurs patients</Eyebrow>
        <h1 id="hero-title" className="mt-5 text-[40px] leading-[1.08] text-ink sm:text-[52px] lg:text-[60px]">
          Le plan de votre nutritionniste, appliqué au quotidien.
        </h1>
        <p className="mt-6 max-w-[560px] text-[19px] text-muted">
          Entre deux consultations, NutriCare aide chaque patient à choisir ses repas dans son plan, avec ce qu'il a, son budget et son temps.
          Et le nutritionniste voit enfin ce qui a été mangé.
        </p>
        <div className="mt-8 flex max-w-[520px] flex-col gap-3 sm:flex-row">
          <PrimaryLink href={PATIENT} label="J'ai reçu un code" className="sm:flex-1" />
          <SecondaryLink href={PRO} label="Je suis nutritionniste" icon={Stethoscope} className="sm:flex-1" />
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[15px] font-bold text-pine">
          {['Aucun repas inventé', 'Prix en FCFA', 'Sur téléphone, sans installation'].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <BadgeCheck size={20} strokeWidth={2} aria-hidden />
              {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mx-auto w-full max-w-[520px]">
        <div className="absolute inset-x-0 bottom-0 top-12 rounded-[48px] bg-lemon" aria-hidden />
        <img src={photo('option-1-plat.jpg')} alt="" className="absolute -right-2 top-2 hidden size-40 rounded-full object-cover shadow-lg sm:block" />
        <div className="relative mx-auto w-[64%] max-w-[300px] pt-4">
          <Phone eager src={iphone('p-home')} alt="Accueil de l'app patient : le dîner du soir et les repas du jour, avec leur statut" />
        </div>
        {/* Rappels flottants, mêmes pastilles que l'app */}
        <div className="absolute bottom-24 left-0 hidden rounded-2xl bg-white p-3 pr-4 shadow-lg sm:flex sm:items-center sm:gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-lemon-soft text-pine">
            <ShoppingBasket size={20} strokeWidth={2} aria-hidden />
          </span>
          <span className="text-[14px] font-bold text-ink">≈ 300 F à acheter</span>
        </div>
        <div className="absolute bottom-8 right-0 hidden rounded-2xl bg-white p-3 pr-4 shadow-lg sm:flex sm:items-center sm:gap-3">
          <span className="inline-flex h-7 items-center rounded-lg bg-lemon-soft px-2.5 text-[13px] font-bold uppercase tracking-[0.08em] text-pine">Suivi</span>
          <span className="text-[14px] font-bold text-ink">Envoyé au nutritionniste</span>
        </div>
      </div>
    </section>
  )
}

function Problem() {
  const items: { icon: LucideIcon; title: string; text: string }[] = [
    {
      icon: ShoppingBasket,
      title: 'Le plan ne connaît pas le marché du jour',
      text: "Il manque un ingrédient, le prix a monté, et le repas prévu devient impossible ce soir.",
    },
    {
      icon: Timer,
      title: 'Le temps et le budget changent chaque jour',
      text: "Une journée chargée, une fin de mois serrée, la famille qui mange autre chose : le plan papier ne s'adapte pas.",
    },
    {
      icon: EyeOff,
      title: 'Le nutritionniste ne voit rien avant le rendez-vous',
      text: "Il découvre les difficultés des semaines plus tard, quand le patient s'est déjà découragé.",
    },
  ]
  return (
    <section aria-labelledby="constat" className="bg-white py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionTitle
          id="constat"
          eyebrow="Le constat"
          title="Entre deux rendez-vous, le plan reste souvent sur le papier."
          intro="Les recommandations sont bonnes. C'est leur application, repas après repas, qui est difficile."
        />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {items.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-3xl bg-canvas p-6">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-peach text-clay">
                <Icon size={24} strokeWidth={2} aria-hidden />
              </span>
              <h3 className="mt-5 text-[21px] text-ink">{title}</h3>
              <p className="mt-2 text-[16px] text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    {
      n: 1,
      title: 'Le nutritionniste compose le plan',
      text: "Pour chaque repas, il prévoit deux ou trois options, avec les portions, les ingrédients et le budget. Il invite son patient par WhatsApp, avec un code.",
      img: shot('n-file'),
      alt: "Fiche d'une patiente dans l'espace nutritionniste : repas récents, habitudes et progrès",
      wide: true,
    },
    {
      n: 2,
      title: 'Le patient choisit selon sa journée',
      text: "Il indique ce qu'il a déjà, son budget et son temps. NutriCare lui montre les options de son plan qui conviennent, jamais un repas inventé.",
      img: iphone('p-options'),
      alt: 'Options du dîner filtrées selon les aliments disponibles, le budget et le temps',
      wide: false,
    },
    {
      n: 3,
      title: 'Chaque repas revient au nutritionniste',
      text: "Suivi, changé ou sauté, avec la raison. Le nutritionniste voit les habitudes et les difficultés qui reviennent, et ajuste le plan au bon moment.",
      img: iphone('p-saved'),
      alt: 'Confirmation : le repas est envoyé au nutritionniste',
      wide: false,
    },
  ]
  return (
    <section id="comment" aria-labelledby="comment-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionTitle id="comment-title" eyebrow="Comment ça marche" title="Trois étapes, un seul plan : celui du nutritionniste." />
        <ol className="mt-14 grid gap-6 lg:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="flex flex-col rounded-3xl bg-white p-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-lemon font-title text-[18px] font-semibold text-ink">{s.n}</span>
              <h3 className="mt-5 text-[22px] text-ink">{s.title}</h3>
              <p className="mt-2 text-[16px] text-muted">{s.text}</p>
              {/* Même cadre pour les trois étapes : les visuels s'alignent */}
              <div className="mt-6 flex justify-center overflow-hidden rounded-2xl bg-canvas px-4 pt-6" style={{ aspectRatio: '4 / 5' }}>
                {s.wide ? (
                  <div className="h-full w-full overflow-hidden rounded-t-xl border border-b-0 border-line bg-white">
                    {/* Zoom sur le haut de la fiche patient, lisible à cette taille */}
                    <img src={s.img} alt={s.alt} loading="lazy" className="w-[230%] max-w-none -translate-x-[17%]" />
                  </div>
                ) : (
                  <img src={s.img} alt={s.alt} loading="lazy" className="h-full w-[78%] object-cover object-top" />
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ForPatients() {
  return (
    <section id="patients" aria-labelledby="patients-title" className="scroll-mt-20 bg-white py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-4 md:px-8 lg:grid-cols-[1fr_1.1fr]">
        <div className="relative mx-auto w-full max-w-[440px] lg:order-none">
          <div className="absolute inset-x-6 bottom-0 top-16 rounded-[48px] bg-lemon-soft" aria-hidden />
          <div className="relative mx-auto w-[70%] max-w-[300px]">
            <Phone src={iphone('p-detail')} alt="Détail d'un repas : prix à acheter, temps, portions fixées par le nutritionniste" />
          </div>
        </div>
        <div>
          <SectionTitle
            id="patients-title"
            eyebrow="Pour les patients"
            title="Savoir quoi manger ce soir, sans se tromper de plan."
            intro="Une app simple, pensée pour le téléphone, avec de grands boutons et des mots de tous les jours."
          />
          <ul className="mt-10 grid gap-7 sm:grid-cols-2">
            <Feature icon={UtensilsCrossed} title="Seulement les repas de votre plan" text="Les options viennent toutes de votre nutritionniste. Rien n'est ajouté par l'app." />
            <Feature icon={Ruler} title="Des portions faciles à mesurer" text="Un poing, une louche, la moitié de l'assiette : pas besoin de balance." />
            <Feature icon={Coins} title="Votre budget en FCFA" text="Vous voyez ce qu'il reste à acheter, selon ce que vous avez déjà à la maison." />
            <Feature icon={ChefHat} title="Pour la personne qui cuisine" text="Partagez le plan du jour par WhatsApp à celui ou celle qui prépare les repas." />
            <Feature icon={KeyRound} title="Un code PIN, c'est tout" text="Pas de mot de passe à retenir. Votre nutritionniste vous envoie un code pour commencer." />
            <Feature icon={Smartphone} title="Rien à installer" text="NutriCare s'ouvre dans le navigateur du téléphone, depuis le lien reçu." />
          </ul>
          <div className="mt-10 max-w-[360px]">
            <PrimaryLink href={PATIENT} label="J'ai reçu un code" />
          </div>
        </div>
      </div>
    </section>
  )
}

function ForNutritionists() {
  return (
    <section id="nutritionnistes" aria-labelledby="pro-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <SectionTitle
            id="pro-title"
            eyebrow="Pour les nutritionnistes"
            title="Suivez vos patients entre deux consultations."
            intro="Voyez ce qu'ils mangent vraiment, avec leur budget et ce qu'ils trouvent au marché. Et arrivez au rendez-vous en sachant quoi ajuster."
          />
          <SecondaryLink href={PRO} label="Ouvrir l'espace nutritionniste" icon={ArrowRight} className="w-full lg:w-auto" />
        </div>
        <div className="mt-12">
          <Browser src={shot('n-list')} alt="Liste des patients : repas appliqués, écarts récurrents et prochains rendez-vous" />
        </div>
        <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <Feature icon={LineChart} title="Les repas appliqués, chaque semaine" text="Suivis, changés ou sautés : vous voyez la part du plan réellement appliquée." />
          <Feature icon={TriangleAlert} title="Les difficultés qui reviennent" text="Budget, temps, ingrédient manquant, repas en famille : les écarts répétés sont signalés." />
          <Feature icon={ClipboardList} title="Des plans faciles à composer" text="Options par repas, portions, ingrédients et budget. Un plan n'est visible qu'une fois publié." />
          <Feature icon={MessageCircle} title="Invitation par WhatsApp" text="Un code d'invitation par patient, envoyé en un clic depuis votre espace." />
          <Feature icon={CalendarDays} title="Les rendez-vous au même endroit" text="Le prochain rendez-vous de chaque patient, et l'agenda de la semaine." />
          <Feature icon={Unlock} title="Un accès que vous gardez en main" text="Un patient a oublié son code ? Vous débloquez son accès depuis sa demande." />
        </ul>
      </div>
    </section>
  )
}

function Trust() {
  const items: { icon: LucideIcon; title: string; text: string }[] = [
    {
      icon: HandPlatter,
      title: 'Aucun repas inventé',
      text: "Chaque option vient du nutritionniste. NutriCare filtre et rappelle, il ne propose jamais de lui-même.",
    },
    {
      icon: Stethoscope,
      title: 'Pas de conseil médical automatique',
      text: "Pas de calories, pas de diagnostic, pas de recommandation générée. Le professionnel de santé reste le seul à décider.",
    },
    {
      icon: Lock,
      title: 'Chacun ne voit que ses données',
      text: "Un patient n'accède qu'à son propre plan et à ses repas. Sur le serveur, les codes PIN sont enregistrés chiffrés.",
    },
    {
      icon: ShieldCheck,
      title: 'Le patient garde la main',
      text: "Il choisit de partager ses repas avec son nutritionniste et peut arrêter le partage à tout moment.",
    },
  ]
  return (
    <section id="confiance" aria-labelledby="confiance-title" className="scroll-mt-20 bg-forest py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionTitle
          id="confiance-title"
          tone="dark"
          eyebrow="Confiance"
          title="Un outil au service du nutritionniste, pas à sa place."
          intro="Un outil utilisé avec des patients doit éviter deux risques : les erreurs de conseil et les fuites de données. NutriCare est construit autour."
        />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2">
          {items.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/10">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-lemon text-ink">
                <Icon size={24} strokeWidth={2} aria-hidden />
              </span>
              <h3 className="mt-5 text-[21px] text-white">{title}</h3>
              <p className="mt-2 text-[16px] text-white/75">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function LocalFood() {
  const foods = [
    { src: photo('option-2-poisson-plantain.jpg'), label: 'Poisson, plantain et salade' },
    { src: photo('option-3-akassa.jpg'), label: 'Akassa et sauce tomate au niébé' },
    { src: photo('option-1-plat.jpg'), label: 'Riz, haricots et légumes-feuilles' },
    { src: photo('petit-dejeuner.jpg'), label: 'Bouillie de mil' },
  ]
  return (
    <section aria-labelledby="local-title" className="py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionTitle
          id="local-title"
          eyebrow="Pensé pour le Bénin"
          title="Des plats d'ici, des prix d'ici."
          intro="Les plans parlent de riz, de haricots, d'akassa et de poisson, avec des portions simples et des budgets en francs CFA."
        />
        <ul className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {foods.map((f) => (
            <li key={f.label} className="overflow-hidden rounded-3xl bg-white">
              <img src={f.src} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              <p className="p-4 text-[16px] font-bold text-ink">{f.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const faq: { q: string; a: string }[] = [
  {
    q: "Je n'ai pas de code. Comment commencer ?",
    a: "NutriCare s'utilise avec votre nutritionniste : c'est lui qui vous invite. Demandez-lui de vous inscrire ; vous recevrez un lien par WhatsApp avec votre code.",
  },
  {
    q: 'Faut-il installer une application ?',
    a: "Non. NutriCare s'ouvre dans le navigateur du téléphone, depuis le lien reçu. Vous pouvez ensuite l'ajouter à l'écran d'accueil.",
  },
  {
    q: 'NutriCare remplace-t-il mon nutritionniste ?',
    a: "Non. L'app vous aide à appliquer le plan qu'il a écrit pour vous. Pour toute question de santé, c'est à lui, ou à votre médecin, qu'il faut s'adresser.",
  },
  {
    q: 'Qui voit ce que je mange ?',
    a: "Seulement votre nutritionniste, et seulement si le partage est activé. Vous pouvez l'arrêter à tout moment depuis votre profil.",
  },
  {
    q: "J'ai oublié mon code PIN.",
    a: "Après trois essais, l'accès se bloque pour vous protéger. Prévenez votre nutritionniste : il débloque votre accès et vous choisissez un nouveau code.",
  },
  {
    q: 'Je suis nutritionniste. Comment avoir un compte ?',
    a: "Les comptes nutritionnistes sont ouverts sur invitation pour le moment. Si vous en avez un, connectez-vous à l'espace nutritionniste.",
  },
]

function Faq() {
  return (
    <section id="questions" aria-labelledby="questions-title" className="scroll-mt-20 bg-white py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 md:px-8 lg:grid-cols-[1fr_1.4fr]">
        <SectionTitle id="questions-title" eyebrow="Questions" title="Ce qu'on nous demande le plus." />
        <div className="divide-y divide-line rounded-3xl bg-canvas px-6">
          {faq.map(({ q, a }) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[18px] font-bold text-ink [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown size={22} strokeWidth={2} aria-hidden className="shrink-0 text-pine transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-[16px] text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <div className="relative overflow-hidden rounded-[40px] bg-lemon px-6 py-14 text-center md:px-16">
          <img src={photo('option-3-akassa.jpg')} alt="" className="absolute -left-10 -top-10 hidden size-44 rounded-full object-cover md:block" />
          <img src={photo('option-2-poisson-plantain.jpg')} alt="" className="absolute -bottom-12 -right-8 hidden size-52 rounded-full object-cover md:block" />
          <h2 id="cta-title" className="relative mx-auto max-w-[640px] text-[34px] leading-[1.15] text-ink md:text-[46px]">
            Le bon repas, au bon moment, dans le bon plan.
          </h2>
          <div className="relative mx-auto mt-8 flex max-w-[520px] flex-col gap-3 sm:flex-row">
            <PrimaryLink href={PATIENT} label="J'ai reçu un code" className="sm:flex-1" />
            <SecondaryLink href={PRO} label="Je suis nutritionniste" icon={Stethoscope} className="sm:flex-1" />
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-line py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 md:flex-row md:items-start md:justify-between md:px-8">
        <div className="max-w-[360px]">
          <Logo />
          <p className="mt-3 text-[15px] text-muted">Le plan de votre nutritionniste, appliqué au quotidien. Conçu à Cotonou.</p>
        </div>
        <nav aria-label="Liens" className="grid grid-cols-2 gap-x-12 gap-y-3 text-[15px] font-bold">
          <a href={PATIENT} className="text-pine hover:underline">App patient</a>
          <a href="#comment" className="text-pine hover:underline">Comment ça marche</a>
          <a href={PRO} className="text-pine hover:underline">Espace nutritionniste</a>
          <a href="#questions" className="text-pine hover:underline">Questions</a>
          <a href={DEMO} className="text-pine hover:underline">Voir la démo</a>
          <a href="#confiance" className="text-pine hover:underline">Confiance</a>
        </nav>
      </div>
      <div className="mx-auto mt-10 flex max-w-[1200px] flex-col gap-3 px-4 md:flex-row md:items-center md:justify-between md:px-8">
        <p className="text-[13px] text-muted">
          NutriCare ne remplace pas un avis médical. En cas d'urgence, contactez un professionnel de santé.
        </p>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-bold">
          {(Object.keys(LEGAL_PAGES) as LegalPageName[]).map((p) => (
            <a key={p} href={legalHref(p)} className="text-muted hover:text-pine hover:underline">
              {LEGAL_PAGES[p]}
            </a>
          ))}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-muted hover:text-pine hover:underline">Contact</a>
        </nav>
      </div>
    </footer>
  )
}

/** Page de présentation publique de NutriCare. */
export default function Landing() {
  useEffect(() => {
    document.title = 'NutriCare · Le plan de votre nutritionniste, appliqué au quotidien'
  }, [])
  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-white">
        Aller au contenu
      </a>
      <Header />
      <main id="contenu">
        <Hero />
        <Problem />
        <HowItWorks />
        <ForPatients />
        <ForNutritionists />
        <Trust />
        <LocalFood />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}
