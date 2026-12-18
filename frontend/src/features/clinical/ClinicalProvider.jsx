import { useCallback, useEffect, useMemo, useState } from 'react'
import useAuth from '../../hooks/useAuth.js'
import {
  bookPatientAppointment,
  deletePrescription as apiDeletePrescription,
  getConsultations,
  getDoctorAppointments,
  getMedicalRecord,
  getPatientAppointments,
  getPatientConsultations,
  getPatientPrescriptions,
  getPrescriptions,
  saveConsultation as apiSaveConsultation,
  savePrescription as apiSavePrescription,
  updateAppointment as apiUpdateAppointment,
  updateConsultationStatus as apiUpdateConsultationStatus,
  updateMedicalRecord as apiUpdateMedicalRecord,
} from '../../services/clinicalApi.js'
import {
  fetchPatientProfile,
  fetchPatients,
  updatePatientProfile as apiUpdatePatientProfile,
} from '../../services/patientService.js'
import { ROLES } from '../../utils/roles.js'
import { ClinicalContext } from './ClinicalContext.js'

export function ClinicalProvider({ children }) {
  const { user } = useAuth()
  const [patients, setPatients] = useState([])
  const [appointments, setAppointments] = useState([])
  const [consultations, setConsultations] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAllClinicalData = useCallback(async () => {
    if (!user) {
      return {
        patients: [],
        appointments: [],
        consultations: [],
        prescriptions: [],
      }
    }

    if (user.role === ROLES.PATIENT) {
      const [profile, patAppointments, patConsultations, patPrescriptions] = await Promise.all([
        fetchPatientProfile(user.id, user),
        getPatientAppointments(user.id, user),
        getPatientConsultations(user.id, user),
        getPatientPrescriptions(user.id, user),
      ])
      return {
        patients: profile ? [profile] : [],
        appointments: patAppointments,
        consultations: patConsultations,
        prescriptions: patPrescriptions,
      }
    }

    const [allPatients, docAppointments, allConsultations, allPrescriptions] = await Promise.all([
      fetchPatients(),
      getDoctorAppointments(user.id),
      getConsultations(),
      getPrescriptions(),
    ])
    return {
      patients: allPatients,
      appointments: docAppointments,
      consultations: allConsultations,
      prescriptions: allPrescriptions,
    }
  }, [user])

  const loadClinicalData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchAllClinicalData()
      setPatients(result.patients)
      setAppointments(result.appointments)
      setConsultations(result.consultations)
      setPrescriptions(result.prescriptions)
    } catch (err) {
      setError(err?.message || 'Unable to load clinical workspace data.')
    } finally {
      setLoading(false)
    }
  }, [fetchAllClinicalData])

  useEffect(() => {
    let cancelled = false
    fetchAllClinicalData()
      .then((result) => {
        if (cancelled) return
        setPatients(result.patients)
        setAppointments(result.appointments)
        setConsultations(result.consultations)
        setPrescriptions(result.prescriptions)
        setError('')
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err?.message || 'Unable to load clinical workspace data.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [fetchAllClinicalData])

  const updateAppointment = useCallback(async (appointmentId, changes) => {
    const updated = await apiUpdateAppointment(appointmentId, changes)
    setAppointments((current) =>
      current.map((item) => (item.id === appointmentId ? { ...item, ...updated } : item)),
    )
    return updated
  }, [])

  const bookAppointment = useCallback(
    async (payload) => {
      const created = await bookPatientAppointment(payload, user)
      setAppointments((current) => [created, ...current])
      return created
    },
    [user],
  )

  const saveConsultation = useCallback(
    async (draft) => {
      const actor = user?.name || 'Dr. Kamal Silva'
      const saved = await apiSaveConsultation(draft, actor)
      setConsultations((current) => {
        const exists = current.some((item) => item.id === saved.id)
        return exists
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current]
      })
      if (saved.appointmentId) {
        setAppointments((current) =>
          current.map((apt) =>
            apt.id === saved.appointmentId
              ? {
                  ...apt,
                  consultationId: saved.id,
                  status: saved.status === 'Completed' ? 'Completed' : apt.status,
                }
              : apt,
          ),
        )
      }
      return saved
    },
    [user],
  )

  const changeConsultationStatus = useCallback(
    async (consultationId, nextStatus) => {
      const actor = user?.name || 'Dr. Kamal Silva'
      const updated = await apiUpdateConsultationStatus(consultationId, nextStatus, actor)
      if (!updated) return null
      setConsultations((current) =>
        current.map((item) => (item.id === consultationId ? updated : item)),
      )
      if (updated.appointmentId && (nextStatus === 'Completed' || nextStatus === 'Cancelled')) {
        setAppointments((current) =>
          current.map((apt) =>
            apt.id === updated.appointmentId ? { ...apt, status: nextStatus } : apt,
          ),
        )
      }
      return updated
    },
    [user],
  )

  const fetchRecordForPatient = useCallback(
    async (patientId) => {
      return getMedicalRecord(patientId, user)
    },
    [user],
  )

  const saveMedicalRecord = useCallback(async (patientId, updater) => {
    return apiUpdateMedicalRecord(patientId, updater)
  }, [])

  const savePrescription = useCallback(async (draft) => {
    const saved = await apiSavePrescription(draft)
    setPrescriptions((current) => {
      const exists = current.some((item) => item.id === saved.id)
      return exists
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current]
    })
    if (saved.consultationId) {
      setConsultations((current) =>
        current.map((c) => (c.id === saved.consultationId ? { ...c, prescriptionId: saved.id } : c)),
      )
    }
    return saved
  }, [])

  const removePrescription = useCallback(async (prescriptionId) => {
    await apiDeletePrescription(prescriptionId)
    setPrescriptions((current) => current.filter((item) => item.id !== prescriptionId))
  }, [])

  const updateMyPatientProfile = useCallback(
    async (patientId, changes) => {
      const updated = await apiUpdatePatientProfile(patientId, changes, user)
      if (updated) {
        setPatients((current) => {
          const exists = current.some((item) => item.id === updated.id)
          return exists
            ? current.map((item) => (item.id === updated.id ? updated : item))
            : [updated, ...current]
        })
      }
      return updated
    },
    [user],
  )

  const value = useMemo(
    () => ({
      patients,
      appointments,
      consultations,
      prescriptions,
      loading,
      error,
      refresh: loadClinicalData,
      updateAppointment,
      bookAppointment,
      saveConsultation,
      changeConsultationStatus,
      fetchRecordForPatient,
      saveMedicalRecord,
      savePrescription,
      removePrescription,
      updateMyPatientProfile,
    }),
    [
      patients,
      appointments,
      consultations,
      prescriptions,
      loading,
      error,
      loadClinicalData,
      updateAppointment,
      bookAppointment,
      saveConsultation,
      changeConsultationStatus,
      fetchRecordForPatient,
      saveMedicalRecord,
      savePrescription,
      removePrescription,
      updateMyPatientProfile,
    ],
  )

  return <ClinicalContext.Provider value={value}>{children}</ClinicalContext.Provider>
}
