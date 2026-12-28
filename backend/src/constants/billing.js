export const SERVICE_CHARGE = 350

export const PAYMENT_TERMS_DAYS = 7

export const MAX_ITEM_PRICE = 1000000

export const MAX_ITEM_QTY = 20

export const DEFAULT_CASH_FLOAT = 5000

export const DISCOUNT_RATES = {
  SENIOR: 0.1,
  STAFF: 0.15,
}

export const DISCOUNT_NOTES = {
  SENIOR: 'Senior citizen (10%)',
  STAFF: 'Clinic staff (15%)',
}

export const DISCOUNT_TYPE_TO_DB = {
  none: 'NONE',
  NONE: 'NONE',
  senior: 'SENIOR',
  SENIOR: 'SENIOR',
  staff: 'STAFF',
  STAFF: 'STAFF',
  custom: 'CUSTOM',
  CUSTOM: 'CUSTOM',
}

export const DISCOUNT_TYPE_TO_CLIENT = {
  NONE: 'none',
  SENIOR: 'senior',
  STAFF: 'staff',
  CUSTOM: 'custom',
}

export const INVOICE_ITEM_KIND_TO_DB = {
  consult: 'CONSULT',
  CONSULT: 'CONSULT',
  charge: 'CHARGE',
  CHARGE: 'CHARGE',
  service: 'SERVICE',
  SERVICE: 'SERVICE',
  custom: 'CUSTOM',
  CUSTOM: 'CUSTOM',
}

export const INVOICE_ITEM_KIND_TO_CLIENT = {
  CONSULT: 'consult',
  CHARGE: 'charge',
  SERVICE: 'service',
  CUSTOM: 'custom',
}

export const PAYMENT_METHOD_TO_DB = {
  Cash: 'CASH',
  cash: 'CASH',
  CASH: 'CASH',
  Card: 'CARD',
  card: 'CARD',
  CARD: 'CARD',
  'Online Transfer': 'ONLINE_TRANSFER',
  online_transfer: 'ONLINE_TRANSFER',
  ONLINE_TRANSFER: 'ONLINE_TRANSFER',
  Insurance: 'INSURANCE',
  insurance: 'INSURANCE',
  INSURANCE: 'INSURANCE',
}

export const PAYMENT_METHOD_TO_CLIENT = {
  CASH: 'Cash',
  CARD: 'Card',
  ONLINE_TRANSFER: 'Online Transfer',
  INSURANCE: 'Insurance',
}

export const PAYMENT_METHODS_REQUIRING_REFERENCE = new Set(['CARD', 'ONLINE_TRANSFER', 'INSURANCE'])

export const INVOICE_STATUS_LABELS = ['Paid', 'Partially Paid', 'Unpaid', 'Overdue']
