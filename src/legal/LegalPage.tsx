import { useEffect, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import Logo from '../components/Logo'
import { CITY, CONTACT_EMAIL, LEGAL_UPDATED, PUBLISHER } from './contact'
import { LEGAL_PAGES, legalHref, type LegalPage as Page } from './routes'

const HOME = import.meta.env.BASE_URL
const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-pine underline">{CONTACT_EMAIL}</a>

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[24px] leading-[1.2] text-ink">{title}</h2>
      <div className="flex flex-col gap-3 text-[17px] leading-[1.6] text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </section>
  )
}

function Table({ rows, head }: { head: [string, string, string]; rows: [string, string, string][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-canvas">
      <table className="w-full min-w-[560px] text-left text-[15px]">
        <thead>
          <tr className="text-muted">
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-bold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-line align-top">
              {r.map((c, i) => (
                <td key={i} className={`px-4 py-3 ${i === 0 ? 'font-bold' : ''}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Privacy() {
  return (
    <>
      <p className="text-[19px] leading-[1.6] text-ink">
        NutriCare garde le moins de données possible, ne les vend à personne et ne s'en sert pour aucune publicité. Cette page dit lesquelles, pourquoi, qui les voit et combien de temps.
      </p>
      <Section title="Qui est responsable">
        <p>
          NutriCare est publié par {PUBLISHER} ({CITY}). Chaque nutritionniste reste responsable des informations qu'il saisit sur ses patients et des plans qu'il publie. NutriCare les héberge et les traite pour son compte, uniquement pour faire fonctionner le suivi.
        </p>
        <p>Pour toute question sur vos données : {mail}.</p>
      </Section>
      <Section title="Les données enregistrées">
        <Table
          head={['Qui', 'Données', 'Saisies par']}
          rows={[
            ['Nutritionniste', "Nom, titre, adresse e-mail, numéro WhatsApp du cabinet, nom et ville du cabinet, mot de passe (chiffré, jamais lisible).", 'Le nutritionniste'],
            ['Patient', "Prénom et initiale du nom, numéro WhatsApp, objectif de suivi, date du prochain rendez-vous, plan de repas.", 'Son nutritionniste'],
            ['Patient', "Repas suivis, changés ou sautés et leur raison, points de la semaine, difficultés signalées, préférences de repas, personne qui cuisine, choix du partage, code PIN (chiffré, jamais lisible).", 'Le patient'],
            ['Nutritionniste', 'Notes sur le patient. Elles restent privées : le patient ne les voit jamais.', 'Le nutritionniste'],
            ['Tous', "Adresse IP transformée de façon irréversible, gardée 15 minutes pour bloquer les essais de codes au hasard. Journaux techniques de l'hébergeur.", 'Automatique'],
          ]}
        />
        <p>
          NutriCare ne demande ni nom de famille complet, ni date de naissance, ni pièce d'identité, ni diagnostic. Nous conseillons aux nutritionnistes de choisir un objectif simple (« Mieux manger ») plutôt qu'une maladie.
        </p>
      </Section>
      <Section title="Pourquoi">
        <ul>
          <li>Permettre au patient d'appliquer le plan de son nutritionniste entre deux consultations.</li>
          <li>Permettre au nutritionniste de voir ce qui a vraiment été mangé, pour adapter le plan.</li>
          <li>Protéger les comptes (connexion, code PIN, blocage des essais au hasard).</li>
        </ul>
        <p>
          NutriCare ne fait ni publicité, ni revente, ni profilage, et ne donne aucun conseil médical automatique : chaque option de repas vient du nutritionniste.
        </p>
        <p>
          Le patient donne son accord à la première ouverture de l'app (écran « C'est bien vous ? »). Le nutritionniste l'accepte en créant son compte.
        </p>
      </Section>
      <Section title="Qui voit quoi">
        <ul>
          <li>Un patient ne voit que ses propres données et la fiche publique de son nutritionniste (nom, titre, cabinet, numéro).</li>
          <li>Un nutritionniste ne voit que ses propres patients, jamais ceux d'un autre nutritionniste.</li>
          <li>Les repas enregistrés pendant que le patient a coupé le partage ne sont jamais envoyés au nutritionniste. Le serveur les filtre.</li>
          <li>L'équipe NutriCare n'ouvre les données que pour résoudre un problème signalé ou répondre à une obligation légale.</li>
        </ul>
      </Section>
      <Section title="Où sont les données">
        <p>
          Les données sont enregistrées chez Supabase, sur des serveurs situés aux États-Unis (Virginie). Le site est servi par Vercel Inc. (États-Unis). Ces prestataires agissent pour le compte de NutriCare et ne se servent pas des données pour eux-mêmes. Les échanges sont chiffrés (HTTPS).
        </p>
        <p>
          Le Code du numérique du Bénin encadre ces transferts hors du pays et le traitement des données de santé : NutriCare effectue les démarches prévues auprès de l'Autorité de protection des données personnelles (APDP).
        </p>
      </Section>
      <Section title="Combien de temps">
        <ul>
          <li>Tant que le suivi est actif. Quand le nutritionniste termine un suivi, l'historique reste disponible pour une reprise éventuelle.</li>
          <li>Quand le nutritionniste supprime un patient, sa fiche, son plan, ses repas, ses points, ses notes et son code PIN sont effacés du serveur.</li>
          <li>Les sessions de connexion expirent au bout de 30 jours.</li>
          <li>Les adresses IP transformées sont oubliées après 15 minutes.</li>
        </ul>
      </Section>
      <Section title="Vos droits">
        <p>
          Vous pouvez demander à voir vos données, à les corriger, à les effacer ou vous opposer à leur traitement. Patient : adressez-vous d'abord à votre nutritionniste, qui peut corriger ou supprimer votre fiche. Dans tous les cas, écrivez à {mail}. Nous répondons sous un mois.
        </p>
        <p>
          Si la réponse ne vous satisfait pas, vous pouvez saisir l'APDP (
          <a href="https://apdp.bj" target="_blank" rel="noopener" className="font-bold text-pine underline">apdp.bj</a>).
        </p>
        <p>À tout moment, le patient peut couper le partage de ses repas depuis son profil.</p>
      </Section>
      <Section title="Sécurité">
        <p>
          Mots de passe et codes PIN chiffrés (PBKDF2), 3 essais de PIN au plus, blocage de 15 minutes après trop d'essais de codes, séparation des données par nutritionniste vérifiée par le serveur. En cas de fuite de données, NutriCare prévient l'APDP et les personnes concernées sans délai.
        </p>
      </Section>
    </>
  )
}

function Legal() {
  return (
    <>
      <Section title="Éditeur">
        <p>
          NutriCare est édité par {PUBLISHER}, {CITY}.
          <br />
          Contact : {mail}
          <br />
          Responsable de la publication : {PUBLISHER}.
        </p>
      </Section>
      <Section title="Hébergement">
        <p>
          Site : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis.
          <br />
          Données : Supabase Pte. Ltd., serveurs situés aux États-Unis (Virginie).
        </p>
      </Section>
      <Section title="Avertissement santé">
        <p>
          NutriCare ne remplace pas un avis médical et ne pose aucun diagnostic. Les plans et options de repas viennent du nutritionniste qui suit le patient. En cas d'urgence ou de malaise, contactez un médecin ou les services d'urgence.
        </p>
      </Section>
      <Section title="Contenus">
        <p>
          Les textes, l'interface et le logo de NutriCare ne peuvent pas être repris sans accord. Les plans publiés appartiennent aux nutritionnistes qui les rédigent.
        </p>
      </Section>
      <Section title="Droit applicable">
        <p>Ces mentions et l'usage de NutriCare relèvent du droit béninois, notamment du Code du numérique (loi n° 2017-20).</p>
      </Section>
    </>
  )
}

function Terms() {
  return (
    <>
      <p className="text-[19px] leading-[1.6] text-ink">
        Ces conditions s'appliquent à toute personne qui utilise NutriCare : les nutritionnistes, leurs patients et les visiteurs du site.
      </p>
      <Section title="Le service">
        <p>
          NutriCare aide un patient à appliquer le plan de son nutritionniste au quotidien, et permet au nutritionniste de suivre ce qui a été mangé entre deux consultations. NutriCare ne propose aucun repas de lui-même.
        </p>
      </Section>
      <Section title="Accès">
        <ul>
          <li>
            Nutritionnistes : le compte se crée uniquement avec un code d'accès délivré par l'équipe NutriCare, après vérification. Le code sert une seule fois et expire au bout de 7 jours.
          </li>
          <li>Patients : l'accès se fait par le lien ou le code d'invitation envoyé par leur nutritionniste, puis par un code PIN personnel.</li>
          <li>Chacun garde ses identifiants secrets. Un compte ne doit pas être partagé.</li>
        </ul>
      </Section>
      <Section title="Engagements du nutritionniste">
        <ul>
          <li>Être un professionnel de la nutrition en activité et saisir de vraies informations sur son cabinet.</li>
          <li>N'inscrire que des patients qu'il suit, avec leur accord.</li>
          <li>Rester seul responsable des plans, options de repas et conseils qu'il publie.</li>
        </ul>
      </Section>
      <Section title="Santé">
        <p>
          NutriCare n'est pas un dispositif médical et ne remplace pas une consultation. En cas de malaise, de symptôme inhabituel ou d'urgence, le patient contacte un médecin ou les services d'urgence, pas l'app.
        </p>
      </Section>
      <Section title="Suspension">
        <p>
          L'équipe NutriCare peut désactiver un compte en cas d'usage frauduleux, d'informations fausses ou de manquement à ces conditions. Le nutritionniste peut demander la fermeture de son compte à {mail}.
        </p>
      </Section>
      <Section title="Disponibilité">
        <p>
          NutriCare fait son possible pour que le service fonctionne en continu, mais ne peut pas le garantir. L'app garde une copie des données sur l'appareil pour s'ouvrir avec peu de réseau ; elle se synchronise au retour de la connexion.
        </p>
      </Section>
      <Section title="Modifications">
        <p>Ces conditions peuvent évoluer. La date de mise à jour figure en haut de la page.</p>
      </Section>
    </>
  )
}

function Cookies() {
  return (
    <>
      <p className="text-[19px] leading-[1.6] text-ink">
        NutriCare n'utilise aucun cookie : ni publicité, ni mesure d'audience, ni bouton de réseau social. Le site ne charge rien depuis Google ou un autre service tiers, pas même ses polices.
      </p>
      <Section title="Ce que l'app garde sur votre appareil">
        <p>Pour fonctionner, l'app enregistre quelques éléments dans le stockage de votre navigateur. Ils ne quittent pas votre appareil, sauf vos données de suivi, envoyées au serveur NutriCare.</p>
        <Table
          head={['Élément', 'À quoi il sert', 'Durée']}
          rows={[
            ['Session', 'Rester connecté sans retaper son code ou son mot de passe.', "30 jours, ou jusqu'à la déconnexion"],
            ['Copie des données', "Ouvrir l'app avec peu de réseau, puis synchroniser.", "Jusqu'à la déconnexion"],
            ['Espace utilisé', "Rouvrir l'app patient ou l'espace nutritionniste directement.", "Jusqu'à la déconnexion"],
            ["Fichiers de l'app", "Ouvrir l'app installée sans réseau (service worker).", "Jusqu'à la prochaine version"],
            ['Choix affichés', "Se souvenir que vous avez fermé ce bandeau ou la carte d'installation.", 'Sans limite, effaçable'],
          ]}
        />
        <p>
          Ces éléments sont strictement nécessaires au service : ils ne demandent donc pas d'accord préalable. Vous pouvez les effacer à tout moment dans les réglages de votre navigateur ; il faudra alors vous reconnecter.
        </p>
      </Section>
    </>
  )
}

const CONTENT: Record<Page, () => ReactNode> = {
  confidentialite: Privacy,
  'mentions-legales': Legal,
  conditions: Terms,
  cookies: Cookies,
}

/** Pages légales : même style que la page de présentation. */
export default function LegalPage({ page }: { page: Page }) {
  const Content = CONTENT[page]
  useEffect(() => {
    document.title = `${LEGAL_PAGES[page]} · NutriCare`
    window.scrollTo({ top: 0 })
  }, [page])
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="pt-safe border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-[880px] items-center justify-between gap-4 px-4 md:px-8">
          <a href={HOME} aria-label="Accueil NutriCare">
            <Logo />
          </a>
          <a href={HOME} className="flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-bold text-pine hover:bg-white">
            <ArrowLeft size={18} aria-hidden /> Accueil
          </a>
        </div>
      </header>
      <main id="contenu" className="mx-auto max-w-[880px] px-4 py-10 md:px-8 md:py-14">
        <article className="flex flex-col gap-8 rounded-[32px] bg-white p-6 md:p-10">
          <div>
            <h1 className="text-[36px] leading-[1.1] text-ink md:text-[48px]">{LEGAL_PAGES[page]}</h1>
            <p className="mt-3 text-[15px] text-muted">Mise à jour le {LEGAL_UPDATED}</p>
          </div>
          <Content />
        </article>
        <nav aria-label="Pages d'information" className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[15px] font-bold">
          {(Object.keys(LEGAL_PAGES) as Page[]).map((p) => (
            <a key={p} href={legalHref(p)} aria-current={p === page ? 'page' : undefined} className={p === page ? 'text-ink' : 'text-pine hover:underline'}>
              {LEGAL_PAGES[p]}
            </a>
          ))}
        </nav>
      </main>
    </div>
  )
}
