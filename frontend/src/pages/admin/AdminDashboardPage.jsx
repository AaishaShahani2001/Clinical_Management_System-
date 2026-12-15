import MainLayout from '../../layouts/admin/MainLayout.jsx'
import { getAdminSession } from '../../features/authentication/adminSession.js'

function AdminDashboardPage() {
  const session = getAdminSession()

  return (
    <MainLayout>
      <section className="rounded-[12px] border border-divider bg-white p-6">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
          Clinical management platform
        </p>
        <h1 className="mt-2 text-main-heading font-semibold text-body-text">Dashboard Overview</h1>
        <p className="mt-2 max-w-2xl text-body leading-6 text-muted">
          Welcome back{session?.name ? `, ${session.name}` : ''}. The admin workspace is ready.
        </p>
      </section>
    </MainLayout>
  )
}

export default AdminDashboardPage
