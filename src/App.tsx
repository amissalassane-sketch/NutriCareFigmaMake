import AppStateProvider, { useAppState } from './state/AppStateProvider'
import DemoSwitcher from './components/DemoSwitcher'
import NutritionistShell from './spaces/nutritionist/NutritionistShell'
import PatientShell from './spaces/patient/PatientShell'
import { APP_MODE } from './appMode'
import Landing from './landing/Landing'
import AdminApp from './admin/AdminApp'
import LegalPage from './legal/LegalPage'
import CookieNotice from './legal/CookieNotice'
import { currentLegalPage } from './legal/routes'

if (APP_MODE === 'pro') document.title = 'NutriCare Pro'

function Spaces() {
  const { state } = useAppState()
  // Apps séparées : chacune n'affiche que son espace. La démo garde la bascule entre les deux.
  if (APP_MODE === 'pro') return <NutritionistShell />
  if (APP_MODE === 'patient') return <PatientShell />
  return state.ui.view === 'patient' ? <PatientShell /> : <NutritionistShell />
}

export default function App() {
  // Pages d'information (confidentialité, mentions légales, conditions, cookies) : à leur propre adresse.
  const legal = currentLegalPage()
  if (legal) return <LegalPage page={legal} />
  // Espace administrateur : pas d'état d'app, seulement les comptes et les chiffres.
  if (APP_MODE === 'admin') return <AdminApp />
  // Sans paramètre et sans session : la page de présentation, sans charger l'état de l'app.
  if (APP_MODE === 'landing')
    return (
      <>
        <Landing />
        <CookieNotice />
      </>
    )
  return (
    <AppStateProvider>
      {APP_MODE !== 'demo' && <CookieNotice inline />}
      <Spaces />
      {APP_MODE === 'demo' && <DemoSwitcher />}
    </AppStateProvider>
  )
}
