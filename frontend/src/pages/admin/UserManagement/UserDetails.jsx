import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  LogIn,
  Mail,
  Pencil,
  Power,
  Shield,
  UserRound,
} from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import { ConfirmationDialog } from '../../../components/common/Overlays.jsx'
import {
  USER_STATUSES,
  formatUserDate,
  splitUserName,
  userInitials,
} from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'

const statusCopy = {
  [USER_STATUSES.ACTIVE]: 'Active · Operational',
  [USER_STATUSES.INACTIVE]: 'Inactive',
  [USER_STATUSES.PENDING]: 'Pending activation',
}

function InfoField({ label, value }) {
  return (
    <div className="rounded-[10px] border border-divider bg-app-background px-3 py-3">
      <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</p>
      <p className="mt-1 text-body font-medium break-words text-body-text">{value || '—'}</p>
    </div>
  )
}

function SectionCard({ icon: Icon, title, aside, children }) {
  return (
    <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-[8px] bg-primary-light text-primary">
            <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </span>
          <h2 className="text-section-heading font-semibold text-body-text">{title}</h2>
        </div>
        {aside && <p className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">{aside}</p>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function UserDetails() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { loading, getUser, setUserStatus, deleteUser } = useUserManagement()
  const user = getUser(userId)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (loading && !user) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-body text-muted">Loading user...</p>
      </section>
    )
  }

  if (!user) {
    return (
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <h1 className="text-main-heading font-semibold text-body-text">User not found</h1>
        <p className="mt-2 text-body text-muted">This account is no longer in the directory.</p>
        <Link to="/admin/users" className="mt-4 inline-flex text-body font-semibold text-primary">
          Back to Users
        </Link>
      </section>
    )
  }

  const name = splitUserName(user.name)
  const isActive = user.status === USER_STATUSES.ACTIVE
  const activity = [
    {
      title: 'Latest sign-in',
      detail: user.lastLogin && user.lastLogin !== '—' ? user.lastLogin : 'No sign-in recorded',
      icon: LogIn,
    },
    {
      title: 'Role on file',
      detail: [user.role, user.department].filter(Boolean).join(' · '),
      icon: Shield,
    },
    {
      title: 'Account created',
      detail: formatUserDate(user.createdAt),
      icon: UserRound,
    },
  ]

  async function toggleStatus() {
    await setUserStatus(user.id, isActive ? USER_STATUSES.INACTIVE : USER_STATUSES.ACTIVE)
  }

  async function confirmRemoval() {
    await deleteUser(user.id)
    navigate('/admin/users', { replace: true })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">User Details</h1>
            <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-semibold tracking-[0.06em] text-primary">
              STAFF #{user.id}
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-body leading-6 text-muted">
            Comprehensive staff profile, role permissions and compliance audit history.
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" icon={<ArrowLeft />} onClick={() => navigate('/admin/users')}>
              Back to Users
            </Button>
            <Button icon={<Pencil />} onClick={() => navigate(`/admin/users/${user.id}/edit`)}>
              Edit User
            </Button>
          </div>
          <Button
            variant={isActive ? 'danger' : 'success'}
            icon={<Power />}
            className="sm:min-w-44"
            onClick={toggleStatus}
          >
            {isActive ? 'Deactivate User' : 'Activate User'}
          </Button>
        </div>
      </div>

      <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {user.photo ? (
              <img src={user.photo} alt="" className="size-16 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-primary-light text-[18px] font-semibold text-primary">
                {userInitials(user.name)}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-page-title font-semibold text-body-text">{user.name}</h2>
                <span className="rounded-full border border-[#BFDBFE] bg-white px-2.5 py-0.5 text-[12px] font-medium text-primary">
                  {user.role}
                </span>
                <StatusBadge status={user.status} label={isActive ? 'Active account' : undefined} />
              </div>
              <p className="mt-1 text-label text-muted">
                {user.department || 'No department'}
                <span className="px-1.5">·</span>
                User ID: {user.id}
              </p>
              <p className="mt-0.5 text-label text-muted">{user.licenseId || 'No license ID'}</p>
            </div>
          </div>
          <div className="rounded-[12px] border border-divider bg-app-background px-4 py-3 lg:text-right">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Last login</p>
            <p className="mt-1 text-body font-medium text-body-text">{user.lastLogin || '—'}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]">
        <div className="flex flex-col gap-4">
          <SectionCard icon={UserRound} title="Personal Information" aside="Confidential staff data">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoField label="First name" value={name.firstName} />
              <InfoField label="Last name" value={name.lastName} />
              <InfoField label="Email address" value={user.email} />
              <InfoField label="Direct phone" value={user.phone} />
              <InfoField label="Email verification" value={user.emailVerified ? 'Verified' : 'Not verified'} />
              <InfoField label="Linked patient" value={user.linkedPatientCode || 'Not linked'} />
            </dl>
          </SectionCard>

          <SectionCard icon={Building2} title="Employment Information" aside={user.department || 'Placement'}>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoField label="Employee ID" value={user.licenseId} />
              <InfoField label="Department" value={user.department} />
              <InfoField label="Designation" value={user.designation} />
              <InfoField label="Assigned work station" value={user.department} />
            </dl>
          </SectionCard>

          <SectionCard icon={Shield} title="Account & Security Information" aside="Directory record">
            <div className="rounded-[10px] border border-divider bg-app-background px-3 py-3">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Assigned role</p>
              <div className="mt-2">
                <StatusBadge status="info" label={user.role} showDot={false} />
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoField label="Account status" value={statusCopy[user.status] || user.status} />
              <InfoField label="Account created" value={formatUserDate(user.createdAt)} />
              <InfoField label="Last login session" value={user.lastLogin} />
              <InfoField label="Last profile updated" value={formatUserDate(user.createdAt)} />
            </dl>
            <div className="mt-4 border-t border-divider pt-4">
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                Delete user
              </Button>
            </div>
          </SectionCard>
        </div>

        <div className="flex flex-col gap-4">
          <SectionCard icon={Mail} title="Recent Activity Trail" aside="Directory events">
            <ul className="flex flex-col gap-4">
              {activity.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.title} className="flex gap-3">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                      <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-body font-medium text-body-text">{item.title}</p>
                      <p className="mt-0.5 text-label leading-5 text-muted">{item.detail}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </SectionCard>

          <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Account snapshot</p>
            <p className="mt-3 text-[28px] leading-none font-semibold text-body-text">
              {isActive ? 'Active' : user.status === USER_STATUSES.PENDING ? 'Pending' : 'Inactive'}
            </p>
            <p className="mt-2 text-label leading-5 text-muted">
              Clinical volume is not connected. This card reflects the account status stored in the directory.
            </p>
          </section>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={confirmRemoval}
        title="Delete user"
        message={`Delete ${user.name}? This removes the account from the directory.`}
        confirmText="Delete user"
        cancelText="Cancel"
      />
    </div>
  )
}

export default UserDetails
