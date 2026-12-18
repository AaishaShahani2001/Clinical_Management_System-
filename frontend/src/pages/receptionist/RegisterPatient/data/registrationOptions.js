export const registrationSteps = [
  { title: 'Personal Info', caption: 'Demographics & Identity', progress: 'Personal Information', continueLabel: 'Continue to Step 2: Contact Info', backLabel: '' },
  { title: 'Contact & Emergency', caption: 'Address & Next of Kin', progress: 'Contact & Emergency', continueLabel: 'Continue to Step 3: Medical Info', backLabel: 'Back to Step 1: Personal Details' },
  { title: 'Medical Information', caption: 'Clinical History & Alerts', progress: 'Medical Information', continueLabel: 'Continue to Step 4: Review & Confirm', backLabel: 'Back to Step 2: Contact & Emergency' },
  { title: 'Review & Confirm', caption: 'Audit & Final Commit', progress: 'Review & Confirm', continueLabel: 'Register Patient', backLabel: 'Back to Step 3: Medical Info' },
]

export const genderOptions = ['Male', 'Female', 'Intersex', 'Non-binary', 'Prefer not to say']

export const maritalStatusOptions = ['Single', 'Married', 'Divorced', 'Widowed', 'Separated', 'Domestic partnership']

export const nationalityOptions = [
  'United States',
  'Sri Lanka',
  'United Kingdom',
  'Canada',
  'Australia',
  'India',
  'Other',
]

export const languageOptions = [
  'English (US)',
  'English (UK)',
  'Sinhala',
  'Tamil',
  'Spanish',
  'French',
  'Arabic',
  'Other',
]

export const contactMethodOptions = ['SMS & Text', 'Phone Call', 'Email']

export const countryOptions = [
  'United States',
  'Sri Lanka',
  'United Kingdom',
  'Canada',
  'Australia',
  'India',
  'Other',
]

export const relationshipOptions = ['Spouse', 'Parent', 'Mother', 'Father', 'Child', 'Sibling', 'Brother', 'Sister', 'Guardian', 'Friend', 'Other']

export const bloodGroupOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown']

export const conditionSuggestions = ['Hypertension', 'Type 2 Diabetes', 'Asthma', 'Chronic Migraine']

export const allergySeverityOptions = ['Mild', 'Moderate', 'Severe', 'Life-threatening']

export const alertSeverityOptions = ['Low', 'Medium', 'High', 'Critical']

export const accommodationOptions = [
  { key: 'interpreter', label: 'Sign Language Interpreter' },
  { key: 'wheelchair', label: 'Wheelchair Mobility Assistance' },
  { key: 'vision', label: 'Visual Impairment Guidance' },
  { key: 'hearing', label: 'Hearing Impaired Support' },
]
