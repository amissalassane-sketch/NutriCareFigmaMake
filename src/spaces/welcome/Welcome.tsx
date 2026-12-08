import { ArrowRight } from 'lucide-react'
import Logo from '../../components/Logo'
import PrimaryButton from '../../components/ui/PrimaryButton'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { useAppState } from '../../state/AppStateProvider'

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

/** 1 · Bienvenue et choix du rôle. */
export default function Welcome() {
  const { dispatch } = useAppState()
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="pt-safe flex items-center justify-between gap-4 px-6 lg:px-8 lg:pt-6">
        <Logo />
      </header>
      <main className="pb-safe mx-auto grid w-full max-w-[1200px] flex-1 grid-cols-1 gap-8 px-6 pt-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8 lg:pb-12">
        <div className="flex aspect-[4/4.2] items-center justify-center rounded-[32px] bg-lemon p-8 lg:aspect-square">
          <img src={img('option-1-plat.jpg')} alt="Plats béninois : sauces, akassa, plantain et poulet" className="aspect-square w-full max-w-[420px] rounded-full object-cover" />
        </div>
        <div className="flex flex-col">
          <h1 className="text-[40px] leading-[1.1] text-ink lg:text-[56px]">Votre plan nutritionnel, au quotidien.</h1>
          <p className="mt-4 text-[18px] text-muted">Avec ce que vous avez à la maison et ce que vous pouvez payer.</p>
          <div className="mt-10 flex flex-col gap-3 lg:max-w-[420px]">
            <PrimaryButton icon={ArrowRight} label="Je suis patient" onClick={() => dispatch({ type: 'setView', view: 'patient' })} />
            <SecondaryButton
              label="Je suis nutritionniste"
              className="text-ink"
              onClick={() => dispatch({ type: 'setView', view: 'nutritionist' })}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
