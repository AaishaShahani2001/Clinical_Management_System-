import { useState } from 'react'
import Button from '../../components/common/Button.jsx'
import { Modal } from '../../components/common/Overlays.jsx'
import Card from '../../components/project-specific/Card.jsx'
import DetailList from '../../components/project-specific/DetailList.jsx'
import PageHeader from '../../components/project-specific/PageHeader.jsx'
import SimpleTable from '../../components/project-specific/SimpleTable.jsx'
import { useClinic } from '../../context/ClinicContext.jsx'

export default function ConsultationHistory() {
  const { history } = useClinic()
  const [selectedId, setSelectedId] = useState('CN-3190')
  const [showRx, setShowRx] = useState(false)
  const selected = history.find((h) => h.id === selectedId) ?? history[0]
  const hasRx = selected && selected.prescription && selected.prescription !== 'None'

  return (
    <>
      <PageHeader title="Consultation History" subtitle="Past consultations" />
      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card title="All Consultations">
          <SimpleTable
            rowKey={(r) => r.id} rows={history} selectedKey={selected?.id} onRowClick={(r) => setSelectedId(r.id)}
            columns={[
              { key: 'id', header: 'ID' }, { key: 'date', header: 'Date' },
              { key: 'patient', header: 'Patient' }, { key: 'diagnosis', header: 'Diagnosis' },
            ]}
          />
        </Card>
        {selected && (
          <Card title={`Consultation ${selected.id}`}>
            <DetailList items={[
              ['Date', selected.date], ['Complaint', selected.complaint], ['Diagnosis', selected.diagnosis],
              ['Treatment', selected.treatment], ['Follow-up', selected.followUp], ['Prescription', selected.prescription],
            ]} />
            {hasRx && <Button variant="secondary" className="mt-5" onClick={() => setShowRx(true)}>View Prescription</Button>}
          </Card>
        )}
      </div>
      <Modal isOpen={showRx} onClose={() => setShowRx(false)} title={`Prescription ${selected?.prescription}`} size="sm"
        footer={<Button onClick={() => setShowRx(false)}>Close</Button>}>
        <DetailList items={[['Patient', selected?.patient], ['Consultation', selected?.id], ['Doctor', selected?.doctor], ['Treatment', selected?.treatment]]} />
      </Modal>
    </>
  )
}
