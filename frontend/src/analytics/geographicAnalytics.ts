import type { DatasetInspection } from './datasetInspector'

export interface LocationSummary {
  location: string
  orders: number
  revenue: number
  validAmountRecords: number
}

export interface GeographicAnalytics {
  locationColumn: string
  amountColumn: string | null
  totalLocations: number
  totalRecords: number
  topLocation: LocationSummary | null
  locationSummaries: LocationSummary[]
  dataNote: string
}

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '')

const findLocationColumn = (
  inspection: DatasetInspection,
): string | null => {
  const preferredNames = [
    'city',
    'location',
    'district',
    'state',
    'region',
    'country',
    'zipcode',
    'postalcode',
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
    'total',
    'price',
    'value',
    'profit',
    'cost',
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

export const generateGeographicAnalytics = (
  inspection: DatasetInspection,
): GeographicAnalytics | null => {
  const locationColumn = findLocationColumn(inspection)

  if (!locationColumn) return null

  const amountColumn = findAmountColumn(inspection)

  const locationMap = new Map<string, LocationSummary>()

  for (const row of inspection.records) {
    const rawLocation = row[locationColumn]?.trim()

    if (!rawLocation) continue

    const locationKey = rawLocation.toLowerCase()

    const existing = locationMap.get(locationKey) ?? {
      location: rawLocation,
      orders: 0,
      revenue: 0,
      validAmountRecords: 0,
    }

    existing.orders += 1

    if (amountColumn) {
      const amount = parseAmount(row[amountColumn])

      if (amount !== null) {
        existing.revenue += amount
        existing.validAmountRecords += 1
      }
    }

    locationMap.set(locationKey, existing)
  }

  const locationSummaries = Array.from(locationMap.values())
    .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)

  const topLocation = locationSummaries[0] ?? null

  const missingLocationRecords = inspection.records.filter(
  (row) => !row[locationColumn]?.trim(),
).length

const invalidAmountRecords = amountColumn
  ? inspection.records.filter(
      (row) => parseAmount(row[amountColumn]) === null,
    ).length
  : 0

const dataNotes: string[] = []

if (amountColumn) {
  dataNotes.push(
    `Revenue calculations use valid values from "${amountColumn}" only.`,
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
    'No suitable numeric financial column was found. Location summaries show record counts only.',
  )
}

if (missingLocationRecords > 0) {
  dataNotes.push(
    `${missingLocationRecords} record(s) with missing locations were excluded from geographic summaries.`,
  )
} else {
  dataNotes.push('No records with missing locations were found.')
}

const dataNote = dataNotes.join(' ')

  return {
    locationColumn,
    amountColumn,
    totalLocations: locationSummaries.length,
    totalRecords: locationSummaries.reduce(
      (total, location) => total + location.orders,
      0,
    ),
    topLocation,
    locationSummaries,
    dataNote,
  }
}
