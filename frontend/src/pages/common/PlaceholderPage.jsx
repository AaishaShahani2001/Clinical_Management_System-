import { Construction } from 'lucide-react'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import Card from '../../components/project-specific/Card.jsx'

export default function PlaceholderPage({ title, subtitle = 'This module is part of a later task.' }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <Card>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Construction className="text-muted" size={36} />
          <p className="text-section-heading font-medium text-slate-900">{title} is coming soon</p>
          <p className="max-w-sm text-body text-muted">The navigation is already wired up, so this page can be built without touching the layout.</p>
        </div>
      </Card>
    </>
  )
}
