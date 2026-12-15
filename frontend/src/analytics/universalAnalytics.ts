import type { DatasetInspection } from './datasetInspector'

export interface NumericColumnSummary {
  column: string
  validValues: number
  missingValues: number
  total: number
  average: number
  median: number
  minimum: number
  maximum: number
}

export interface CategoricalValue {
  value: string
  count: number
  percentage: number
}

export interface CategoricalColumnSummary {
  column: string
  totalValues: number
  uniqueValues: number
  missingValues: number
  mostCommonValue: string | null
  topValues: CategoricalValue[]
}

export interface DateColumnSummary {
  column: string
  validDates: number
  missingValues: number
  earliestDate: string | null
  latestDate: string | null
}

export interface UniversalInsight {
  title: string
  description: string
}

export interface UniversalAnalytics {
  totalRecords: number
  totalColumns: number
  numericColumnCount: number
  categoricalColumnCount: number
  dateColumnCount: number
  numericSummaries: NumericColumnSummary[]
  categoricalSummaries: CategoricalColumnSummary[]
  dateSummaries: DateColumnSummary[]
  insights: UniversalInsight[]
  dataNote: string
}

const normalizeColumnName = (column: string) =>
  column.toLowerCase().replace(/[^a-z0-9]/g, '')

const parseNumericValue = (value: string): number | null => {
  const cleaned = value
    .trim()
    .replace(/[₹$€£,\s]/g, '')
    .replace(/%$/, '')

  if (!cleaned) return null

  const parsed = Number(cleaned)

  return Number.isFinite(parsed) ? parsed : null
}

const isDateColumn = (
  column: string,
  values: string[],
): boolean => {
  const name = normalizeColumnName(column)

  // Never classify identifiers as dates.
  if (
    /(^id$|id$|identifier|reference|code|uuid)/.test(name)
  ) {
    return false
  }

  const dateNamePattern =
    /date|time|timestamp|createdat|updatedat|datetime/

  if (dateNamePattern.test(name)) return true

  const nonEmptyValues = values.filter(
    value => value.trim() !== '',
  )

  if (nonEmptyValues.length === 0) return false

  const validDates = nonEmptyValues.filter(value => {
    if (/^\d+(\.\d+)?$/.test(value.trim())) return false

    return !Number.isNaN(Date.parse(value))
  })

  return validDates.length / nonEmptyValues.length >= 0.8
}

const isNumericColumn = (
  column: string,
  values: string[],
): boolean => {
  const name = normalizeColumnName(column)

  // Avoid treating identifiers and phone numbers as measurements.
  if (
    /(^id$|id$|identifier|phone|mobile|zipcode|postalcode|pincode)/.test(
      name,
    )
  ) {
    return false
  }

  const nonEmptyValues = values.filter(
    value => value.trim() !== '',
  )

  if (nonEmptyValues.length === 0) return false

  const validNumbers = nonEmptyValues.filter(
    value => parseNumericValue(value) !== null,
  )

  return validNumbers.length / nonEmptyValues.length >= 0.8
}

const calculateMedian = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)

  const middle = Math.floor(sorted.length / 2)

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2
  }

  return sorted[middle]
}

export const generateUniversalAnalytics = (
  inspection: DatasetInspection,
): UniversalAnalytics => {
  const records = inspection.records

  const columns = records.length > 0
    ? Object.keys(records[0])
    : []

  const numericSummaries: NumericColumnSummary[] = []
  const categoricalSummaries: CategoricalColumnSummary[] = []
  const dateSummaries: DateColumnSummary[] = []

  const insights: UniversalInsight[] = []

  for (const column of columns) {
    const values = records.map(record =>
      String(record[column] ?? '').trim(),
    )

    const nonEmptyValues = values.filter(value => value !== '')
    const missingValues = values.length - nonEmptyValues.length

    if (isDateColumn(column, values)) {
      const validDates = nonEmptyValues
        .map(value => ({
          original: value,
          timestamp: Date.parse(value),
        }))
        .filter(item => Number.isFinite(item.timestamp))
        .sort((a, b) => a.timestamp - b.timestamp)

      dateSummaries.push({
        column,
        validDates: validDates.length,
        missingValues,
        earliestDate: validDates[0]?.original ?? null,
        latestDate:
          validDates[validDates.length - 1]?.original ?? null,
      })

      continue
    }

    if (isNumericColumn(column, values)) {
      const numbers = nonEmptyValues
        .map(parseNumericValue)
        .filter((value): value is number => value !== null)

      const total = numbers.reduce(
        (sum, value) => sum + value,
        0,
      )

      numericSummaries.push({
        column,
        validValues: numbers.length,
        missingValues,
        total,
        average: total / numbers.length,
        median: calculateMedian(numbers),
        minimum: Math.min(...numbers),
        maximum: Math.max(...numbers),
      })

      continue
    }

    const frequency = new Map<string, number>()

    for (const value of nonEmptyValues) {
      const normalized = value.toLowerCase()

      frequency.set(
        normalized,
        (frequency.get(normalized) ?? 0) + 1,
      )
    }

    const topValues = Array.from(frequency.entries())
      .map(([normalizedValue, count]) => {
        const originalValue =
          nonEmptyValues.find(
            value => value.toLowerCase() === normalizedValue,
          ) ?? normalizedValue

        return {
          value: originalValue,
          count,
          percentage:
            nonEmptyValues.length > 0
              ? (count / nonEmptyValues.length) * 100
              : 0,
        }
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    categoricalSummaries.push({
      column,
      totalValues: nonEmptyValues.length,
      uniqueValues: frequency.size,
      missingValues,
      mostCommonValue: topValues[0]?.value ?? null,
      topValues,
    })
  }

  // Generate general dataset insights.

  if (records.length > 0) {
    insights.push({
      title: 'Dataset size',
      description: `The dataset contains ${records.length.toLocaleString('en-IN')} records across ${columns.length} columns.`,
    })
  }

  if (numericSummaries.length > 0) {
    const largestAverage = [...numericSummaries].sort(
      (a, b) => b.average - a.average,
    )[0]

    insights.push({
      title: 'Numeric data detected',
      description: `${numericSummaries.length} numeric columns were identified. The highest column average is in "${largestAverage.column}" (${largestAverage.average.toLocaleString('en-IN', { maximumFractionDigits: 2 })}).`,
    })
  }

 if (categoricalSummaries.length > 0) {
  const identifierPatterns = [
    'id',
    'orderid',
    'customerid',
    'userid',
    'transactionid',
    'recordid',
    'phone',
    'mobile',
    'contact',
    'zipcode',
    'postalcode',
    'pincode',
  ]

  const meaningfulCategoricalColumns = categoricalSummaries.filter(
    (column) => {
      const normalizedName = column.column
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')

      return !identifierPatterns.some(
        (pattern) =>
          normalizedName === pattern ||
          normalizedName.endsWith(pattern),
      )
    },
  )

  const mostMeaningfulCategory = meaningfulCategoricalColumns.reduce(
    (highest, current) =>
      !highest || current.uniqueValues > highest.uniqueValues
        ? current
        : highest,
    undefined as (typeof meaningfulCategoricalColumns)[number] | undefined,
  )

  if (mostMeaningfulCategory) {
    insights.push({
      title: 'Categorical diversity',
      description: `"${mostMeaningfulCategory.column}" has the highest number of distinct values (${mostMeaningfulCategory.uniqueValues}).`,
    })
  }
}

  if (dateSummaries.length > 0) {
    insights.push({
      title: 'Date information detected',
      description: `${dateSummaries.length} date or time columns were identified for potential time-based analysis.`,
    })
  }

  const totalMissingValues = [
    ...numericSummaries,
    ...categoricalSummaries,
    ...dateSummaries,
  ].reduce(
    (sum, summary) => sum + summary.missingValues,
    0,
  )

  if (totalMissingValues > 0) {
    insights.push({
      title: 'Missing data detected',
      description: `${totalMissingValues.toLocaleString('en-IN')} missing values were identified across the analysed columns.`,
    })
  } else if (records.length > 0) {
    insights.push({
      title: 'No missing values detected',
      description: 'All analysed columns contain values for every record.',
    })
  }

  return {
    totalRecords: records.length,
    totalColumns: columns.length,
    numericColumnCount: numericSummaries.length,
    categoricalColumnCount: categoricalSummaries.length,
    dateColumnCount: dateSummaries.length,
    numericSummaries,
    categoricalSummaries,
    dateSummaries,
    insights,
    dataNote:
      'Universal analysis examines all dataset records. Numeric, categorical and date columns are identified automatically using column names and value patterns. Numeric identifiers are excluded from numeric summaries.',
  }
}
