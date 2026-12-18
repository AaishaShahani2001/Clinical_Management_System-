/* Doctor Specialization Management — Oshani */

import { useEffect, useState } from 'react'
import ActionButton from '../../../components/common/ActionButton.jsx'
import Button from '../../../components/common/Button.jsx'
import Feedback from '../../../components/common/Feedback.jsx'
import InputField from '../../../components/common/InputField.jsx'
import { ConfirmationDialog, Modal } from '../../../components/common/Overlays.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import RadioButton from '../../../components/common/RadioButton.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import Table from '../../../components/common/Table.jsx'
import Textarea from '../../../components/common/Textarea.jsx'
import Toggle from '../../../components/common/Toggle.jsx'
import ClinicPage from '../../../components/project-specific/ClinicPage.jsx'
import DoctorModuleTabs from '../../../components/project-specific/DoctorModuleTabs.jsx'
import Icon from '../../../components/project-specific/Icon.jsx'
import KpiCard from '../../../components/project-specific/KpiCard.jsx'
import { loadData, nextId, saveData } from '../../../features/other-modules/clinicData.js'
import useEscapeKey from '../../../hooks/useEscapeKey.js'
import { showToast } from '../../../utils/showToast.jsx'

const PAGE_SIZE = 6
const CHIP_COLORS = [
  ['#eff6ff', '#2563eb'],
  ['#ecfdf5', '#059669'],
  ['#fef3c7', '#b45309'],
  ['#fce7f3', '#be185d'],
  ['#ede9fe', '#7c3aed'],
  ['#e0f2fe', '#0369a1'],
  ['#fee2e2', '#b91c1c'],
  ['#f1f5f9', '#475569'],
]
const chipColor = (id) => CHIP_COLORS[(parseInt(id.split('-')[1], 10) || 0) % CHIP_COLORS.length]
const plural = (n, one, many) => (n === 1 ? one : many)

export default function Specializations() {
  const [specs, setSpecs] = useState(() => loadData('specializations'))
  const [doctors, setDoctors] = useState(() => loadData('doctors'))
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null) // { type: 'form' | 'delete' | 'toggle', spec }

  const closeModal = () => setModal(null)
  useEscapeKey(Boolean(modal), closeModal)

  useEffect(() => {
    // Keep in sync if doctors or specializations change in another tab
    const onStorage = () => {
      setSpecs(loadData('specializations'))
      setDoctors(loadData('doctors'))
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const doctorCount = (name) => doctors.filter((d) => d.specialization === name).length

  const persist = (nextSpecs, nextDoctors = doctors) => {
    saveData('specializations', nextSpecs)
    saveData('doctors', nextDoctors)
    setSpecs(nextSpecs)
    setDoctors(nextDoctors)
  }
  const setSpecStatus = (spec, value) => {
    persist(specs.map((s) => (s.id === spec.id ? { ...s, status: value } : s)))
    showToast(`${spec.name} is now ${value.toLowerCase()}`)
  }

  /* ---------- KPIs ---------- */
  const active = specs.filter((s) => s.status === 'Active').length
  const assigned = doctors.filter((d) => specs.some((s) => s.name === d.specialization)).length
  const top = specs.map((s) => ({ name: s.name, n: doctorCount(s.name) })).sort((a, b) => b.n - a.n)[0]

  /* ---------- Table ---------- */
  const ql = q.trim().toLowerCase()
  const [key, dir] = sort.split('-')
  const sign = dir === 'asc' ? 1 : -1
  const list = specs
    .filter(
      (s) =>
        (!status || s.status === status) &&
        (!ql ||
          s.name.toLowerCase().includes(ql) ||
          s.code.toLowerCase().includes(ql) ||
          (s.description || '').toLowerCase().includes(ql)),
    )
    .sort((a, b) =>
      key === 'name'
        ? a.name.localeCompare(b.name) * sign
        : (doctorCount(a.name) - doctorCount(b.name)) * sign || a.name.localeCompare(b.name),
    )

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const start = (current - 1) * PAGE_SIZE
  const rows = list.slice(start, start + PAGE_SIZE)
  const searching = Boolean(q.trim() || status)

  /* Status switch: deactivating one that doctors use asks first. */
  const toggleStatus = (spec) => {
    const turningOff = spec.status === 'Active'
    if (turningOff && doctorCount(spec.name)) setModal({ type: 'toggle', spec })
    else setSpecStatus(spec, turningOff ? 'Inactive' : 'Active')
  }

  /* Add / edit save */
  const saveSpec = (spec, data) => {
    if (spec) {
      const nextDoctors =
        data.name !== spec.name
          ? doctors.map((d) => (d.specialization === spec.name ? { ...d, specialization: data.name } : d))
          : doctors
      persist(
        specs.map((s) => (s.id === spec.id ? { ...s, ...data } : s)),
        nextDoctors,
      )
      showToast(`${data.name} was updated`)
    } else {
      persist([...specs, { id: nextId(specs, 'SPC-', 3), ...data }])
      showToast(`${data.name} was added`)
    }
    closeModal()
  }

  const deleteSpec = (spec) => {
    persist(specs.filter((x) => x.id !== spec.id))
    closeModal()
    showToast(`${spec.name} was deleted`)
  }

  const columns = [
    {
      key: 'name',
      label: 'SPECIALIZATION',
      render: (s) => {
        const [bg, fg] = chipColor(s.id)
        return (
          <div className="flex items-center gap-3 min-w-50">
            <div
              className="grid place-items-center size-[38px] rounded-[6px] shrink-0 text-[12px] font-bold"
              style={{ background: bg, color: fg }}
            >
              {s.code.slice(0, 3)}
            </div>
            <div>
              <div className="font-semibold">{s.name}</div>
              <div className="mt-0.5 text-[12px] text-muted">{s.id}</div>
            </div>
          </div>
        )
      },
    },
    {
      key: 'code',
      label: 'CODE',
      render: (s) => (
        <span className="inline-block px-2 py-[3px] rounded-[6px] bg-table-header text-muted font-mono text-[12px] font-semibold">
          {s.code}
        </span>
      ),
    },
    {
      key: 'description',
      label: 'DESCRIPTION',
      render: (s) => (
        <div className="truncate max-w-90 text-muted" title={s.description}>
          {s.description || 'No description'}
        </div>
      ),
    },
    {
      key: 'doctors',
      label: 'DOCTORS',
      render: (s) => (
        <span
          className={`inline-flex items-center gap-1.5 ${doctorCount(s.name) ? 'font-semibold' : 'font-medium text-muted'}`}
        >
          <Icon name="stethoscope" size={16} className="size-4 text-muted" />
          {doctorCount(s.name)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'STATUS',
      render: (s) => (
        <div className="flex items-center gap-2.5">
          <Toggle checked={s.status === 'Active'} aria-label={`${s.name} is active`} onChange={() => toggleStatus(s)} />
          <StatusBadge status={s.status} />
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'ACTIONS',
      align: 'right',
      render: (s) => (
        <div className="flex justify-end gap-1.5">
          <ActionButton action="edit" label={`Edit ${s.name}`} onClick={() => setModal({ type: 'form', spec: s })} />
          <ActionButton
            action="delete"
            label={`Delete ${s.name}`}
            onClick={() => setModal({ type: 'delete', spec: s })}
          />
        </div>
      ),
    },
  ]

  return (
    <ClinicPage
      crumbs={[{ label: 'Doctor Management', to: '/admin/staff' }, { label: 'Specializations' }]}
      title="Doctor Specialization Management"
      subtitle="Add, edit and organise the medical specializations doctors can be assigned to."
      actions={
        <Button icon={<Icon name="plus" />} onClick={() => setModal({ type: 'form', spec: null })}>
          Add Specialization
        </Button>
      }
    >
      <DoctorModuleTabs />

      <section className="grid grid-cols-4 gap-4 mb-5 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1 max-[1200px]:grid-cols-2">
        <KpiCard cls="blue" icon="layers" label="Total Specializations" value={specs.length} note="In the clinic" />
        <KpiCard
          cls="green"
          icon="checkCircle"
          label="Active"
          value={active}
          note={`${specs.length - active} inactive`}
        />
        <KpiCard
          cls="amber"
          icon="stethoscope"
          label="Doctors Assigned"
          value={assigned}
          note={`Out of ${doctors.length} doctors`}
        />
        <KpiCard
          cls="slate"
          icon="trophy"
          label="Most Doctors"
          isText
          value={top && top.n ? top.name : '—'}
          note={top && top.n ? `${top.n} ${plural(top.n, 'doctor', 'doctors')}` : 'No doctors yet'}
        />
      </section>

      <section className="p-5 border border-divider bg-white rounded-[10px] max-[640px]:p-3.5">
        <div className="flex flex-wrap gap-3 mb-4">
          <SearchBar
            className="flex-[1_1_240px]! w-auto! max-[640px]:ml-0! max-[640px]:flex-[1_1_100%]!"
            label="Search specializations"
            placeholder="Search specializations..."
            value={q}
            onChange={(value) => {
              setQ(value)
              setPage(1)
            }}
          />
          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            value={status}
            onChange={(value) => {
              setStatus(value)
              setPage(1)
            }}
            options={['Active', 'Inactive']}
            className="max-[640px]:ml-0 max-[640px]:flex-[1_1_100%]"
          />
          <Select
            aria-label="Sort specializations"
            className="ml-auto max-[640px]:ml-0 max-[640px]:flex-[1_1_100%]"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'name-asc', label: 'Name (A–Z)' },
              { value: 'name-desc', label: 'Name (Z–A)' },
              { value: 'doctors-desc', label: 'Most doctors' },
              { value: 'doctors-asc', label: 'Fewest doctors' },
            ]}
          />
        </div>
        <Table
          className="[&_td]:px-[11px] [&_td]:tabular-nums [&_th]:px-[11px]"
          columns={columns}
          data={rows}
          emptyVariant={searching ? 'no-results' : 'no-data'}
          emptyTitle={searching ? 'No specializations match your search' : 'No specializations yet'}
          emptyDescription={
            searching
              ? 'Try a different search or status filter.'
              : 'Click "Add Specialization" to create the first one.'
          }
        />
        {list.length > 0 && (
          <Pagination
            className="mt-4"
            currentPage={current}
            totalPages={pages}
            totalItems={list.length}
            itemsPerPage={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </section>

      {modal?.type === 'form' && (
        <SpecForm
          spec={modal.spec}
          others={specs.filter((x) => !modal.spec || x.id !== modal.spec.id)}
          doctorCount={modal.spec ? doctorCount(modal.spec.name) : 0}
          onClose={closeModal}
          onSave={(data) => saveSpec(modal.spec, data)}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteModal
          spec={modal.spec}
          n={doctorCount(modal.spec.name)}
          onClose={closeModal}
          onDelete={() => deleteSpec(modal.spec)}
          onDeactivate={() => {
            closeModal()
            setSpecStatus(modal.spec, 'Inactive')
          }}
        />
      )}
      {modal?.type === 'toggle' && (
        <ConfirmationDialog
          isOpen
          variant="primary"
          title={`Deactivate ${modal.spec.name}?`}
          message={`${doctorCount(modal.spec.name)} ${plural(doctorCount(modal.spec.name), 'doctor keeps', 'doctors keep')} this specialization, but it won't be offered when adding new doctors.`}
          confirmText="Deactivate"
          onClose={closeModal}
          onConfirm={() => {
            closeModal()
            setSpecStatus(modal.spec, 'Inactive')
          }}
        />
      )}
    </ClinicPage>
  )
}

function DeleteModal({ spec, n, onClose, onDelete, onDeactivate }) {
  if (!n) {
    return (
      <ConfirmationDialog
        isOpen
        title={`Delete ${spec.name}?`}
        message="This specialization will be removed permanently. This cannot be undone."
        confirmText="Delete"
        onClose={onClose}
        onConfirm={onDelete}
      />
    )
  }
  return (
    <Modal
      isOpen
      size="sm"
      title={`Can't delete ${spec.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {spec.status === 'Active' && <Button onClick={onDeactivate}>Mark as Inactive</Button>}
        </>
      }
    >
      <p className="mt-1 text-muted leading-[1.6]">
        {n} {plural(n, 'doctor is', 'doctors are')} still assigned to this specialization. Move{' '}
        {plural(n, 'that doctor', 'them')} to another specialization first, or mark it as inactive so no new doctors can
        be added to it.
      </p>
    </Modal>
  )
}

function SpecForm({ spec, others, doctorCount: n, onClose, onSave }) {
  const isEdit = Boolean(spec)
  const [name, setName] = useState(spec?.name || '')
  const [code, setCode] = useState(spec?.code || '')
  const [description, setDescription] = useState(spec?.description || '')
  const [status, setStatus] = useState(spec?.status || 'Active')
  const [codeTouched, setCodeTouched] = useState(isEdit)
  const [errors, setErrors] = useState({})

  const clean = (v) => v.trim().replace(/\s+/g, ' ')
  const rules = {
    name: (v) => {
      if (!v) return 'Specialization name is required'
      if (v.length < 3) return 'Name must be at least 3 characters'
      if (!/^[A-Za-z &(),'-]+$/.test(v)) return "Use letters, spaces and & ( ) , ' - only"
      if (others.some((x) => x.name.toLowerCase() === v.toLowerCase())) return 'This specialization already exists'
      return ''
    },
    code: (v) => {
      if (!v) return 'Code is required'
      if (!/^[A-Z]{2,6}$/.test(v)) return 'Use 2–6 letters'
      if (others.some((x) => x.code === v)) return 'Code already in use'
      return ''
    },
  }
  const check = (field, value) => {
    const msg = rules[field](clean(value))
    setErrors((e) => ({ ...e, [field]: msg }))
    return msg
  }

  const changeName = (v) => {
    setName(v)
    if (errors.name) check('name', v)
    // Suggest a code from the name while adding
    if (!codeTouched) {
      const suggested = v
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 4)
        .toUpperCase()
      setCode(suggested)
      if (errors.code) check('code', suggested)
    }
  }
  const changeCode = (v) => {
    const value = v.replace(/[^A-Za-z]/g, '').toUpperCase()
    setCode(value)
    setCodeTouched(true)
    if (errors.code) check('code', value)
  }

  const submit = (e) => {
    e.preventDefault()
    const nameErr = check('name', name)
    const codeErr = check('code', code)
    if (nameErr || codeErr) {
      document.getElementById(nameErr ? 'fName' : 'fCode')?.focus()
      return
    }
    onSave({ name: clean(name), code: code.trim(), description: description.trim(), status })
  }

  return (
    <Modal
      isOpen
      title={isEdit ? 'Edit Specialization' : 'Add Specialization'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="specForm" icon={<Icon name={isEdit ? 'save' : 'plus'} />}>
            {isEdit ? 'Save Changes' : 'Add Specialization'}
          </Button>
        </>
      }
    >
      <form id="specForm" className="flex flex-col gap-[18px]" noValidate onSubmit={submit}>
        <div className="grid grid-cols-[minmax(0,1fr)_140px] gap-4">
          <InputField
            id="fName"
            label="Specialization Name"
            required
            maxLength={50}
            placeholder="e.g. Cardiology"
            autoFocus
            value={name}
            onChange={changeName}
            onBlur={() => check('name', name)}
            error={errors.name}
          />
          <InputField
            id="fCode"
            label="Code"
            required
            maxLength={6}
            placeholder="CARD"
            value={code}
            onChange={changeCode}
            onBlur={() => check('code', code)}
            error={errors.code}
            helperText="2–6 letters"
          />
        </div>
        <Textarea
          id="fDesc"
          label="Description"
          maxLength={200}
          rows={3}
          showCount
          placeholder="What this specialization covers"
          value={description}
          onChange={setDescription}
        />
        <fieldset className="flex flex-wrap gap-x-5 gap-y-2.5">
          <legend className="mb-2 text-[13px] font-medium">Status</legend>
          {['Active', 'Inactive'].map((s) => (
            <RadioButton
              key={s}
              name="fStatus"
              value={s}
              label={s}
              checked={status === s}
              onChange={() => setStatus(s)}
            />
          ))}
        </fieldset>
        {n > 0 && (
          <Feedback
            type="warning"
            message={`${n} ${plural(n, 'doctor is', 'doctors are')} assigned to this specialization. Renaming it will update ${plural(n, 'that doctor', 'those doctors')} too.`}
          />
        )}
      </form>
    </Modal>
  )
}
