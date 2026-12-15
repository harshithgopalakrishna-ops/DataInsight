import type { DatasetInspection } from './datasetInspector'

export interface SalesDateSummary {
  date: string
  orders: number
  revenue: number
}

export interface SalesAnalytics {
  totalOrders: number
  validAmountRecords: number
  missingAmountRecords: number
  totalRevenue: number
  averageOrderValue: number
  medianOrderValue: number
  minimumOrderValue: number
  maximumOrderValue: number
  amountColumn: string
  dateColumn?: string
  orderIdColumn?: string
  revenueByDate: SalesDateSummary[]
  dataNote: string
}

const normalizeName = (name: string): string => {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

const parseNumber = (value: string | undefined): number | null => {
  if (value === undefined || value.trim() === '') return null

  const cleaned = value
    .replace(/,/g, '')
    .replace(/₹|rs\.?/gi, '')
    .trim()

  if (cleaned === '' || !/^-?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null
  }

  const number = Number(cleaned)
  return Number.isFinite(number) ? number : null
}

const findAmountColumn = (
  inspection: DatasetInspection,
): string | undefined => {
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

  const numericColumns = inspection.columns.filter(
    (column) => column.type === 'numeric',
  )

  for (const preferred of preferredNames) {
    const match = numericColumns.find(
      (column) => normalizeName(column.name) === preferred,
    )

    if (match) return match.name
  }

  // Fallback: identify financial columns by name.
  const financialColumn = numericColumns.find((column) =>
    /amount|revenue|sales|charge|price|cost|profit|value/i.test(
      normalizeName(column.name),
    ),
  )

  return financialColumn?.name
}

const findDateColumn = (
  inspection: DatasetInspection,
): string | undefined => {
  const preferredNames = [
    'orderdate',
    'transactiondate',
    'salesdate',
    'date',
    'createddate',
    'timestamp',
  ]

  const dateColumns = inspection.columns.filter(
    (column) => column.type === 'date',
  )

  for (const preferred of preferredNames) {
    const match = dateColumns.find(
      (column) => normalizeName(column.name) === preferred,
    )

    if (match) return match.name
  }

  return dateColumns[0]?.name
}

const findOrderIdColumn = (
  inspection: DatasetInspection,
): string | undefined => {
  const column = inspection.columns.find((item) => {
    const name = normalizeName(item.name)

    return item.type === 'identifier' &&
      (name.includes('orderid') ||
       name.includes('transactionid') ||
       name.includes('invoiceid'))
  })

  return column?.name
}

const formatDate = (value: string): string | null => {
  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) return null

  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const generateSalesAnalytics = (
  inspection: DatasetInspection,
): SalesAnalytics | null => {
  const amountColumn = findAmountColumn(inspection)

  if (!amountColumn) return null

  const dateColumn = findDateColumn(inspection)
  const orderIdColumn = findOrderIdColumn(inspection)

  const amounts: number[] = []
  const dailySummary = new Map<string, SalesDateSummary>()

  let missingAmountRecords = 0

  for (const row of inspection.records) {
    const amount = parseNumber(row[amountColumn])

    if (amount === null) {
      missingAmountRecords++
      continue
    }

    amounts.push(amount)

    if (dateColumn) {
      const date = formatDate(row[dateColumn] ?? '')

      if (date) {
        const existing = dailySummary.get(date) ?? {
          date,
          orders: 0,
          revenue: 0,
        }

        existing.orders++
        existing.revenue += amount

        dailySummary.set(date, existing)
      }
    }
  }

  if (amounts.length === 0) return null

  const sortedAmounts = [...amounts].sort((a, b) => a - b)

  const totalRevenue = amounts.reduce(
    (total, amount) => total + amount,
    0,
  )

  const middle = Math.floor(sortedAmounts.length / 2)

  const medianOrderValue = sortedAmounts.length % 2 === 0
    ? (sortedAmounts[middle - 1] + sortedAmounts[middle]) / 2
    : sortedAmounts[middle]

  return {
    totalOrders: inspection.rowCount,
    validAmountRecords: amounts.length,
    missingAmountRecords,
    totalRevenue,
    averageOrderValue: totalRevenue / amounts.length,
    medianOrderValue,
    minimumOrderValue: sortedAmounts[0],
    maximumOrderValue: sortedAmounts[sortedAmounts.length - 1],
    amountColumn,
    dateColumn,
    orderIdColumn,
    revenueByDate: Array.from(dailySummary.values())
      .sort((a, b) => a.date.localeCompare(b.date)),
    dataNote: missingAmountRecords > 0
      ? `${missingAmountRecords} record(s) with missing or invalid ${amountColumn} values were excluded from revenue calculations.`
      : 'All records contained valid amount values.',
  }
}
