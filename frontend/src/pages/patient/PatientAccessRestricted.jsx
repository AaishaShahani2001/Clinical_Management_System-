import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

export default function PatientAccessRestricted({
  title = 'Restricted Patient Access',
  message = 'You do not have permission to view another patient’s personal profile, medical records, consultations, or prescriptions.',
}) {
  return (
    <section className="mx-auto max-w-xl rounded-[12px] border border-danger/30 bg-white p-6 text-center">
      <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-danger-light text-danger">
        <ShieldAlert aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-4 text-main-heading font-semibold text-[#0F172A]">{title}</h1>
      <p className="mt-2 text-body leading-6 text-muted">{message}</p>
      <Link
        to="/patient"
        className="mt-5 inline-flex h-10 items-center justify-center rounded-[6px] bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-dark"
      >
        Return to My Dashboard
      </Link>
    </section>
  )
}
