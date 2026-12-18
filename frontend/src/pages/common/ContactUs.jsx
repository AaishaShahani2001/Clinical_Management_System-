import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Clock, Mail, MapPin, Phone, Shield } from 'lucide-react'
import clinicPhoto from '../../assets/images/screen.png'
import Button from '../../components/common/Button.jsx'
import InputField from '../../components/common/InputField.jsx'
import Footer from '../../layouts/Footer/Footer.jsx'
import Header from '../../layouts/Header/Header.jsx'
import Select from '../../components/common/Select.jsx'
import Textarea from '../../components/common/Textarea.jsx'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const subjects = [
  { value: 'appointment', label: 'Appointment' },
  { value: 'records', label: 'Medical records' },
  { value: 'billing', label: 'Billing' },
  { value: 'general', label: 'General question' },
]

const contactCards = [
  {
    title: 'Clinic Address',
    icon: MapPin,
    lines: ['100 Healthcare Boulevard, Suite 400', 'Metro City, MC 90210'],
    note: 'Free patient parking available on-site',
  },
  {
    title: 'Phone Number',
    icon: Phone,
    lines: ['+1 (800) 555-0199 (24/7)', 'Direct line · +1 (555) 019-4520'],
    note: '24/7 Urgent Care Triage Line',
  },
  {
    title: 'Email Address',
    icon: Mail,
    lines: ['care@curaclinic.org', 'appointments@curaclinic.org'],
    note: 'Replies typically within 1 hour',
  },
  {
    title: 'Opening Hours',
    icon: Clock,
    lines: ['Mon – Fri    8:00 AM – 7:00 PM', 'Sat    9:00 AM – 1:00 PM'],
    note: 'Sun: Urgent Care Only',
  },
]

const touchPoints = [
  'Registered Nurse triage lines active all hours',
  'Direct electronic health record referrals',
  'Multilingual clinical intake specialists',
]

const locationNotes = [
  'ADA wheelchair-accessible ramps, elevators, and wide corridors at all clinic wings.',
  'Translation and ASL assistance available upon arrival at reception.',
  'Level 2 electric vehicle charging bays located in the primary parking deck.',
]

const initialValues = {
  fullName: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
}

function validateContact(values) {
  const errors = {}
  const fullName = values.fullName.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()
  const message = values.message.trim()

  if (!fullName) errors.fullName = 'Enter your full name.'
  else if (fullName.length < 2) errors.fullName = 'Enter at least 2 characters.'

  if (!email) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(email)) errors.email = 'Enter a valid email address.'

  if (phone) {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a valid phone number.'
  }

  if (!values.subject) errors.subject = 'Select an inquiry category.'

  if (!message) errors.message = 'Enter a message.'
  else if (message.length < 10) errors.message = 'Use at least 10 characters.'

  return errors
}

function ContactUs() {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current)
  }, [])

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateContact(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    timer.current = window.setTimeout(() => {
      setSubmitting(false)
      setSent(true)
    }, 700)
  }

  return (
    <div className="min-h-svh bg-app-background text-body-text">
      <Header />
      <main className="overflow-x-hidden">
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <p className="text-label text-muted">
            <Link to="/" className="hover:text-primary">Home</Link>
            <span className="mx-1.5">/</span>
            Contact Us
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Contact Us</h1>
          <p className="mt-2 text-base leading-7 text-muted">Have a question? Our team is here to help.</p>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 xl:grid-cols-4">
          {contactCards.map((card) => {
            const Icon = card.icon
            return (
              <article key={card.title} className="flex flex-col rounded-[12px] border border-divider bg-white p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-light text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-4 text-section-heading font-semibold">{card.title}</h2>
                <div className="mt-2 space-y-1 text-body leading-6">
                  {card.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
                <p className="mt-auto flex items-start gap-2 pt-4 text-label leading-5 text-primary">
                  <Icon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  {card.note}
                </p>
              </article>
            )
          })}
        </section>

        <section className="mx-auto grid max-w-6xl items-start gap-8 px-4 pb-10 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Get In Touch</h2>
            <p className="mt-3 text-body leading-6 text-muted">
              Whether you need to book an in-person appointment, inquire about clinical services, or discuss insurance coverage, our patient care coordinators are ready to help.
            </p>
            <ul className="mt-5 flex flex-col gap-3">
              {touchPoints.map((item) => (
                <li key={item} className="flex items-start gap-2 text-body leading-6">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
            <figure className="relative mt-6 overflow-hidden rounded-[16px]">
              <img
                src={clinicPhoto}
                alt="Clinic interior with the care team"
                className="aspect-[16/10] w-full object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#0F172A]/80 to-transparent px-4 pt-10 pb-3 text-white">
                <span>
                  <span className="block text-[14px] font-semibold">Main Lobby &amp; Patient Check-in</span>
                </span>
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium">Open · 7th Floor</span>
              </figcaption>
            </figure>
          </div>

          <div className="rounded-[16px] border border-divider bg-white p-5 sm:p-6">
            {sent ? (
              <div>
                <h2 className="text-page-title font-semibold">Message checked</h2>
                <p className="mt-2 text-body leading-6 text-muted">
                  This is a simulated confirmation for {values.email.trim()}. The message was not sent and was not saved.
                </p>
                <Button className="mt-5" variant="secondary" onClick={() => { setSent(false); setValues(initialValues) }}>
                  Write another message
                </Button>
              </div>
            ) : (
              <>
                <h2 className="text-page-title font-semibold">Send Us a Message</h2>
                <p className="mt-2 text-body leading-6 text-muted">
                  Fill out the form below and we will get back to you promptly.
                </p>
                <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                  <InputField
                    id="contact-name"
                    name="fullName"
                    label="Full Name"
                    autoComplete="name"
                    placeholder="e.g. Eleanor Vance"
                    required
                    value={values.fullName}
                    error={errors.fullName}
                    onChange={(value) => updateField('fullName', value)}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      id="contact-email"
                      name="email"
                      label="Email Address"
                      type="email"
                      autoComplete="email"
                      placeholder="e.g. name@example.com"
                      required
                      value={values.email}
                      error={errors.email}
                      onChange={(value) => updateField('email', value)}
                    />
                    <InputField
                      id="contact-phone"
                      name="phone"
                      label="Phone Number"
                      type="tel"
                      autoComplete="tel"
                      placeholder="e.g. +1 (555) 012-3456"
                      value={values.phone}
                      error={errors.phone}
                      onChange={(value) => updateField('phone', value)}
                    />
                  </div>
                  <Select
                    id="contact-subject"
                    name="subject"
                    label="Subject"
                    placeholder="Select an inquiry category"
                    options={subjects}
                    required
                    value={values.subject}
                    error={errors.subject}
                    onChange={(value) => updateField('subject', value)}
                  />
                  <Textarea
                    id="contact-message"
                    name="message"
                    label="Message"
                    rows={5}
                    required
                    placeholder="Please describe how we can assist you..."
                    value={values.message}
                    error={errors.message}
                    onChange={(value) => updateField('message', value)}
                  />
                  <p className="flex items-start gap-2 rounded-[10px] bg-app-background px-3 py-3 text-label leading-5 text-muted">
                    <Shield aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                    Please do not include confidential medical information in this form. For medical emergencies, please call 911 or visit an urgent care facility.
                  </p>
                  <Button type="submit" loading={submitting} loadingText="Checking message..." className="w-full">
                    Send Message
                  </Button>
                </form>
              </>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">Location &amp; directions</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Find Our Clinic</h2>
          <p className="mt-2 max-w-3xl text-body leading-6 text-muted">
            Conveniently located in the Metro Healthcare District with direct transit and dedicated parking.
          </p>
          <div className="relative mt-6 min-h-80 overflow-hidden rounded-[16px] border border-divider bg-[#E8F1FB]">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute top-8 left-6 text-[11px] font-semibold tracking-[0.14em] text-primary/70">METRO CENTRAL HUB</div>
              <div className="absolute top-8 right-6 text-[11px] font-semibold tracking-[0.14em] text-primary/70">METRO UNIVERSITY STATION</div>
              <div className="absolute top-1/2 left-0 h-3 w-full -translate-y-1/2 bg-white/80" />
              <div className="absolute top-0 left-1/3 h-full w-3 bg-white/70" />
              <div className="absolute top-1/4 right-1/4 h-1/2 w-24 rounded-full border border-primary/20" />
            </div>
            <p className="absolute top-1/2 left-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-[12px] font-semibold text-white shadow-sm">
              <MapPin aria-hidden="true" className="size-3.5" />
              CuraClinic Medical Center
            </p>
            <article className="absolute right-4 bottom-4 left-4 flex flex-col gap-3 rounded-[12px] border border-divider bg-white p-4 sm:right-auto sm:max-w-sm">
              <div>
                <h3 className="text-section-heading font-semibold">100 Healthcare Boulevard, Suite 400</h3>
                <p className="mt-1 text-body leading-6 text-muted">Metro City, MC 90210, United States</p>
                <p className="mt-1 text-label text-muted">Metro Line 4 · Downtown Station · Exit B</p>
              </div>
              <Button variant="secondary" type="button">Get Directions</Button>
            </article>
          </div>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {locationNotes.map((note) => (
              <li key={note} className="rounded-[12px] border border-divider bg-white px-4 py-3 text-label leading-5 text-muted">
                {note}
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default ContactUs
