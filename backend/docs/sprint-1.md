# Sprint 1 Technical Implementation Specification

**Project:** Clinical Management System (Fuchsius Clinical Suite)  
**Sprint Window:** December 19 – December 27  
**Owner:** Oshani (Doctor Management, Appointment Booking & Scheduling, Invoice Schema Foundation)  
**Architecture Baseline:** Common Backend Architecture v1.0 (`Node.js` + `Express.js` + `MySQL` + `Prisma 7` + `JWT` / RBAC)

---

## 1. Sprint 1 Scope & Deliverable Checklist

Every Sprint 1 requirement maps directly to existing Prisma models, backend layers under `backend/src/`, and frontend screens under `frontend/src/`:

| # | Sprint 1 Deliverable | Primary Backend Modules | Primary Frontend Screens |
| --- | --- | --- | --- |
| 1 | Doctor, Specialization, and Doctor Availability Database Models | `backend/prisma/schema.prisma`, `backend/prisma/seed.js` | `clinicData.js` (seed replacement) |
| 2 | Doctor Management CRUD APIs | `doctorRoutes`, `doctorController`, `doctorService`, `doctorRepository`, `doctorValidators` | `DoctorList.jsx`, `DoctorForm.jsx` |
| 3 | Doctor Specialization Management APIs | `specializationRoutes`, `specializationController`, `specializationService`, `specializationRepository`, `specializationValidators` | `Specializations.jsx` |
| 4 | Doctor Availability and Schedule Retrieval APIs | `doctorAvailabilityRoutes` (or nested under `doctorRoutes`), `doctorAvailabilityService`, `doctorAvailabilityRepository`, `doctorAvailabilityValidators` | `Availability.jsx` |
| 5 | Appointment and Appointment Details Database Models | `backend/prisma/schema.prisma` (`Appointment`, `AppointmentStatusHistory`, `AppointmentReschedule`) | `clinicData.js`, `appointmentStatus.js` |
| 6 | Appointment Creation API | `appointmentRoutes`, `appointmentController`, `appointmentService`, `appointmentRepository`, `appointmentValidators` | `Booking.jsx` |
| 7 | Appointment Retrieval and Listing APIs | `appointmentRoutes`, `appointmentController`, `appointmentService`, `appointmentRepository` | `AppointmentList.jsx`, `AppointmentDetails.jsx`, `Schedule.jsx` |
| 8 | Doctor and Available Time Slot Retrieval Integration | `doctorAvailabilityService` + `appointmentService` (`GET /doctors/:id/available-slots`) | `Booking.jsx`, `Schedule.jsx` |
| 9 | Appointment Availability and Conflict Detection | `appointmentConflictService` / `appointmentService` (transactional validation) | `Booking.jsx` |
| 10 | Create the Invoice Database Model | `backend/prisma/schema.prisma` (`Invoice`, `InvoiceItem`, `BillingService`) | Billing schema foundation for Sprint 2 |
| 11 | Define Required Relationships Between Appointments and Invoices | `Appointment.invoice` ↔ `Invoice.appointment` (`1:0..1` via `appointmentId @unique`) | `AppointmentDetails.jsx` → `GenerateInvoice.jsx` |

---

## 2. Common Backend Architecture Compliance

All Sprint 1 modules **must** follow the repository's layered REST architecture and the Common Backend Architecture proposal:

```text
Frontend (React + Axios)
  → API Routes (backend/src/routes/)
  → Middleware (authenticate → authorize → validateRequest)
  → Controllers (backend/src/controllers/)
  → Services (backend/src/services/ — business logic & prisma.$transaction)
  → Repositories (backend/src/repositories/ — Prisma queries only)
  → MySQL (via Prisma 7 MariaDB adapter)
```

### Standard Conventions Already in `backend/src/`
- **API Prefix:** `/api/v1` (mounted in `backend/src/routes/index.js`)
- **Success Envelope** (`backend/src/utils/apiResponse.js`):
  ```json
  { "success": true, "message": "Operation completed", "data": {} }
  ```
- **Error Envelope** (`backend/src/middleware/errorHandler.js`):
  ```json
  { "success": false, "message": "Validation failed", "errors": [{ "field": "...", "message": "..." }] }
  ```
- **HTTP Status Codes** (`backend/src/constants/httpStatus.js`): `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`
- **Shared Utilities to Reuse:**
  - `src/utils/pagination.js` (`getPagination`, `buildPaginationMeta`)
  - `src/utils/search.js` (`getSearchTerm`)
  - `src/utils/filter.js` (`getFilters`, `parseDateBound`)
  - `src/utils/sorting.js` (`getSorting`)
  - `src/utils/dateTime.js` (`toIsoDate`, `toDatePart`, `toTimePart` — extend with `toMinutes`, `fromMinutes`, `dayOfWeekFromISO`, `addDaysISO`)
  - `src/utils/serializers.js` (`toClientStatus`, `toDbStatus` — add `formatSpecializationId`, `formatDoctorCode`, `formatAppointmentCode`)
  - `src/utils/auditLog.js` (`recordAuditHistory`, `recordAuditLog`, `recordAdminChange`)
  - `src/utils/appError.js` (`createError`)
  - `src/utils/requestContext.js` (`getRequestContext`)

---

## 3. Target File Structure for Sprint 1

```text
backend/
├── prisma/
│   ├── schema.prisma                        # Verify & finalize Sprint 1 models + Appointment↔Invoice relations
│   └── seed.js                              # Extend with specializations, doctor schedule days, leaves, billing services
└── src/
    ├── constants/
    │   └── scheduling.js                    # SLOT_OPTIONS, DAY_ORDER, MAX_BOOKING_DAYS (60), APPOINTMENT_STATUSES
    ├── repositories/
    │   ├── specializationRepository.js      # Prisma CRUD & doctor count queries for Specialization
    │   ├── doctorRepository.js              # Prisma CRUD, code generation lookup, uniqueness checks for Doctor
    │   ├── doctorAvailabilityRepository.js  # Prisma operations for DoctorScheduleDay & DoctorLeave
    │   └── appointmentRepository.js         # Prisma operations for Appointment & AppointmentStatusHistory
    ├── services/
    │   ├── specializationService.js         # Specialization business rules, KPIs, deactivation/delete checks
    │   ├── doctorService.js                 # Doctor CRUD + User account creation/linking transaction
    │   ├── doctorAvailabilityService.js     # Weekly schedule validation, leave overlap checks, slot generation
    │   └── appointmentService.js            # Booking creation, conflict detection, listing, detail, schedule grid
    ├── controllers/
    │   ├── specializationController.js
    │   ├── doctorController.js
    │   ├── doctorAvailabilityController.js
    │   └── appointmentController.js
    ├── validators/
    │   ├── specializationValidators.js
    │   ├── doctorValidators.js
    │   ├── doctorAvailabilityValidators.js
    │   └── appointmentValidators.js
    ├── routes/
    │   ├── specializationRoutes.js          # Mounted at /api/v1/specializations
    │   ├── doctorRoutes.js                  # Mounted at /api/v1/doctors (includes /:id/availability, /:id/leaves, /:id/available-slots)
    │   ├── appointmentRoutes.js             # Mounted at /api/v1/appointments
    │   └── index.js                         # Register the three new routers
    └── utils/
        └── scheduleSlots.js                 # Pure slot-math helpers (minutes conversion, break exclusion, overlap checks)
tests/
├── unit/
│   └── scheduleSlots.test.js                # Slot generation, break overlap, conflict detection math
└── integration/
    ├── doctor-specialization-workflow.js    # Specialization + Doctor CRUD + Availability API tests
    └── appointment-booking-workflow.js      # Slot retrieval + booking + conflict detection tests
```

---

## 4. Database Models & Relationships (`backend/prisma/schema.prisma`)

All Sprint 1 models are already declared in `backend/prisma/schema.prisma`. Verify migrations are applied and confirm every constraint below.

### 4.1 Doctor, Specialization & Doctor Availability Models

| Model | Table | Key Columns & Constraints | Relations |
| --- | --- | --- | --- |
| `Specialization` | `specializations` | `id` (PK), `name` (`@unique`, VarChar 80), `code` (`@unique`, VarChar 6), `description` (Text?), `status` (`RecordStatus` default `ACTIVE`) | `doctors Doctor[]`, `billingServices BillingService[]` |
| `Doctor` | `doctors` | `id` (PK), `doctorCode` (`@unique`, `DOC-0001`), `userId` (`@unique`), `specializationId`, `title` (`DR` \| `PROF`), `gender` (`Gender`), `nic` (`@unique`, VarChar 12), `slmcNo` (`@unique`, VarChar 6), `qualification` (VarChar 100), `experienceYears` (Int), `consultationFee` (`Decimal(10,2)`), `room` (VarChar 30?), `address` (VarChar 120?), `bio` (VarChar 300?), `slotMinutes` (Int default 15), `status` (`DoctorStatus`: `ACTIVE` \| `ON_LEAVE` \| `INACTIVE`) | `user User`, `specialization Specialization`, `scheduleDays DoctorScheduleDay[]`, `leaves DoctorLeave[]`, `appointments Appointment[]`, `consultations Consultation[]`, `prescriptions Prescription[]`, `invoices Invoice[]` |
| `DoctorScheduleDay` | `doctor_schedule_days` | `id` (PK), `doctorId`, `dayOfWeek` (`MON`..`SUN`), `isWorking` (Boolean), `startTime` (`HH:mm`), `endTime` (`HH:mm`), `breakStart` (`HH:mm`?), `breakEnd` (`HH:mm`?), `@@unique([doctorId, dayOfWeek])` | `doctor Doctor` (`onDelete: Cascade`) |
| `DoctorLeave` | `doctor_leaves` | `id` (PK), `doctorId`, `fromDate` (`Date`), `toDate` (`Date`), `reason` (VarChar 200), `@@index([doctorId, fromDate, toDate])` | `doctor Doctor` (`onDelete: Cascade`) |

**Implementation Notes:**
- `Specialization` display code (`SPC-001`) is formatted in the serializer via `formatSpecializationId(id)` (consistent with `formatRoleId(id)` → `ROL-001` in `serializers.js`).
- `Doctor.userId` is required and unique. Creating a doctor via `POST /api/v1/doctors` must either link an existing `DOCTOR`-role `User` or create a new `User` (using `name`, `email`, `phone`, `photo`, `roleId = DOCTOR`, temporary password hash, `departmentId = Outpatient`) inside the same `prisma.$transaction`.

### 4.2 Appointment & Appointment Details Models

| Model | Table | Key Columns & Constraints | Relations |
| --- | --- | --- | --- |
| `Appointment` | `appointments` | `id` (PK), `appointmentCode` (`@unique`, `APT-0001`), `patientId`, `doctorId`, `date` (`Date`), `startTime` (`HH:mm`), `durationMinutes` (Int), `type` (`CONSULTATION` \| `FOLLOW_UP` \| `CHECK_UP` \| `REPORT_REVIEW`), `channel` (`WALK_IN` \| `PHONE` \| `ONLINE`), `reason` (VarChar 200), `notes` (Text?), `status` (`SCHEDULED` \| `CONFIRMED` \| `CHECKED_IN` \| `COMPLETED` \| `CANCELLED` \| `NO_SHOW`), `smsConfirmation` (Boolean), `cancelReason`, `cancelNotes`, `cancelledAt`, `isLateCancel`, `createdById` | `patient Patient`, `doctor Doctor`, `createdBy User?`, `statusHistory AppointmentStatusHistory[]`, `reschedules AppointmentReschedule[]`, `consultation Consultation?`, `invoice Invoice?` |
| `AppointmentStatusHistory` | `appointment_status_history` | `id` (PK), `appointmentId`, `status` (`AppointmentStatus`), `changedAt` (DateTime), `changedById` (Int?) | `appointment Appointment` (`onDelete: Cascade`) |
| `AppointmentReschedule` | `appointment_reschedules` | `id` (PK), `appointmentId`, `fromDate`, `fromTime`, `toDate`, `toTime`, `reason`, `notes`, `isLate`, `patientNotified`, `createdAt` | `appointment Appointment` (`onDelete: Cascade`) |

**Indexes:** `@@index([doctorId, date])`, `@@index([patientId, date])`, `@@index([status])` on `appointments`.

### 4.3 Invoice Model & Appointment ↔ Invoice Relationship (Sprint 1 Foundation)

| Model | Table | Key Columns & Constraints | Relations |
| --- | --- | --- | --- |
| `Invoice` | `invoices` | `id` (PK), `invoiceNumber` (`@unique`, `INV-2026-0001`), `appointmentId` (`Int? @unique`), `patientId` (`Int?`), `walkInName`, `walkInPhone`, `doctorId`, `visitDate` (`Date`), `issuedAt`, `dueDate` (`Date`), `subtotal`, `discountType` (`NONE` \| `SENIOR` \| `STAFF` \| `CUSTOM`), `discountAmount`, `discountNote`, `total`, `notes`, `createdById` | `appointment Appointment?`, `patient Patient?`, `doctor Doctor`, `createdBy User?`, `items InvoiceItem[]`, `payments Payment[]` |
| `InvoiceItem` | `invoice_items` | `id` (PK), `invoiceId`, `description` (VarChar 80), `quantity` (Int default 1), `unitPrice` (`Decimal(10,2)`), `kind` (`CONSULT` \| `CHARGE` \| `SERVICE` \| `CUSTOM`) | `invoice Invoice` (`onDelete: Cascade`) |
| `BillingService` | `billing_services` | `id` (PK), `name` (VarChar 80), `price` (`Decimal(10,2)`), `specializationId` (`Int?`), `status` (`RecordStatus`) | `specialization Specialization?` |

**Appointment ↔ Invoice Relationship Rules:**
- **Cardinality:** `Appointment 1 : 0..1 Invoice` enforced at the database level via `Invoice.appointmentId Int? @unique`.
- **Guarantee:** One appointment can have **at most one** invoice (prevents double-billing); walk-in invoices set `appointmentId = null` and `patientId = null` with `walkInName` and `walkInPhone`.
- **Derived Status Design:** `Invoice` intentionally does **not** store `status`, `paidTotal`, or `balanceDue` columns — those are derived dynamically in Sprint 2 from `Payment[]` and `dueDate`.
- **Seed Updates (`backend/prisma/seed.js`):** Seed default 7-day `DoctorScheduleDay` rows for `DOC-0001` (Mon–Fri 09:00–17:00 with 12:30–13:30 break, Sat 09:00–13:00, Sun off), initial specializations (`Cardiology`, `Dermatology`, `ENT`, `General Physician`, `Gynecology & Obstetrics`, `Neurology`, `Orthopedics`, `Pediatrics`, `Psychiatry`), and `BillingService` catalog entries.

---

## 5. REST API Specifications

### 5.1 Doctor Specialization Management APIs (`/api/v1/specializations`)

| Method | Endpoint | Allowed Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/specializations` | Admin, Receptionist, Doctor, Billing Staff | List specializations with `search`, `status`, `sort` (`name`, `doctors`), `order`, `page`, `limit`, plus KPI summary (`total`, `active`, `inactive`, `doctorsAssigned`, `topSpecialization`) |
| `GET` | `/api/v1/specializations/:id` | Admin, Receptionist, Doctor, Billing Staff | Retrieve single specialization by numeric ID or `SPC-001` code, including assigned doctor count |
| `POST` | `/api/v1/specializations` | Admin (`admin.doctors: create`) | Create specialization (`name`, `code`, `description`, `status`) |
| `PUT` | `/api/v1/specializations/:id` | Admin (`admin.doctors: edit`) | Update specialization (`name`, `code`, `description`, `status`) |
| `PATCH` | `/api/v1/specializations/:id/status` | Admin (`admin.doctors: edit`) | Toggle `ACTIVE` / `INACTIVE`; returns assigned doctor count in response metadata |
| `DELETE` | `/api/v1/specializations/:id` | Admin (`admin.doctors: delete`) | Delete specialization — returns `409 Conflict` if any `Doctor` is currently assigned to it |

**Validation Rules (`specializationValidators.js`):**
- `name`: required, 2–80 chars, unique (case-insensitive check → `409 Conflict`).
- `code`: required, 2–6 uppercase alphanumeric chars (`/^[A-Z0-9]{2,6}$/`), unique (`409 Conflict`).
- `status`: `ACTIVE` or `INACTIVE` (accepts client labels `Active`/`Inactive`).

---

### 5.2 Doctor Management CRUD APIs (`/api/v1/doctors`)

| Method | Endpoint | Allowed Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/doctors` | Admin, Receptionist, Doctor, Billing Staff, Patient (active only) | Paginated doctor list with `search` (name, `doctorCode`, email, phone, SLMC, NIC), `specializationId`, `status`, `sort` (`fullName`, `experienceYears`, `consultationFee`, `doctorCode`, `createdAt`), `order`, `page`, `limit`, plus KPI summary (`total`, `active`, `onLeave`, `inactive`) |
| `GET` | `/api/v1/doctors/:id` | Admin, Receptionist, Doctor, Billing Staff, Patient (active only) | Retrieve doctor profile by numeric ID or `DOC-0001` code, including specialization details and schedule summary |
| `POST` | `/api/v1/doctors` | Admin (`admin.doctors: create`) | Create doctor profile + linked `User` (with `DOCTOR` role) + default 7-day `DoctorScheduleDay` rows inside one `prisma.$transaction` |
| `PUT` | `/api/v1/doctors/:id` | Admin (`admin.doctors: edit`) | Update doctor profile and synced `User` fields (`name`, `email`, `phone`, `photo`) inside `prisma.$transaction` |
| `PATCH` | `/api/v1/doctors/:id/status` | Admin (`admin.doctors: edit`) | Update doctor status (`ACTIVE`, `ON_LEAVE`, `INACTIVE`); optionally sync `User.status` when marked `INACTIVE` |
| `DELETE` | `/api/v1/doctors/:id` | Admin (`admin.doctors: delete`) | Delete doctor — returns `409 Conflict` if doctor has non-cancelled appointments, consultations, prescriptions, or invoices (recommend setting status to `INACTIVE` instead) |

**Request Payload (`POST` / `PUT /api/v1/doctors`):**
```json
{
  "title": "Dr.",
  "fullName": "Nimal Perera",
  "gender": "Male",
  "nic": "197812345678",
  "specializationId": 1,
  "qualification": "MBBS, MD (Cardiology)",
  "slmcNo": "18452",
  "experienceYears": 18,
  "consultationFee": 3500,
  "room": "Room 12",
  "phone": "0771234567",
  "email": "nimal.perera@curaclinic.lk",
  "address": "Colombo 07",
  "bio": "Consultant cardiologist with a focus on preventive heart care.",
  "slotMinutes": 15,
  "status": "Active",
  "photo": ""
}
```

**Validation Rules (`doctorValidators.js`, aligned with `DoctorForm.jsx`):**
- `title`: `Dr.` / `Prof.` (mapped to `DR` / `PROF`).
- `fullName`: required, ≥ 3 chars, `/^[A-Za-z .'-]+$/`.
- `gender`: valid `Gender` enum value.
- `nic`: required, `/^(\d{9}[VvXx]|\d{12})$/`, normalized uppercase, unique across `doctors` (`409`).
- `slmcNo`: required, `/^\d{4,6}$/`, unique across `doctors` (`409`).
- `specializationId`: must reference an `ACTIVE` specialization (or the doctor's current specialization on `PUT`).
- `qualification`: required, 2–100 chars.
- `experienceYears`: integer `0..60`.
- `consultationFee`: number `500..50000` (LKR).
- `phone`: required, `/^07\d{8}$/`.
- `email`: valid email, lowercase, unique across `users` (`409`).
- `slotMinutes`: one of `[10, 15, 20, 30, 45, 60]` (default `15`).
- `doctorCode` auto-generated sequentially (`DOC-0001`, `DOC-0002`, ...) with `P2002` retry loop identical to `nextPatientCode` in `patientService.js`.
- **Audit:** Log all create/update/status/delete actions via `recordAdminChange` (`module: 'Doctor Management'`).

---

### 5.3 Doctor Availability, Schedule & Leave APIs (`/api/v1/doctors/:id/...`)

| Method | Endpoint | Allowed Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/doctors/:id/availability` | Admin, Receptionist, Doctor, Patient | Return `slotMinutes`, 7 `scheduleDays` (`MON`..`SUN`), upcoming/active/past `leaves`, and computed weekly stats (`workingDays`, `weeklyHours`, `weeklySlots`) |
| `PUT` | `/api/v1/doctors/:id/availability` | Admin (`admin.doctors: edit`), or Doctor (own schedule if permitted) | Replace `slotMinutes` and all 7 `DoctorScheduleDay` rows inside `$transaction`; supports `?checkConflicts=true` or returns active future appointment conflicts if turning a working day off |
| `GET` | `/api/v1/doctors/:id/leaves` | Admin, Receptionist, Doctor | List doctor leave ranges sorted by `fromDate` |
| `POST` | `/api/v1/doctors/:id/leaves` | Admin (`admin.doctors: edit`) | Add leave (`fromDate`, `toDate`, `reason`); checks overlapping leaves (`409`) and returns/warns on active appointments (`SCHEDULED`, `CONFIRMED`, `CHECKED_IN`) within `[fromDate, toDate]` |
| `DELETE` | `/api/v1/doctors/:id/leaves/:leaveId` | Admin (`admin.doctors: edit`) | Remove a scheduled leave record |
| `GET` | `/api/v1/doctors/:id/available-slots` | Admin, Receptionist, Doctor, Patient | **Slot Integration Endpoint.** Query: `date=YYYY-MM-DD` (or `from=YYYY-MM-DD&days=7`, max 14 days) and optional `excludeAppointmentId`. Returns `{ state: 'open' \| 'off' \| 'leave' \| 'inactive', leave, slotMinutes, freeCount, slots: [{ time, endTime, booked, past, free }] }` |
| `GET` | `/api/v1/doctors/:id/next-available-slot` | Admin, Receptionist, Doctor, Patient | Finds the earliest open slot starting from `from` (default today) within `MAX_BOOKING_DAYS` (60 days) |

**Schedule Validation Rules (`doctorAvailabilityValidators.js`, aligned with `Availability.jsx`):**
- `slotMinutes` ∈ `{10, 15, 20, 30, 45, 60}`.
- For every day with `isWorking = true`:
  - `startTime` and `endTime` are required (`HH:mm`, 24-hour format).
  - `toMinutes(endTime) > toMinutes(startTime)` and `endTime - startTime >= slotMinutes`.
  - If either `breakStart` or `breakEnd` is supplied, both must be supplied, `breakEnd > breakStart`, and `startTime <= breakStart` and `breakEnd <= endTime`.
- Slot generation loop (`src/utils/scheduleSlots.js`):
  - For `t = start` while `t + slotMinutes <= end` step `slotMinutes`: skip slot if `breakStart !== null && t < breakEnd && t + slotMinutes > breakStart`.
- Leave validation: `fromDate <= toDate`, `reason` required (3–200 chars), no duplicate/overlapping leave range for the same doctor.

---

### 5.4 Appointment Creation, Listing & Retrieval APIs (`/api/v1/appointments`)

| Method | Endpoint | Allowed Roles | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/appointments` | Admin, Receptionist, Patient (own `patientId` only) | Create appointment after full availability & conflict checks; inserts initial `AppointmentStatusHistory` (`SCHEDULED`) atomically |
| `GET` | `/api/v1/appointments` | Admin, Receptionist, Doctor (own appointments), Patient (own appointments) | Paginated appointment listing with basic Sprint 1 query params (`date`, `from`, `to`, `doctorId`, `patientId`, `status`, `search`, `page`, `limit`, `sort`, `order`) and clinic KPI counts |
| `GET` | `/api/v1/appointments/schedule` | Admin, Receptionist, Doctor | Daily or weekly schedule grid grouped by doctor/time (`date` or `weekStart`, optional `doctorId`, `specializationId`) for `Schedule.jsx` |
| `GET` | `/api/v1/appointments/:id` | Admin, Receptionist, Doctor (own), Patient (own) | Full appointment details by numeric ID or `APT-0001`, including `patient`, `doctor` (with `specialization` & `consultationFee`), `statusHistory`, `reschedules`, `consultation` summary, and `invoice` summary |
| `GET` | `/api/v1/patients/:id/appointments` | Admin, Receptionist, Doctor, Patient (own record only) | List all appointments belonging to a specific patient (already expected by `frontend/src/services/clinicalApi.js`) |

**Request Payload (`POST /api/v1/appointments`):**
```json
{
  "patientId": "PAT-2026-0001",
  "doctorId": "DOC-0001",
  "date": "2026-12-22",
  "startTime": "09:30",
  "type": "CONSULTATION",
  "channel": "WALK_IN",
  "reason": "Chest pain and shortness of breath",
  "notes": "",
  "smsConfirmation": true
}
```

**Appointment Availability & Conflict Detection Algorithm (Mandatory Server-Side Enforcement):**
Executed **inside `prisma.$transaction`** before `prisma.appointment.create(...)`:
1. **Doctor active check:** Doctor must exist and have `status === 'ACTIVE'` (otherwise `422`).
2. **Patient active check:** Patient must exist and have `status === 'ACTIVE'` (otherwise `404` / `422`).
3. **Date window check:** `today <= date <= today + 60 days` (otherwise `422`).
4. **Leave check:** Query `doctor_leaves` where `fromDate <= date AND toDate >= date`. If found → `409 Conflict` (`Doctor is on leave on this date`).
5. **Working schedule & slot alignment check:** Query `doctor_schedule_days` for `dayOfWeek(date)`. Must have `isWorking = true`, and `startTime` must be one of the valid non-break slots generated for `doctor.slotMinutes` (otherwise `422`).
6. **Past-time check:** If `date === today`, `toMinutes(startTime) > nowMinutes` (otherwise `422`).
7. **Doctor overlap conflict check:** Query `appointments` where `doctorId = X`, `date = Y`, `status != 'CANCELLED'`. Reject with `409 Conflict` if any existing appointment overlaps `[start, start + durationMinutes)`:
   $$\text{existingStart} < \text{newEnd} \;\land\; \text{newStart} < \text{existingEnd}$$
8. **Patient overlap conflict check:** Query `appointments` where `patientId = P`, `date = Y`, `status != 'CANCELLED'`. Reject with `409 Conflict` if the patient has an overlapping appointment with any doctor at that time.
9. **Same-patient + same-doctor same-day guard:** Reject with `409 Conflict` if the patient already has a non-cancelled appointment with the same doctor on the same date (matches `Booking.jsx` business rule).
10. **Atomic creation:** Generate next `appointmentCode` (`APT-0001`), set `durationMinutes = doctor.slotMinutes`, `status = 'SCHEDULED'`, `createdById = req.user.numericId`, create initial `AppointmentStatusHistory` row, and write `recordAuditHistory` + `recordAuditLog`.

---

## 6. Authorization & Security Matrix (Sprint 1)

Aligned with `backend/src/middleware/authorize.js` and `backend/prisma/seed.js`:

| Endpoint Group | Admin | Receptionist | Doctor | Billing Staff | Patient | Visitor |
| --- | --- | --- | --- | --- | --- | --- |
| `GET /specializations` | Allow | Allow | Allow | Allow | Active only | Deny (`403`) |
| `POST/PUT/PATCH/DELETE /specializations` | Allow | Deny | Deny | Deny | Deny | Deny |
| `GET /doctors`, `GET /doctors/:id` | Allow | Allow | Allow | Allow | Active only | Deny |
| `POST/PUT/PATCH/DELETE /doctors` | Allow | Deny | Deny | Deny | Deny | Deny |
| `GET /doctors/:id/availability`, `/available-slots` | Allow | Allow | Allow | Allow | Active docs | Deny |
| `PUT /doctors/:id/availability`, `POST/DELETE /leaves` | Allow | Deny | Own only (optional) | Deny | Deny | Deny |
| `POST /appointments` | Allow | Allow | Deny | Deny | Own patient only | Deny |
| `GET /appointments`, `/appointments/:id` | All | All | Own `doctorId` only | Read (for billing) | Own `patientId` only | Deny |

> **Important:** Enforce ownership inside the service layer (`doctor.userId === req.user.numericId` for Doctors; `patient.userId === req.user.numericId` for Patients). Search and query filters must **never** bypass role scoping.

---

## 7. Frontend Integration Checklist (Sprint 1)

Create modular API clients under `frontend/src/services/` using `frontend/src/services/api.js` (Axios with JWT interceptor):
- `frontend/src/services/doctorService.js` → replaces `loadData('doctors')`, `loadData('specializations')`, `loadData('schedules')` in:
  - `frontend/src/pages/admin/DoctorManagement/DoctorList.jsx`
  - `frontend/src/pages/admin/DoctorManagement/DoctorForm.jsx`
  - `frontend/src/pages/admin/DoctorManagement/Specializations.jsx`
  - `frontend/src/pages/admin/DoctorManagement/Availability.jsx`
- `frontend/src/services/appointmentService.js` → replaces `loadData('appointments')` in:
  - `frontend/src/pages/receptionist/AppointmentManagement/Booking.jsx`
  - `frontend/src/pages/receptionist/AppointmentManagement/AppointmentList.jsx`
  - `frontend/src/pages/receptionist/AppointmentManagement/AppointmentDetails.jsx`
  - `frontend/src/pages/receptionist/AppointmentManagement/Schedule.jsx`
  - `frontend/src/services/clinicalApi.js` (verify `/appointments` and `/patients/:id/appointments` response shape compatibility)

---

## 8. Verification & Test Plan (Sprint 1)

1. **Database & Seed Verification:**
   - Run `npx prisma validate`, `npx prisma migrate status`, `npx prisma generate`, `npx prisma db seed`.
   - Confirm `Appointment.invoice` and `Invoice.appointmentId @unique` enforce 1:0..1 relation in MySQL.
2. **Unit Tests (`backend/tests/unit/scheduleSlots.test.js`):**
   - Slot generation across 10/15/20/30/45/60 min intervals with and without breaks.
   - Time overlap boundary checks (`09:00–09:15` vs `09:15–09:30` = no overlap; `09:00–09:20` vs `09:15–09:30` = overlap).
3. **Integration Tests (`backend/tests/integration/`):**
   - Create/update/toggle/delete specialization; verify `409` when deleting an assigned specialization.
   - Create/update/status-change doctor; verify `DOC-0001` generation, duplicate NIC/SLMC/email `409`, and auto-created `DoctorScheduleDay` rows.
   - Update weekly schedule, add/delete leave, query `/available-slots` on working day, day off, and leave day.
   - Create appointment → verify `201` + `AppointmentStatusHistory` row; retry same slot → `409`; retry same patient overlapping slot with another doctor → `409`; retry same patient & doctor same day → `409`; verify past time & >60-day date → `422`; verify Doctor/Patient role scoping (`403`).
