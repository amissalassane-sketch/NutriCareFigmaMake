import AppStateProvider, { useAppState } from './state/AppStateProvider'
import DemoSwitcher from './components/DemoSwitcher'
import NutritionistShell from './spaces/nutritionist/NutritionistShell'
import PatientShell from './spaces/patient/PatientShell'
import { APP_MODE } from './appMode'
import Landing from './landing/Landing'

if (APP_MODE === 'pro') document.title = 'NutriCare Pro'

function Spaces() {
  const { state } = useAppState()
  // Apps séparées : chacune n'affiche que son espace. La démo garde la bascule entre les deux.
  if (APP_MODE === 'pro') return <NutritionistShell />
  if (APP_MODE === 'patient') return <PatientShell />
  return state.ui.view === 'patient' ? <PatientShell /> : <NutritionistShell />
}

export default function App() {
  // Sans paramètre et sans session : la page de présentation, sans charger l'état de l'app.
  if (APP_MODE === 'landing') return <Landing />
  return (
    <AppStateProvider>
      <Spaces />
      {APP_MODE === 'demo' && <DemoSwitcher />}
    </AppStateProvider>
  )
}
