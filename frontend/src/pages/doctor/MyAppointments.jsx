import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Download } from 'lucide-react'
import ActionButton from '../../components/common/ActionButton.jsx'
import Button from '../../components/common/Button.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import Select from '../../components/common/Select.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { ConfirmationDialog, Modal } from '../../components/common/Overlays.jsx'
import Card from '../../components/project-specific/Card.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import SimpleTable from '../../components/project-specific/SimpleTable.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'
import { APPOINTMENT_STATUSES } from '../../constants/clinic.js'
import { downloadCsv, statusVariant } from '../../utils/helpers.js'

const PAGE_SIZE = 7

export default function MyAppointments() {
  const navigate = useNavigate()
  const { appointments, updateAppointment, deleteAppointment } = useClinic()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [date, setDate] = useState('All')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [editStatus, setEditStatus] = useState('')
  const [deleting, setDeleting] = useState(null)

  const dates = useMemo(() => [...new Set(appointments.map((a) => a.date))], [appointments])
  const filtered = useMemo(() => appointments.filter((a) => {
    const q = query.trim().toLowerCase()
    return (!q || `${a.id} ${a.patient} ${a.reason}`.toLowerCase().includes(q))
      && (status === 'All' || a.status === status)
      && (date === 'All' || a.date === date)
  }), [appointments, query, status, date])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const resetPage = (fn) => (v) => { fn(v); setPage(1) }

  function exportCsv() {
    downloadCsv('appointments.csv', filtered.map((a) => ({ ID: a.id, Patient: a.patient, Date: a.date, Time: a.time, Type: a.type, Reason: a.reason, Status: a.status })))
    toast.success('Appointments exported')
  }

  return (
    <>
      <PageHeader title="My Appointments" subtitle="Appointments assigned to you" actions={<Button variant="secondary" icon={<Download />} onClick={exportCsv}>Export</Button>} />
      <Card>
        <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_220px]">
          <SearchBar value={query} onChange={resetPage(setQuery)} placeholder="Search patients, records..." />
          <Select value={status} onChange={resetPage(setStatus)} options={[{ value: 'All', label: 'Status: All' }, ...APPOINTMENT_STATUSES.map((s) => ({ value: s, label: s }))]} />
          <Select value={date} onChange={resetPage(setDate)} options={[{ value: 'All', label: 'Date: All' }, ...dates.map((d) => ({ value: d, label: `Date: ${d}` }))]} />
        </div>
        <SimpleTable
          rowKey={(r) => r.id}
          rows={rows}
          empty="No appointments match your filters."
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'patient', header: 'Patient' },
            { key: 'when', header: 'Date & Time', render: (r) => `${r.date.slice(0, 6)} · ${r.time}` },
            { key: 'type', header: 'Type' },
            { key: 'reason', header: 'Reason' },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} variant={statusVariant(r.status)} /> },
            {
              key: 'action', header: 'Action',
              render: (r) => (
                <div className="flex items-center gap-1.5">
                  <Button variant={r.status === 'Checked in' ? 'primary' : 'secondary'} className="!h-9" onClick={() => navigate(`/doctor/appointments/${r.id}`)}>View</Button>
                  <ActionButton action="edit" label={`Edit ${r.id}`} onClick={() => { setEditing(r); setEditStatus(r.status) }} />
                  <ActionButton action="delete" label={`Delete ${r.id}`} onClick={() => setDeleting(r)} />
                </div>
              ),
            },
          ]}
        />
        <Pagination className="mt-4" currentPage={current} totalPages={totalPages} totalItems={filtered.length} itemsPerPage={PAGE_SIZE} onPageChange={setPage} />
      </Card>

      <Modal
        isOpen={Boolean(editing)} onClose={() => setEditing(null)} title={`Update ${editing?.id ?? ''}`} size="sm"
        footer={<>
          <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
          <Button onClick={() => { updateAppointment(editing.id, { status: editStatus }); toast.success('Appointment updated'); setEditing(null) }}>Save</Button>
        </>}
      >
        <p className="mb-3 text-body text-muted">{editing?.patient} · {editing?.reason}</p>
        <Select label="Status" value={editStatus} onChange={setEditStatus} options={APPOINTMENT_STATUSES} />
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete appointment?"
        message={`This will remove ${deleting?.id} (${deleting?.patient}) from your list.`} confirmText="Delete"
        onConfirm={() => { deleteAppointment(deleting.id); toast.success('Appointment deleted'); setDeleting(null) }}
      />
    </>
  )
}
