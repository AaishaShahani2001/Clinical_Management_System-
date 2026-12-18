import { Check } from 'lucide-react'
import { registrationSteps } from '../data/registrationOptions.js'

export default function RegistrationStepper({ current }) {
  return (
    <ol className="grid grid-cols-2 gap-3 rounded-[12px] border border-divider bg-white p-3 sm:p-4 lg:grid-cols-4">
      {registrationSteps.map((step, index) => {
        const complete = index < current
        const active = index === current
        return (
          <li
            key={step.title}
            aria-current={active ? 'step' : undefined}
            className={`flex min-w-0 items-center gap-3 rounded-[10px] px-2 py-2 ${active ? 'bg-primary-light' : ''}`}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${
                complete
                  ? 'bg-success text-white'
                  : active
                    ? 'bg-primary text-white'
                    : 'bg-table-header text-muted'
              }`}
            >
              {complete ? <Check className="size-4" aria-hidden="true" /> : String(index + 1).padStart(2, '0')}
            </span>
            <span className="min-w-0">
              <span className={`block truncate text-[13px] font-semibold ${active ? 'text-primary' : complete ? 'text-body-text' : 'text-muted'}`}>
                {step.title}
              </span>
              <span className="block truncate text-[11px] leading-4 text-muted">{step.caption}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
