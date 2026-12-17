import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Play, Plus } from 'lucide-react'
import Button from '../../components/common/Button.jsx'
import Feedback from '../../components/common/Feedback.jsx'
import InputField from '../../components/common/InputField.jsx'
import { Modal } from '../../components/common/Overlays.jsx'
import Select from '../../components/common/Select.jsx'
import { formatDisplayDate, getInitials } from '../../features/clinical/clinicalFormatters.js'
import useClinical from '../../features/clinical/useClinical.js'
import { patientAge } from '../../services/patientService.js'

function SummaryRow({ label, value }) {
  return (
    <div className="grid grid-cols-[115px_minmax(0,1fr)] items-start gap-3 py-1.5 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default function DoctorMedicalRecordsPage() {
  const { patientId: routePatientId } = useParams()
  const navigate = useNavigate()
  const { patients, consultations, fetchRecordForPatient, saveMedicalRecord } = useClinical()

  const activePatientId = routePatientId || patients[0]?.id || 'P-1042'
  const patient = patients.find((p) => p.id === activePatientId) || patients[0]

  const [tab, setTab] = useState('record')
  const [record, setRecord] = useState(null)
  const [selectedConsultId, setSelectedConsultId] = useState('')
  const [feedback, setFeedback] = useState('')

  const [vitalsModalOpen, setVitalsModalOpen] = useState(false)
  const [vitalsForm, setVitalsForm] = useState({
    bloodPressure: '',
    heartRate: '',
    weight: '',
    height: '',
    bmi: '',
  })

  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [historyForm, setHistoryForm] = useState({ year: '2026', entry: '' })

  useEffect(() => {
    let cancelled = false
    if (!activePatientId) return
    fetchRecordForPatient(activePatientId).then((data) => {
      if (!cancelled) setRecord(data)
    })
    return () => {
      cancelled = true
    }
  }, [activePatientId, fetchRecordForPatient])

  const patientConsultations = useMemo(
    () => consultations.filter((c) => c.patientId === activePatientId),
    [consultations, activePatientId],
  )

  const selectedConsult =
    patientConsultations.find((c) => c.id === selectedConsultId) ??
    patientConsultations[0] ??
    null

  const age = patient?.dateOfBirth ? patientAge(patient.dateOfBirth) : null

  const allergiesList = useMemo(() => {
    const fromRecord = record?.allergies || []
    if (fromRecord.length > 0) return fromRecord
    return (patient?.allergies || []).map((a) =>
      typeof a === 'string'
        ? { name: a, level: 'Moderate', tone: 'danger' }
        : { name: a.name, level: a.level || 'Moderate', tone: 'danger' },
    )
  }, [record, patient])

  const conditionsList = useMemo(() => {
    const fromRecord = record?.conditions || []
    if (fromRecord.length > 0) return fromRecord
    return patient?.conditions || []
  }, [record, patient])

  function openVitalsModal() {
    setVitalsForm({
      bloodPressure: record?.vitals?.bloodPressure || '',
      heartRate: record?.vitals?.heartRate || '',
      weight: record?.vitals?.weight || '',
      height: record?.vitals?.height || '',
      bmi: record?.vitals?.bmi || '',
    })
    setVitalsModalOpen(true)
  }

  async function submitVitals(event) {
    event.preventDefault()
    const updated = await saveMedicalRecord(activePatientId, { vitals: vitalsForm })
    setRecord(updated)
    setVitalsModalOpen(false)
    setFeedback('Patient vitals updated.')
  }

  async function submitHistoryEntry(event) {
    event.preventDefault()
    if (!historyForm.entry.trim()) return
    const nextHistory = [
      { year: historyForm.year.trim() || '2026', entry: historyForm.entry.trim() },
      ...(record?.history || []),
    ]
    const updated = await saveMedicalRecord(activePatientId, { history: nextHistory })
    setRecord(updated)
    setHistoryForm({ year: '2026', entry: '' })
    setHistoryModalOpen(false)
    setFeedback('Medical history entry added.')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-main-heading font-semibold text-[#0F172A]">
            {tab === 'record'
              ? 'Patient Medical Record'
              : 'Medical History & Previous Consultations'}
          </h1>
          <p className="mt-1 text-body text-muted">
            {patient?.name || 'Patient'} · {activePatientId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Select patient record"
            value={activePatientId}
            onChange={(nextId) => navigate(`/doctor/medical-records/${nextId}`)}
            options={patients.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
            className="w-56"
          />
          <Button
            icon={<Play />}
            onClick={() => navigate(`/doctor/consultations/new?patientId=${activePatientId}`)}
          >
            Start Consultation
          </Button>
        </div>
      </div>

      {feedback && (
        <Feedback type="success" message={feedback} onClose={() => setFeedback('')} />
      )}

      <div className="flex gap-6 border-b border-divider">
        <button
          type="button"
          onClick={() => setTab('record')}
          className={`border-b-2 pb-2.5 text-[14px] font-medium transition-colors ${
            tab === 'record'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted hover:text-body-text'
          }`}
        >
          Medical Record
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`border-b-2 pb-2.5 text-[14px] font-medium transition-colors ${
            tab === 'history'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted hover:text-body-text'
          }`}
        >
          Medical History &amp; Previous Consultations
        </button>
      </div>

      {tab === 'record' ? (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">Patient Summary</h2>
              <div className="mt-4 flex items-center gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-[13px] font-semibold text-primary">
                  {getInitials(patient?.name)}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#0F172A]">{patient?.name}</p>
                  <p className="text-[12px] text-muted">
                    {activePatientId}
                    {age != null ? ` · ${age} yrs` : ''}
                    {patient?.gender ? ` · ${patient.gender}` : ''}
                  </p>
                </div>
              </div>
              <dl className="mt-4">
                <SummaryRow label="Blood group" value={patient?.bloodGroup || '—'} />
                <SummaryRow label="Phone" value={patient?.phone || '—'} />
                <SummaryRow
                  label="Allergies"
                  value={allergiesList.map((a) => a.name).join(', ') || 'None'}
                />
                <SummaryRow
                  label="Conditions"
                  value={conditionsList.join(', ') || 'None'}
                />
              </dl>
            </section>

            <section className="rounded-[12px] border border-divider bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-section-heading font-semibold text-[#0F172A]">Latest Vitals</h2>
                <button
                  type="button"
                  onClick={openVitalsModal}
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  Update
                </button>
              </div>
              <dl className="mt-4">
                <SummaryRow label="Blood pressure" value={record?.vitals?.bloodPressure} />
                <SummaryRow label="Heart rate" value={record?.vitals?.heartRate} />
                <SummaryRow label="Weight" value={record?.vitals?.weight} />
                <SummaryRow label="Height" value={record?.vitals?.height} />
                <SummaryRow label="BMI" value={record?.vitals?.bmi} />
              </dl>
            </section>

            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">
                Allergies &amp; Conditions
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {allergiesList.map((allergy) => (
                  <span
                    key={allergy.name}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                      allergy.tone === 'info'
                        ? 'bg-primary-light text-primary-dark'
                        : 'bg-danger-light text-danger'
                    }`}
                  >
                    {allergy.name}
                  </span>
                ))}
                {conditionsList.map((condition) => (
                  <span
                    key={condition}
                    className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-medium text-[#B45309]"
                  >
                    {condition}
                  </span>
                ))}
                {allergiesList.length === 0 && conditionsList.length === 0 && (
                  <p className="text-[13px] text-muted">No allergies or conditions recorded.</p>
                )}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">
                Current Medications
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-table-header text-[12px] font-medium text-muted">
                      <th className="rounded-l-[6px] px-3 py-2.5">Medicine</th>
                      <th className="px-3 py-2.5">Dosage</th>
                      <th className="rounded-r-[6px] px-3 py-2.5">Since</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {(record?.currentMedications || []).map((med) => (
                      <tr key={`${med.medicine}-${med.since}`}>
                        <td className="px-3 py-3 font-medium text-body-text">{med.medicine}</td>
                        <td className="px-3 py-3 text-body-text">{med.dosage}</td>
                        <td className="px-3 py-3 text-muted">{med.since}</td>
                      </tr>
                    ))}
                    {(record?.currentMedications || []).length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-3 py-6 text-center text-muted">
                          No active medications recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">Lab Results</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-table-header text-[12px] font-medium text-muted">
                      <th className="rounded-l-[6px] px-3 py-2.5">Test</th>
                      <th className="px-3 py-2.5">Result</th>
                      <th className="rounded-r-[6px] px-3 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {(record?.labResults || []).map((lab) => (
                      <tr key={`${lab.test}-${lab.date}`}>
                        <td className="px-3 py-3 font-medium text-body-text">{lab.test}</td>
                        <td className="px-3 py-3 text-body-text">{lab.result}</td>
                        <td className="px-3 py-3 text-muted">
                          {formatDisplayDate(lab.date, false)}
                        </td>
                      </tr>
                    ))}
                    {(record?.labResults || []).length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-3 py-6 text-center text-muted">
                          No lab results uploaded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <section className="rounded-[12px] border border-divider bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">Medical History</h2>
              <Button
                variant="secondary"
                icon={<Plus />}
                className="!h-8 !px-2.5 !text-[12px]"
                onClick={() => setHistoryModalOpen(true)}
              >
                Add
              </Button>
            </div>
            <ul className="mt-4 flex flex-col gap-3">
              {(record?.history || []).map((item, idx) => (
                <li key={`${item.year}-${idx}`} className="border-l-2 border-primary/50 pl-3 text-[13px]">
                  <span className="font-semibold text-[#0F172A]">{item.year}</span>
                  <span className="px-1.5 text-muted">·</span>
                  <span className="text-body-text">{item.entry}</span>
                </li>
              ))}
              {(record?.history || []).length === 0 && (
                <li className="text-[13px] text-muted">No medical history entries yet.</li>
              )}
            </ul>
          </section>

          <div className="flex flex-col gap-4 xl:col-span-2">
            <section className="rounded-[12px] border border-divider bg-white p-5">
              <h2 className="text-section-heading font-semibold text-[#0F172A]">
                Previous Consultations
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="bg-table-header text-[12px] font-medium text-muted">
                      <th className="rounded-l-[6px] px-3 py-2.5">ID</th>
                      <th className="px-3 py-2.5">Date</th>
                      <th className="px-3 py-2.5">Complaint</th>
                      <th className="rounded-r-[6px] px-3 py-2.5">Diagnosis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {patientConsultations.map((c) => {
                      const isActive = selectedConsult?.id === c.id
                      return (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedConsultId(c.id)}
                          className={`cursor-pointer transition-colors ${
                            isActive ? 'bg-primary-light/35' : 'hover:bg-app-background'
                          }`}
                        >
                          <td className="px-3 py-3 font-semibold text-body-text">{c.id}</td>
                          <td className="px-3 py-3 whitespace-nowrap text-muted">
                            {formatDisplayDate(c.date)}
                          </td>
                          <td className="px-3 py-3 text-body-text">{c.chiefComplaint}</td>
                          <td className="px-3 py-3 text-body-text">{c.diagnosis || 'Pending'}</td>
                        </tr>
                      )
                    })}
                    {patientConsultations.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-muted">
                          No previous consultations recorded for this patient.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {selectedConsult && (
                <div className="mt-3">
                  <Button
                    variant="secondary"
                    onClick={() => navigate(`/doctor/consultations/${selectedConsult.id}`)}
                  >
                    View
                  </Button>
                </div>
              )}
            </section>

            {selectedConsult && (
              <section className="rounded-[12px] border border-divider bg-white p-5">
                <h2 className="text-section-heading font-semibold text-[#0F172A]">
                  Consultation {selectedConsult.id} Summary
                </h2>
                <dl className="mt-3 divide-y divide-divider/60">
                  <SummaryRow label="Date" value={formatDisplayDate(selectedConsult.date)} />
                  <SummaryRow label="Diagnosis" value={selectedConsult.diagnosis || 'Pending'} />
                  <SummaryRow label="Treatment" value={selectedConsult.treatmentPlan} />
                  <SummaryRow label="Prescription" value={selectedConsult.prescriptionId || 'None'} />
                </dl>
              </section>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={vitalsModalOpen}
        onClose={() => setVitalsModalOpen(false)}
        title="Update Latest Vitals"
      >
        <form onSubmit={submitVitals} className="flex flex-col gap-3">
          <InputField
            label="Blood pressure"
            value={vitalsForm.bloodPressure}
            onChange={(v) => setVitalsForm((prev) => ({ ...prev, bloodPressure: v }))}
            placeholder="130/82 mmHg"
          />
          <InputField
            label="Heart rate"
            value={vitalsForm.heartRate}
            onChange={(v) => setVitalsForm((prev) => ({ ...prev, heartRate: v }))}
            placeholder="74 bpm"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <InputField
              label="Weight"
              value={vitalsForm.weight}
              onChange={(v) => setVitalsForm((prev) => ({ ...prev, weight: v }))}
              placeholder="78 kg"
            />
            <InputField
              label="Height"
              value={vitalsForm.height}
              onChange={(v) => setVitalsForm((prev) => ({ ...prev, height: v }))}
              placeholder="174 cm"
            />
            <InputField
              label="BMI"
              value={vitalsForm.bmi}
              onChange={(v) => setVitalsForm((prev) => ({ ...prev, bmi: v }))}
              placeholder="25.8"
            />
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setVitalsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Vitals</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title="Add Medical History Entry"
      >
        <form onSubmit={submitHistoryEntry} className="flex flex-col gap-3">
          <InputField
            label="Year or Category"
            value={historyForm.year}
            onChange={(v) => setHistoryForm((prev) => ({ ...prev, year: v }))}
            placeholder="2026 or Family"
          />
          <InputField
            label="Clinical Event / Condition"
            required
            value={historyForm.entry}
            onChange={(v) => setHistoryForm((prev) => ({ ...prev, entry: v }))}
            placeholder="e.g., Appendectomy or Hypertension diagnosed"
          />
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setHistoryModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
