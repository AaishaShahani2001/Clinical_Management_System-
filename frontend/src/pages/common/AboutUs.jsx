import { Link } from 'react-router-dom'
import { Award, Eye, Heart, Lock, Scale, ShieldCheck, Target } from 'lucide-react'
import teamPhoto from '../../assets/images/screen.png'
import carePhoto from '../../assets/images/about_image.png'
import Footer from '../../layouts/Footer/Footer.jsx'
import Header from '../../layouts/Header/Header.jsx'

const stats = [
  { value: '12+', label: 'Care teams represented' },
  { value: '85+', label: 'Visit types organized' },
  { value: '15k+', label: 'Patient records in view' },
]

const principles = [
  {
    title: 'Our Mission',
    icon: Target,
    text: 'Give each clinic one place to arrange visits, records, and front-desk work without scattering that work across separate tools.',
    points: ['Keep scheduling, records, and billing in one portal', 'Match each person to the role they sign in with'],
  },
  {
    title: 'Our Vision',
    icon: Eye,
    text: 'Support a clinic day where staff, clinicians, and patients open the same system and see only the work that belongs to them.',
    points: ['Connect the front desk with clinical follow-up', 'Keep administrative steps in a clear order'],
  },
]

const values = [
  { title: 'Compassion', icon: Heart, text: 'The portal is arranged around the person receiving care, from the visit request through follow-up.' },
  { title: 'Integrity', icon: Scale, text: 'Role-based sign-in keeps each area with the people who are meant to open it.' },
  { title: 'Excellence', icon: Award, text: 'Lists, schedules, and records use the same layout so daily work stays consistent.' },
  { title: 'Patient privacy', icon: Lock, text: 'Clinical pages stay behind sign-in. This public page does not show patient records.' },
]

const approach = [
  { title: 'Patient and doctor directories', text: 'Patient and doctor pages organize who is registered and who is on the schedule.' },
  { title: 'Appointment pathways', text: 'Booking, the day list, and schedule changes sit with the front desk and clinic routes.' },
  { title: 'Records and prescriptions', text: 'Record and prescription views are available where a role already has that page.' },
  { title: 'Users and roles', text: 'Clinic administrators assign roles. Each portal opens only for its own role.' },
  { title: 'Front desk operations', text: 'Reception sign-in opens the existing front desk, including the day’s queue.' },
]

function AboutUs() {
  return (
    <div className="min-h-svh bg-app-background text-body-text">
      <Header />
      <main className="overflow-x-hidden">
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <p className="text-label text-muted">
            <Link to="/" className="hover:text-primary">Home</Link>
            <span className="mx-1.5">/</span>
            About Us
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">About Us</h1>
          <p className="mt-2 max-w-3xl text-base leading-7 text-muted">
            Delivering organized clinical management for visits, records, and the front desk.
          </p>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2">
          <figure className="relative min-w-0">
            <img
              src={teamPhoto}
              alt="Clinicians walking through a clinic hallway"
              className="aspect-[5/4] w-full rounded-[16px] object-cover"
            />
            <figcaption className="absolute bottom-4 left-4 max-w-[16rem] rounded-[12px] bg-white/95 px-3 py-2 shadow-sm">
              <span className="block text-label font-semibold">Clinical team</span>
              <span className="block text-[12px] leading-5 text-muted">Shared workspace for desk and clinical staff</span>
            </figcaption>
          </figure>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Who we are</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">A Modern Standard in Clinical Management</h2>
            <p className="mt-3 text-body leading-6 text-muted">
              CuraClinic was put together so a clinic can keep scheduling, records, billing, and staff access in one system. The public pages introduce the clinic. The working pages open after sign-in.
            </p>
            <p className="mt-3 text-body leading-6 text-muted">
              Front desk, clinician, patient, and administrator accounts each land in their own area. Unfinished modules stay marked as unavailable instead of being presented as live clinical services.
            </p>
            <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-divider pt-5">
              {stats.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-2xl font-semibold text-primary">{item.value}</dt>
                  <dd className="mt-1 text-[12px] leading-5 text-muted">{item.label}</dd>
                </div>
              ))}
            </dl>
            <Link
              to="/#services"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-[6px] bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-dark"
            >
              Explore Our Platform
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Guiding principles</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Why the platform exists</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {principles.map((item) => {
              const Icon = item.icon
              return (
                <article key={item.title} className="rounded-[16px] border border-divider bg-white p-5">
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-light text-primary">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="mt-4 text-page-title font-semibold">{item.title}</h3>
                  <p className="mt-2 text-body leading-6 text-muted">{item.text}</p>
                  <ul className="mt-4 flex flex-col gap-2">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-body leading-6">
                        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">What we stand for</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">How the clinic workspace is organized</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((item) => {
              const Icon = item.icon
              return (
                <article key={item.title} className="rounded-[12px] border border-divider bg-white p-5">
                  <Icon aria-hidden="true" className="size-5 text-primary" />
                  <h3 className="mt-3 text-section-heading font-semibold">{item.title}</h3>
                  <p className="mt-2 text-body leading-6 text-muted">{item.text}</p>
                </article>
              )
            })}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Our approach</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Our Approach to Healthcare</h2>
            <ol className="mt-6 flex flex-col gap-4">
              {approach.map((item, index) => (
                <li key={item.title} className="flex gap-3">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>
                    <span className="block text-section-heading font-semibold">{item.title}</span>
                    <span className="mt-1 block text-body leading-6 text-muted">{item.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <figure className="relative min-w-0">
            <img
              src={carePhoto}
              alt="Two clinicians in a consultation room"
              className="aspect-[4/3] w-full rounded-[16px] object-cover"
            />
            <figcaption className="absolute bottom-4 left-4 rounded-[12px] bg-white/95 px-3 py-2 shadow-sm">
              <span className="block text-label font-semibold">Consultation setting</span>
              <span className="block text-[12px] text-muted">Care conversations stay inside the signed-in record</span>
            </figcaption>
          </figure>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <div className="rounded-[16px] bg-primary px-6 py-10 text-center text-white sm:px-10">
            <h2 className="text-3xl font-semibold tracking-tight">Your Health Matters to Us.</h2>
            <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-6 text-white/85">
              Questions about a visit or the portal can be written on the contact page. That form does not send an email.
            </p>
            <Link
              to="/contact"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-[6px] bg-white px-4 text-[14px] font-medium text-primary hover:bg-primary-light"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default AboutUs
