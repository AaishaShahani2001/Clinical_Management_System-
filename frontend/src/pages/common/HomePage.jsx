import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  ClipboardPlus,
  FolderOpen,
  HeartPulse,
  LayoutDashboard,
  Receipt,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react'
import heroPhoto from '../../assets/images/about_image.png'
import teamPhoto from '../../assets/images/screen.png'
import Footer from '../../layouts/Footer/Footer.jsx'
import Header from '../../layouts/Header/Header.jsx'

const services = [
  {
    title: 'General consultations',
    text: 'Visits for routine checkups, new concerns, and follow-up care.',
    icon: Stethoscope,
    action: 'Explore care',
  },
  {
    title: 'Appointment services',
    text: 'Request, review, and manage visits with the clinic schedule.',
    icon: CalendarCheck,
    action: 'Book a visit',
  },
  {
    title: 'Patient care',
    text: 'A signed-in view of the details your care team already holds.',
    icon: HeartPulse,
    action: 'Open the portal',
  },
  {
    title: 'Medical records',
    text: 'Records stay with the clinic account instead of a public page.',
    icon: FolderOpen,
    action: 'View records',
  },
  {
    title: 'Prescription services',
    text: 'Review prescribed items that are already on the patient record.',
    icon: ClipboardPlus,
    action: 'View prescriptions',
  },
  {
    title: 'Billing and payments',
    text: 'Invoices and payments are handled after you sign in.',
    icon: Receipt,
    action: 'Review billing',
  },
]

const reasons = [
  {
    title: 'Qualified healthcare professionals',
    text: 'Doctors, nurses, and front-desk staff share one clinic workspace.',
    icon: Users,
  },
  {
    title: 'Patient-centered care',
    text: 'Visits, records, and follow-up stay tied to the person receiving care.',
    icon: HeartPulse,
  },
  {
    title: 'Portal access',
    text: 'Clinical pages open only after a role-based sign-in.',
    icon: ShieldCheck,
  },
  {
    title: 'Day-to-day clinic work',
    text: 'Scheduling, records, and billing sit in the same management system.',
    icon: LayoutDashboard,
  },
]

const highlights = [
  { value: '15,000+', label: 'Patients served' },
  { value: '98.4%', label: 'Satisfaction rate' },
  { value: '24/7', label: 'Care support' },
]

function HomePage() {
  return (
    <div id="top" className="min-h-svh bg-app-background text-body-text">
      <Header />

      <main className="overflow-x-hidden">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <p className="w-fit rounded-full bg-primary-light px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-primary">
              Your health, our priority
            </p>
            <h1 className="mt-4 text-4xl leading-tight font-semibold tracking-tight text-body-text sm:text-5xl">
              Quality Healthcare, Compassionate Care.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted">
              Welcome to CuraClinic. The clinic portal brings consultations, scheduling, records, and billing into one signed-in workspace.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link to="/login" className={primaryLink}>
                Schedule Visit
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a href="#about" className={secondaryLink}>
                Learn More
              </a>
            </div>
            <dl className="mt-8 grid grid-cols-3 gap-3 border-t border-divider pt-6">
              {highlights.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-xl font-semibold text-body-text sm:text-2xl">{item.value}</dt>
                  <dd className="mt-1 text-[12px] leading-5 text-muted sm:text-label">{item.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative min-w-0">
            <img
              src={heroPhoto}
              alt="Two clinicians standing in a consultation room"
              className="aspect-[5/4] w-full rounded-[16px] object-cover"
            />
            <ul className="mt-3 grid gap-2 sm:absolute sm:inset-x-3 sm:bottom-3 sm:mt-0">
              {['Specialist care', 'Diagnostic services', 'Support programs'].map((label) => (
                <li key={label} className="rounded-[12px] border border-divider bg-white/95 px-3 py-2 text-label font-medium text-body-text shadow-sm">
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="services" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Clinical services</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Comprehensive Healthcare Services</h2>
          <p className="mt-2 max-w-2xl text-body leading-6 text-muted">
            The same areas shown in the clinic portals: visits, records, prescriptions, and billing.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon
              return (
              <article key={service.title} className="flex flex-col rounded-[12px] border border-divider bg-white p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 text-section-heading font-semibold">{service.title}</h3>
                <p className="mt-2 flex-1 text-body leading-6 text-muted">{service.text}</p>
                <Link to="/login" className="mt-4 inline-flex items-center gap-1 text-label font-semibold text-primary hover:text-primary-dark">
                  {service.action}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </article>
              )
            })}
          </div>
        </section>

        <section id="about" className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div className="relative min-w-0">
            <img
              src={teamPhoto}
              alt="Clinicians walking through a clinic hallway"
              className="aspect-[4/3] w-full rounded-[16px] object-cover"
            />
            <p className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-body-text shadow-sm">
              Clinical team
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">About our clinic</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Committed to Your Wellbeing.</h2>
            <p className="mt-3 text-body leading-6 text-muted">
              CuraClinic is the public front door for the clinical management system. Care details open after you sign in with the role assigned to your account.
            </p>
            <ul className="mt-5 flex flex-col gap-3">
              {['Clinicians for general and specialty visits', 'Scheduling and diagnostic follow-up in one portal', 'A patient-first path from the visit to the record'].map((item) => (
                <li key={item} className="flex items-start gap-2 text-body leading-6">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
            <a href="#why" className={`${primaryLink} mt-6`}>
              Learn More
            </a>
          </div>
        </section>

        <section id="why" className="bg-white py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Why choose us</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Excellence You Can Rely On</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {reasons.map((reason) => {
                const Icon = reason.icon
                return (
                <article key={reason.title} className="rounded-[12px] border border-divider bg-app-background p-5">
                  <Icon aria-hidden="true" className="size-5 text-primary" />
                  <h3 className="mt-3 text-section-heading font-semibold">{reason.title}</h3>
                  <p className="mt-2 text-body leading-6 text-muted">{reason.text}</p>
                </article>
                )
              })}
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="rounded-[16px] bg-gradient-to-r from-primary to-[#1E40AF] px-6 py-10 text-white sm:px-10">
            <h2 className="text-3xl font-semibold tracking-tight">We&apos;re Here to Help You.</h2>
            <p className="mt-3 max-w-xl text-[15px] leading-6 text-white/85">
              Questions about a visit, a record, or a bill are handled in the portal. This page does not publish a public phone number or street address.
            </p>
            <Link to="/contact" className="mt-6 inline-flex h-10 items-center justify-center rounded-[6px] bg-white px-4 text-[14px] font-medium text-primary hover:bg-primary-light">
              Contact Us
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

const primaryLink = 'inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-dark'
const secondaryLink = 'inline-flex h-10 items-center justify-center rounded-[6px] border border-divider bg-white px-4 text-[14px] font-medium text-body-text hover:bg-table-header'

export default HomePage
