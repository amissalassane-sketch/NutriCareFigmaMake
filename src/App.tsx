import AppStateProvider, { useAppState } from './state/AppStateProvider'
import DemoSwitcher from './components/DemoSwitcher'
import NutritionistShell from './spaces/nutritionist/NutritionistShell'
import PatientShell from './spaces/patient/PatientShell'

function Spaces() {
  const { state } = useAppState()
  return state.ui.view === 'patient' ? <PatientShell /> : <NutritionistShell />
}

export default function App() {
  return (
    <AppStateProvider>
      <Spaces />
      <DemoSwitcher />
    </AppStateProvider>
  )
}
