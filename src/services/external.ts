/**
 * Liens vers les apps déjà installées sur le téléphone : WhatsApp, téléphone, agenda.
 * Pas de compte tiers à connecter, rien n'est envoyé à ces services tant que la personne ne touche pas le bouton.
 */
import { isIOS } from '../pwa'

/** Lien WhatsApp (wa.me) vers un numéro, message prérempli facultatif. */
export const whatsappLink = (phone: string, text = '') =>
  `https://wa.me/${phone.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

type CalendarEvent = { title: string; start: Date; minutes?: number; location?: string; details?: string; daily?: boolean }

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Fichier .ics : ouvert par Calendrier (iPhone), Google Agenda, Outlook… */
function downloadIcs(e: CalendarEvent) {
  const end = new Date(e.start.getTime() + (e.minutes ?? 45) * 60_000)
  const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NutriCare//FR',
    'BEGIN:VEVENT',
    `UID:${stamp(e.start)}-${Math.random().toString(36).slice(2)}@nutricare`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(e.start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(e.title)}`,
    ...(e.daily ? ['RRULE:FREQ=DAILY'] : []),
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
    ...(e.details ? [`DESCRIPTION:${esc(e.details)}`] : []),
    'BEGIN:VALARM',
    `TRIGGER:${e.daily ? 'PT0M' : '-PT2H'}`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(e.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'rendez-vous-nutricare.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Lien Google Agenda prérempli (Android et ordinateur). */
const googleCalendarLink = (e: CalendarEvent) => {
  const end = new Date(e.start.getTime() + (e.minutes ?? 45) * 60_000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${stamp(e.start)}/${stamp(end)}`,
    ...(e.location ? { location: e.location } : {}),
    ...(e.details ? { details: e.details } : {}),
    ...(e.daily ? { recur: 'RRULE:FREQ=DAILY' } : {}),
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

/** Ajoute un rendez-vous à l'agenda du téléphone : Calendrier sur iPhone, Google Agenda ailleurs. */
export function addToCalendar(e: CalendarEvent) {
  if (isIOS()) return downloadIcs(e)
  window.open(googleCalendarLink(e), '_blank', 'noopener')
}
