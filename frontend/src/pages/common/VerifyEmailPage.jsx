import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import Feedback from '../../components/common/Feedback.jsx'
import { verifyEmailWithApi } from '../../features/authentication/portalAuth.js'

const verificationRequests = new Map()

function verifyEmailOnce(token) {
  const existing = verificationRequests.get(token)
  if (existing) return existing
  const request = verifyEmailWithApi(token)
  verificationRequests.set(token, request)
  return request
}

export default function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [status, setStatus] = useState(token ? 'loading' : 'error')
  const [message, setMessage] = useState(token ? 'Verifying your email address...' : 'This verification link is missing a token.')

  useEffect(() => {
    if (!token) return undefined
    let active = true

    verifyEmailOnce(token).then((result) => {
      if (!active) return
      setStatus(result.ok ? 'success' : 'error')
      setMessage(result.message)
    })

    return () => {
      active = false
    }
  }, [token])

  return (
    <main className="flex min-h-svh items-center justify-center bg-app-background px-6">
      <section className="w-full max-w-lg rounded-[12px] border border-divider bg-white p-6">
        <Link to="/" className="inline-flex items-center gap-2 text-label text-muted hover:text-body-text">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Home
        </Link>
        <span className="mt-4 inline-flex size-10 items-center justify-center rounded-[10px] bg-primary-light text-primary">
          <ShieldCheck aria-hidden="true" className="size-5" />
        </span>
        <h1 className="mt-3 text-main-heading font-semibold text-body-text">Verify email</h1>
        <div className="mt-4">
          <Feedback type={status === 'success' ? 'success' : status === 'loading' ? 'warning' : 'error'} message={message} />
        </div>
        {status === 'success' && (
          <p className="mt-3 text-body leading-6 text-muted">
            An administrator still needs to assign the Patient role and activate the account before you can sign in.
          </p>
        )}
        <Link to="/login" className="mt-4 inline-flex text-body font-semibold text-primary">
          Go to Sign In
        </Link>
      </section>
    </main>
  )
}
