import useAuth from '../../hooks/useAuth.js'

function AdminDashboardPage() {
  const { user } = useAuth()

  return (
    <section className="rounded-[12px] border border-divider bg-white p-6">
      <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
        Admin Portal
      </p>
      <h1 className="mt-2 text-main-heading font-semibold text-body-text">
        {user?.name ? `Welcome, ${user.name}` : 'Welcome'}
      </h1>
      <p className="mt-2 max-w-2xl text-body leading-6 text-muted">
        Welcome to the Admin Portal. Manage and monitor your clinic operations.
      </p>
    </section>
  )
}

export default AdminDashboardPage
