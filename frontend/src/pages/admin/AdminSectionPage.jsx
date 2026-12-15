import { useLocation } from 'react-router-dom'
import { findAdminNavItem } from '../../layouts/admin/navigation.js'

function AdminSectionPage() {
  const { pathname } = useLocation()
  const item = findAdminNavItem(pathname)

  return (
    <section className="rounded-[12px] border border-divider bg-white p-6">
      <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
        Administration
      </p>
      <h1 className="mt-2 text-main-heading font-semibold text-body-text">
        {item?.label ?? 'Admin'}
      </h1>
      <p className="mt-2 max-w-2xl text-body leading-6 text-muted">
        This section is part of the admin workspace. Records and actions will connect here later.
      </p>
    </section>
  )
}

export default AdminSectionPage
