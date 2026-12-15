import type { DatasetInspection } from './datasetInspector'

export interface PaymentMethodSummary {
  method: string
  transactions: number
  percentage: number
  revenue: number
  validAmountRecords: number
}

export interface PaymentStatusSummary {
  status: string
  transactions: number
  percentage: number
}

export interface PaymentAnalytics {
  paymentMethodColumn: string | null
  paymentStatusColumn: string | null
  amountColumn: string | null
  totalTransactions: number
  totalPaymentMethods: number
  totalPaymentStatuses: number
  successfulPayments: number
  failedPayments: number
  pendingPayments: number
  successPercentage: number
  failurePercentage: number
  mostUsedPaymentMethod: PaymentMethodSummary | null
  methodSummaries: PaymentMethodSummary[]
  statusSummaries: PaymentStatusSummary[]
  dataNote: string
}

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '')

const findColumn = (
  inspection: DatasetInspection,
  preferredNames: string[],
): string | null => {
  for (const preferred of preferredNames) {
    const column = inspection.columns.find(
      (item) => normalize(item.name) === preferred,
    )

    if (column) return column.name
  }

  return null
}

const findAmountColumn = (
  inspection: DatasetInspection,
): string | null => {
  const preferredNames = [
    'amount',
    'paymentamount',
    'transactionamount',
    'revenue',
    'total',
    'price',
    'value',
  ]

  for (const preferred of preferredNames) {
    const column = inspection.columns.find(
      (item) =>
        normalize(item.name) === preferred &&
        item.type === 'numeric',
    )

    if (column) return column.name
  }

  return null
}

const parseAmount = (value: string | undefined): number | null => {
  if (!value || !value.trim()) return null

  const cleaned = value.replace(/[₹$€£,\s]/g, '')
  const amount = Number(cleaned)

  return Number.isFinite(amount) ? amount : null
}

const classifyPaymentStatus = (status: string): string => {
  const normalized = normalize(status)

  if (
    /^(success|successful|completed|complete|paid|approved)$/.test(
      normalized,
    )
  ) {
    return 'successful'
  }

  if (
    /^(failed|failure|declined|rejected|unsuccessful)$/.test(
      normalized,
    )
  ) {
    return 'failed'
  }

  if (
    /^(pending|processing|awaiting|initiated|inprogress)$/.test(
      normalized,
    )
  ) {
    return 'pending'
  }

  return 'other'
}

export const generatePaymentAnalytics = (
  inspection: DatasetInspection,
): PaymentAnalytics | null => {
  const paymentMethodColumn = findColumn(inspection, [
    'paymentmethod',
    'paymentmode',
    'paymenttype',
    'method',
    'mode',
  ])

  const paymentStatusColumn = findColumn(inspection, [
    'paymentstatus',
    'transactionstatus',
    'paymentresult',
  ])

  const amountColumn = findAmountColumn(inspection)

  if (!paymentMethodColumn && !paymentStatusColumn) {
    return null
  }

  const methodMap = new Map<string, PaymentMethodSummary>()
  const statusMap = new Map<string, PaymentStatusSummary>()

  let successfulPayments = 0
  let failedPayments = 0
  let pendingPayments = 0
  let totalTransactions = 0

  for (const row of inspection.records) {
    const rawMethod = paymentMethodColumn
      ? row[paymentMethodColumn]?.trim()
      : ''

    const rawStatus = paymentStatusColumn
      ? row[paymentStatusColumn]?.trim()
      : ''

    if (!rawMethod && !rawStatus) continue

    totalTransactions += 1

    if (rawMethod) {
      const key = rawMethod.toLowerCase()

      const existing = methodMap.get(key) ?? {
        method: rawMethod,
        transactions: 0,
        percentage: 0,
        revenue: 0,
        validAmountRecords: 0,
      }

      existing.transactions += 1

      if (amountColumn) {
        const amount = parseAmount(row[amountColumn])

        if (amount !== null) {
          existing.revenue += amount
          existing.validAmountRecords += 1
        }
      }

      methodMap.set(key, existing)
    }

    if (rawStatus) {
      const key = rawStatus.toLowerCase()

      const existing = statusMap.get(key) ?? {
        status: rawStatus,
        transactions: 0,
        percentage: 0,
      }

      existing.transactions += 1
      statusMap.set(key, existing)

      const category = classifyPaymentStatus(rawStatus)

      if (category === 'successful') successfulPayments += 1
      if (category === 'failed') failedPayments += 1
      if (category === 'pending') pendingPayments += 1
    }
  }

  const methodSummaries = Array.from(methodMap.values())
    .map((item) => ({
      ...item,
      percentage:
        totalTransactions > 0
          ? (item.transactions / totalTransactions) * 100
          : 0,
    }))
    .sort((a, b) => b.transactions - a.transactions)

  const totalPaymentStatusRecords = Array.from(statusMap.values())
    .reduce((total, item) => total + item.transactions, 0)

  const statusSummaries = Array.from(statusMap.values())
    .map((item) => ({
      ...item,
      percentage:
        totalPaymentStatusRecords > 0
          ? (item.transactions / totalPaymentStatusRecords) * 100
          : 0,
    }))
    .sort((a, b) => b.transactions - a.transactions)

  const mostUsedPaymentMethod = methodSummaries[0] ?? null

  const successPercentage =
    totalPaymentStatusRecords > 0
      ? (successfulPayments / totalPaymentStatusRecords) * 100
      : 0

  const failurePercentage =
    totalPaymentStatusRecords > 0
      ? (failedPayments / totalPaymentStatusRecords) * 100
      : 0

  const dataNote = amountColumn
    ? 'Payment revenue uses valid amount values only. Records without payment method or payment status are excluded from their respective summaries.'
    : 'No suitable numeric financial column was found. Payment analysis shows transaction counts only.'

  return {
    paymentMethodColumn,
    paymentStatusColumn,
    amountColumn,
    totalTransactions,
    totalPaymentMethods: methodSummaries.length,
    totalPaymentStatuses: statusSummaries.length,
    successfulPayments,
    failedPayments,
    pendingPayments,
    successPercentage,
    failurePercentage,
    mostUsedPaymentMethod,
    methodSummaries,
    statusSummaries,
    dataNote,
  }
}
