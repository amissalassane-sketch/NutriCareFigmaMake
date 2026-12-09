import { createPortal } from 'react-dom'
import { MessageCircle, Printer } from 'lucide-react'
import Dialog from '../../components/ui/Dialog'
import { useAppState } from '../../state/AppStateProvider'
import { demoNow } from '../../state/demoData'
import { firstName, getPatient, getPlan, latestCheck, longDate, periodSummary, waLink, weightText } from '../../state/followUp'

const DAYS = 28

/**
 * Bilan de consultation : les 4 dernières semaines d'un patient sur une page.
 * À imprimer ou enregistrer en PDF pour le dossier, ou à envoyer au patient (résumé encourageant).
 * Seulement des faits enregistrés : aucun conseil médical, aucune calorie.
 */
export default function ConsultationReport({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { state } = useAppState()
  const p = getPatient(state, patientId)
  const plan = getPlan(state, patientId)
  if (!p) return null
  const sum = periodSummary(state, patientId, DAYS)
  const check = latestCheck(state, patientId)
  const notes = state.notes.filter((n) => n.patientId === patientId).slice(-3).reverse()
  const today = demoNow().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  const nutritionist = state.nutritionist

  const message = [
    `Bonjour ${firstName(p.name)},`,
    '',
    `Voici votre bilan NutriCare des 4 dernières semaines :`,
    `• ${sum.suivi} repas suivis comme prévu`,
    sum.change ? `• ${sum.change} repas adaptés` : '',
    sum.saute ? `• ${sum.saute} repas sautés` : '',
    `• ${sum.activeDays} jours où vous avez noté vos repas`,
    '',
    sum.percent !== null && sum.percent >= 60 ? 'Bravo pour votre régularité, continuez comme ça.' : 'Chaque repas noté nous aide à ajuster votre plan. On en parle au prochain rendez-vous.',
    p.nextAppointment ? `Prochain rendez-vous : ${p.nextAppointment}${p.nextAppointmentTime ? `, ${p.nextAppointmentTime}` : ''}.` : '',
    '',
    nutritionist.name,
  ]
    .filter((l, i, all) => l !== '' || all[i - 1] !== '')
    .join('\n')

  const report = (
    <div className="flex flex-col gap-5 text-ink">
      <div className="hidden print:block">
        <p className="text-[14px] text-muted">NutriCare · bilan du {today}</p>
        <h1 className="mt-1 text-[28px]">{p.name}</h1>
        <p className="text-[15px] text-muted">
          {nutritionist.name}
          {nutritionist.cabinet ? ` · ${nutritionist.cabinet}` : ''}
        </p>
      </div>
      <p className="text-[16px] text-muted">
        Objectif : {(plan?.goalText || p.goal).replace(/\.$/, '')} · suivi depuis le {longDate(`${p.followedSince}T12:00`).replace(/^1 /, "1er ")}
      </p>

      <dl className="grid grid-cols-3 gap-gutter rounded-3xl bg-lemon p-4 text-center">
        {[
          [sum.suivi, 'suivis'],
          [sum.change, 'adaptés'],
          [sum.saute, 'sautés'],
        ].map(([n, label]) => (
          <div key={label}>
            <dt className="sr-only">Repas {label}</dt>
            <dd className="font-title text-[28px] font-semibold leading-none">{n}</dd>
            <dd className="mt-1 text-[14px]">{label}</dd>
          </div>
        ))}
      </dl>

      <ul className="flex flex-col gap-2 text-[16px]">
        <li>
          <b>{sum.percent === null ? 'Aucun repas noté' : `${sum.percent} % des repas suivis`}</b> sur {sum.total} repas notés, {sum.activeDays} jour{sum.activeDays > 1 ? 's' : ''} actif{sum.activeDays > 1 ? 's' : ''} sur {DAYS}.
        </li>
        <li>Ressenti de la dernière semaine : {check.feeling ? check.feeling.toLowerCase() : 'pas encore renseigné'}.</li>
        <li>Poids déclaré : {weightText(check.weights)}.</li>
      </ul>

      <section>
        <h3 className="font-sans text-[16px] font-bold">Raisons données quand le plan n'a pas été suivi</h3>
        {sum.reasons.length ? (
          <ul className="mt-2 flex flex-col gap-1 text-[16px]">
            {sum.reasons.slice(0, 4).map((r) => (
              <li key={r.key} className="flex justify-between gap-4 border-b border-line py-1.5">
                <span>{r.label}</span>
                <span className="font-bold">{r.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[16px] text-muted">Aucune raison donnée sur la période.</p>
        )}
      </section>

      {notes.length > 0 && (
        <section>
          <h3 className="font-sans text-[16px] font-bold">Dernières notes</h3>
          <ul className="mt-2 flex flex-col gap-2 text-[16px]">
            {notes.map((n) => (
              <li key={n.id}>
                <span className="text-muted">{longDate(n.date)} · </span>
                {n.text}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-[13px] text-muted">Données déclarées par le patient dans NutriCare. Ce bilan ne remplace pas l'avis du professionnel de santé.</p>
    </div>
  )

  return (
    <>
      <Dialog
        open
        title={`Bilan de ${firstName(p.name)} · 4 semaines`}
        onClose={onClose}
        actions={
          <>
            <button type="button" onClick={() => window.print()} className="flex h-14 items-center justify-center gap-2 rounded-full bg-forest font-bold text-white">
              <Printer size={20} aria-hidden /> Imprimer ou enregistrer en PDF
            </button>
            {p.phone && (
              <a href={waLink(p.phone, message)} target="_blank" rel="noopener" className="flex h-14 items-center justify-center gap-2 rounded-full bg-lemon font-bold text-ink">
                <MessageCircle size={20} aria-hidden /> Envoyer le résumé sur WhatsApp
              </a>
            )}
            <button type="button" onClick={onClose} className="h-12 font-bold text-pine">
              Fermer
            </button>
          </>
        }
      >
        {report}
      </Dialog>
      {/* Version imprimée : seule cette page sort à l'impression */}
      {createPortal(<div className="print-report hidden bg-white p-10 print:block">{report}</div>, document.body)}
    </>
  )
}
