import type { DatasetInspection } from './datasetInspector'

export interface CustomerSummary {
  customer: string
  orders: number
  revenue: number
  validAmountRecords: number
}

export interface PurchaseFrequency {
  orders: number
  customers: number
}

export interface CustomerAnalytics {
  customerColumn: string
  amountColumn?: string
  totalCustomers: number
  repeatCustomers: number
  oneTimeCustomers: number
  missingCustomerRecords: number
  totalCustomerRecords: number
  averageOrdersPerCustomer: number
  topCustomers: CustomerSummary[]
  purchaseFrequency: PurchaseFrequency[]
  dataNote: string
}

const normalizeName = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]/g, '')

const findCustomerColumn = (
  inspection: DatasetInspection,
): string | undefined => {
  const preferredNames = [
    'customer',
    'customername',
    'customerid',
    'client',
    'clientname',
    'buyer',
    'buyername',
    'consumer',
  ]

  for (const preferred of preferredNames) {
    const match = inspection.columns.find(
      (column) => normalizeName(column.name) === preferred,
    )

    if (match) return match.name
  }

  return undefined
}

const findAmountColumn = (
  inspection: DatasetInspection,
): string | undefined => {
  const preferredNames = [
    'amount',
    'revenue',
    'sales',
    'totalamount',
    'ordervalue',
    'transactionamount',
    'transactionvalue',
    'sellingprice',
    'price',
  ]

  for (const preferred of preferredNames) {
    const match = inspection.columns.find(
      (column) =>
        column.type === 'numeric' &&
        normalizeName(column.name) === preferred,
    )

    if (match) return match.name
  }

  return undefined
}

const parseAmount = (
  value: string | undefined,
): number | null => {
  if (value === undefined || value.trim() === '') return null

  const cleaned = value
    .replace(/,/g, '')
    .replace(/₹|rs\.?/gi, '')
    .trim()

  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null
  }

  const amount = Number(cleaned)

  return Number.isFinite(amount) ? amount : null
}

export const generateCustomerAnalytics = (
  inspection: DatasetInspection,
): CustomerAnalytics | null => {
  const customerColumn = findCustomerColumn(inspection)

  if (!customerColumn) return null

  const amountColumn = findAmountColumn(inspection)

  const customers = new Map<
    string,
    {
      customer: string
      orders: number
      revenue: number
      validAmountRecords: number
    }
  >()

  let missingCustomerRecords = 0
  let totalCustomerRecords = 0

  for (const row of inspection.records) {
    const rawCustomer = row[customerColumn]?.trim()

    if (!rawCustomer) {
      missingCustomerRecords++
      continue
    }

    totalCustomerRecords++

    const key = rawCustomer.toLowerCase()

    const existing = customers.get(key) ?? {
      customer: rawCustomer,
      orders: 0,
      revenue: 0,
      validAmountRecords: 0,
    }

    existing.orders++

    if (amountColumn) {
      const amount = parseAmount(row[amountColumn])

      if (amount !== null) {
        existing.revenue += amount
        existing.validAmountRecords++
      }
    }

    customers.set(key, existing)
  }

  const customerList = Array.from(customers.values())

  const totalCustomers = customerList.length

  const repeatCustomers = customerList.filter(
    (customer) => customer.orders > 1,
  ).length

  const oneTimeCustomers = customerList.filter(
    (customer) => customer.orders === 1,
  ).length

  const frequencyMap = new Map<number, number>()

  for (const customer of customerList) {
    frequencyMap.set(
      customer.orders,
      (frequencyMap.get(customer.orders) ?? 0) + 1,
    )
  }

  const purchaseFrequency = Array.from(frequencyMap.entries())
    .map(([orders, customers]) => ({
      orders,
      customers,
    }))
    .sort((a, b) => a.orders - b.orders)
    const invalidAmountRecords = amountColumn
  ? inspection.records.filter(
      (row) => parseAmount(row[amountColumn]) === null,
    ).length
  : 0

const dataNotes: string[] = []

if (missingCustomerRecords > 0) {
  dataNotes.push(
    `${missingCustomerRecords} record(s) with missing customer names were excluded from customer summaries.`,
  )
} else {
  dataNotes.push('No records with missing customer names were found.')
}

if (amountColumn) {
  dataNotes.push(
    `Customer revenue uses valid values from "${amountColumn}" only.`,
  )

  if (invalidAmountRecords > 0) {
    dataNotes.push(
      `${invalidAmountRecords} record(s) with missing or invalid amounts were excluded from customer revenue calculations.`,
    )
  } else {
    dataNotes.push('No missing or invalid amount values were found.')
  }
} else {
  dataNotes.push(
    'No suitable numeric amount column was detected. Customer revenue could not be calculated.',
  )
}
  const topCustomers = [...customerList]
    .sort(
      (a, b) =>
        b.revenue - a.revenue ||
        b.orders - a.orders ||
        a.customer.localeCompare(b.customer),
    )
    .slice(0, 5)

  return {
    customerColumn,
    amountColumn,
    totalCustomers,
    repeatCustomers,
    oneTimeCustomers,
    missingCustomerRecords,
    totalCustomerRecords,
    averageOrdersPerCustomer:
      totalCustomers > 0 ? totalCustomerRecords / totalCustomers : 0,
    topCustomers,
    purchaseFrequency,
    dataNote: dataNotes.join(' '),
  }
}
