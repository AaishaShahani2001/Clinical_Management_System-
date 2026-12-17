import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { CalendarCheck, CircleCheck, CircleX, Download, Plus, Stethoscope } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import Card from '../../components/project-specific/Card.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import SimpleTable from '../../components/project-specific/SimpleTable.jsx'
import StatCard from '../../components/project-specific/StatCard.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { CONSULTATION_STATUSES } from '../../constants/clinic.js'
import { statusOffsets } from '../../data/mockData.js'
import { downloadCsv, statusVariant } from '../../utils/helpers.js'


export default function ConsultationStatus() {
  const navigate = useNavigate()
  const { consultations, setConsultationStatus } = useClinic()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [targets, setTargets] = useState({})
  const [selectedId, setSelectedId] = useState('CN-3312')
  const [panelTarget, setPanelTarget] = useState('Completed')

  const counts = useMemo(() => {
    const c = { ...statusOffsets }
    consultations.forEach((x) => { if (x.status in c) c[x.status] += 1 })
    return c
  }, [consultations])

  const rows = consultations.filter((c) => {
    const q = query.trim().toLowerCase()
    return (!q || `${c.id} ${c.patient}`.toLowerCase().includes(q)) && (filter === 'All' || c.status === filter)
  })
  const selected = consultations.find((c) => c.id === selectedId)
  const targetFor = (id) => targets[id] ?? 'Completed'

  function apply(id, status) {
    const c = consultations.find((x) => x.id === id)
    if (c.status === status) return toast.info(`${id} is already "${status}".`)
    setConsultationStatus(id, status)
    toast.success(`${id} updated to ${status}`)
  }

  return (
    <>
      <PageHeader
        title="Consultation Status Management" subtitle="Update and track the status of every consultation"
        actions={<>
          <Button variant="secondary" icon={<Download />} onClick={() => downloadCsv('consultations.csv', consultations.map((c) => ({ ID: c.id, Patient: c.patient, Started: c.started, Status: c.status })))}>Export</Button>
          <Button icon={<Plus />} onClick={() => navigate('/doctor/consultations/new')}>New Consultation</Button>
        </>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarCheck} label="Scheduled" value={counts.Scheduled} sub="Waiting to start" />
        <StatCard icon={Stethoscope} label="In Progress" value={counts['In progress']} sub="Across 4 doctors" />
        <StatCard icon={CircleCheck} label="Completed" value={counts.Completed} sub="Today" />
        <StatCard icon={CircleX} label="Cancelled" value={counts.Cancelled} sub="Today" />
      </div>

      <Card title="Status Flow" className="mt-5">
        <div className="flex flex-wrap items-center gap-2 text-label">
          {['Scheduled', 'In progress', 'Notes pending', 'Completed'].map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              {i > 0 && <span className="text-muted">→</span>}
              <StatusBadge label={s} variant={statusVariant(s)} showDot={false} />
            </span>
          ))}
          <span className="text-muted">· or</span>
          <StatusBadge label="Cancelled" variant="error" showDot={false} />
        </div>
      </Card>

      <div className="mt-5 grid gap-5 xl:grid-cols-[2.2fr_1fr]">
        <Card title="Consultations">
          <div className="mb-4 grid gap-3 md:grid-cols-[1fr_180px]">
            <SearchBar value={query} onChange={setQuery} placeholder="Search consultations..." />
            <Select value={filter} onChange={setFilter} options={[{ value: 'All', label: 'Status: All' }, ...CONSULTATION_STATUSES]} />
          </div>
          <SimpleTable
            rowKey={(r) => r.id} rows={rows} selectedKey={selectedId} onRowClick={(r) => setSelectedId(r.id)}
            columns={[
              { key: 'id', header: 'ID' },
              { key: 'patient', header: 'Patient' },
              { key: 'started', header: 'Started' },
              { key: 'status', header: 'Current Status', render: (r) => <StatusBadge label={r.status} variant={statusVariant(r.status)} showDot={false} /> },
              { key: 'to', header: 'Update To', render: (r) => (
                <div onClick={(e) => e.stopPropagation()} className="w-[150px]">
                  <Select aria-label={`New status for ${r.id}`} value={targetFor(r.id)} onChange={(v) => setTargets((t) => ({ ...t, [r.id]: v }))} options={CONSULTATION_STATUSES} />
                </div>
              ) },
              { key: 'action', header: 'Action', render: (r) => (
                <Button className="!h-9" onClick={(e) => { e.stopPropagation(); apply(r.id, targetFor(r.id)) }}>Update</Button>
              ) },
            ]}
          />
        </Card>

        <Card title={`Status History – ${selected?.id ?? ''}`}>
          {selected && (
            <>
              <ul className="space-y-3 border-l-2 border-divider pl-4">
                {selected.history.map((h, i) => (
                  <li key={i}>
                    <p className="text-body font-medium text-slate-900">{h.status}</p>
                    <p className="text-label text-muted">{h.time} · {h.by}</p>
                  </li>
                ))}
                {!['Completed', 'Cancelled'].includes(selected.status) && (
                  <li><p className="text-body font-medium text-slate-900">{selected.status === 'In progress' ? 'Notes pending' : 'Next step'}</p><p className="text-label text-muted">Next step</p></li>
                )}
              </ul>
              <div className="mt-5 space-y-3">
                <Select label="Update status" value={panelTarget} onChange={setPanelTarget} options={CONSULTATION_STATUSES} />
                <div className="flex gap-2">
                  <Button onClick={() => apply(selected.id, panelTarget)}>Update Status</Button>
                  <Button variant="danger" onClick={() => apply(selected.id, 'Cancelled')}>Cancel</Button>
                </div>
              </div>
              <Button variant="secondary" className="mt-4 w-full" onClick={() => navigate(`/doctor/consultations/${selected.id}`)}>Open consultation</Button>
            </>
          )}
        </Card>
      </div>
    </>
  )
}
