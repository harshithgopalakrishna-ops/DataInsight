
import type { DatasetInspection } from './datasetInspector'

export interface StatusSummary {
  status: string
  records: number
  percentage: number
  revenue: number
  validAmountRecords: number
}

export interface StatusAnalytics {
  statusColumn: string
  amountColumn: string | null
  totalRecords: number
  classifiedRecords: number
  unclassifiedRecords: number
  totalStatuses: number
  mostCommonStatus: StatusSummary | null
  completedRecords: number
  pendingRecords: number
  cancelledRecords: number
  statusSummaries: StatusSummary[]
  dataNote: string
}

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '')

const findStatusColumn = (
  inspection: DatasetInspection,
): string | null => {
  const preferredNames = [
  'status',
  'orderstatus',
  'deliverystatus',
  'paymentstatus',
  'fulfillmentstatus',
  'dischargestatus',
  'admissionstatus',
  'patientstatus',
  'state',
]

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
  'revenue',
  'sales',
  'totalamount',
  'totalcharges',
  'totalcost',
  'totalprice',
  'totalrevenue',
  'ordervalue',
  'transactionamount',
  'transactionvalue',
  'sellingprice',
  'unitprice',
  'price',
  'charges',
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


const classifyStatus = (
  status: string,
  statusColumn: string,
): string => {
  const normalized = normalize(status)
  const normalizedColumn = normalize(statusColumn)

  // Discharge destinations are outcomes, not workflow states.
  if (normalizedColumn === 'dischargestatus') {
    return 'outcome'
  }

  if (
    /^(delivered|completed|complete|success|successful|paid|approved|fulfilled)$/.test(
      normalized,
    )
  ) {
    return 'completed'
  }

  if (
    /^(pending|processing|inprogress|intransit|awaiting|underobservation|admitted)$/.test(
      normalized,
    )
  ) {
    return 'pending'
  }

  if (
    /^(cancelled|canceled|failed|rejected|declined|returned|expired)$/.test(
      normalized,
    )
  ) {
    return 'cancelled'
  }

  return 'other'
}


export const generateStatusAnalytics = (
  inspection: DatasetInspection,
): StatusAnalytics | null => {
  const statusColumn = findStatusColumn(inspection)

  if (!statusColumn) return null

  const amountColumn = findAmountColumn(inspection)

  const statusMap = new Map<string, StatusSummary>()

  let unclassifiedRecords = 0
  let completedRecords = 0
  let pendingRecords = 0
  let cancelledRecords = 0

  for (const row of inspection.records) {
    const rawStatus = row[statusColumn]?.trim()

    if (!rawStatus) {
      unclassifiedRecords += 1
      continue
    }

    const statusKey = rawStatus.toLowerCase()

    const existing = statusMap.get(statusKey) ?? {
      status: rawStatus,
      records: 0,
      percentage: 0,
      revenue: 0,
      validAmountRecords: 0,
    }

    existing.records += 1

    if (amountColumn) {
      const amount = parseAmount(row[amountColumn])

      if (amount !== null) {
        existing.revenue += amount
        existing.validAmountRecords += 1
      }
    }

    statusMap.set(statusKey, existing)

    const category = classifyStatus(rawStatus, statusColumn)

    if (category === 'completed') completedRecords += 1
    if (category === 'pending') pendingRecords += 1
    if (category === 'cancelled') cancelledRecords += 1
  }

  const totalRecords = inspection.records.length
  const classifiedRecords = totalRecords - unclassifiedRecords

  const statusSummaries = Array.from(statusMap.values())
    .map((item) => ({
      ...item,
      percentage:
        classifiedRecords > 0
          ? (item.records / classifiedRecords) * 100
          : 0,
    }))
    .sort((a, b) => b.records - a.records)

  const mostCommonStatus = statusSummaries[0] ?? null
    const missingStatusRecords = unclassifiedRecords

  const invalidAmountRecords = amountColumn
    ? inspection.records.filter(
        (row) => parseAmount(row[amountColumn]) === null,
      ).length
    : 0

  const dataNotes: string[] = []

  if (missingStatusRecords > 0) {
    dataNotes.push(
      `${missingStatusRecords} record(s) with missing status values were excluded from status summaries.`,
    )
  } else {
    dataNotes.push('No records with missing status values were found.')
  }

  if (amountColumn) {
    dataNotes.push(
  normalize(statusColumn) === 'dischargestatus'
    ? `Discharge-wise charges use valid values from "${amountColumn}" only.`
    : `Status-wise revenue uses valid values from "${amountColumn}" only.`,
)

    if (invalidAmountRecords > 0) {
      dataNotes.push(
        `${invalidAmountRecords} record(s) with missing or invalid amounts were excluded from revenue calculations.`,
      )
    } else {
      dataNotes.push('No missing or invalid amount values were found.')
    }
  } else {
    dataNotes.push(
      'No suitable numeric financial column was found. Status analysis shows record counts only.',
    )
  }

  const dataNote = dataNotes.join(' ')
  return {
    statusColumn,
    amountColumn,
    totalRecords,
    classifiedRecords,
    unclassifiedRecords,
    totalStatuses: statusSummaries.length,
    mostCommonStatus,
    completedRecords,
    pendingRecords,
    cancelledRecords,
    statusSummaries,
    dataNote,
  }
}
