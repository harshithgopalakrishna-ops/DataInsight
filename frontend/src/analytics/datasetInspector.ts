import Papa from 'papaparse'

export type ColumnType =
  | 'identifier'
  | 'numeric'
  | 'date'
  | 'boolean'
  | 'categorical'
  | 'text'
  | 'empty'

export interface NumericSummary {
  min: number
  max: number
  sum: number
  average: number
  median: number
}

export interface FrequencyItem {
  value: string
  count: number
  percentage: number
}

export interface ColumnProfile {
  name: string
  type: ColumnType
  totalValues: number
  missingValues: number
  missingPercentage: number
  uniqueValues: number
  numericSummary?: NumericSummary
  topValues?: FrequencyItem[]
}

export interface DatasetInspection {
  fileName: string
  fileSize: number
  rowCount: number
  columnCount: number
  duplicateRows: number
  duplicatePercentage: number
  totalMissingValues: number
  missingPercentage: number
  qualityScore: number
  qualityLabel: string
  columns: ColumnProfile[]
  preview: Record<string, string>[]
  records: Record<string, string>[]
  warnings: string[]
}

type DataRow = Record<string, string>

const isMissing = (value: unknown): boolean => {
  return value === null ||
    value === undefined ||
    String(value).trim() === ''
}

const isNumeric = (value: string): boolean => {
  const cleaned = value.trim().replace(/,/g, '')

  return cleaned !== '' &&
    /^-?(?:\d+\.?\d*|\.\d+)$/.test(cleaned) &&
    Number.isFinite(Number(cleaned))
}

const isBoolean = (value: string): boolean => {
  return ['true', 'false', 'yes', 'no']
    .includes(value.trim().toLowerCase())
}

const isDate = (value: string): boolean => {
  const trimmed = value.trim()

  const pattern =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$|^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$|^\d{4}-\d{2}-\d{2}T/

  if (!pattern.test(trimmed)) return false

  const parsed = new Date(trimmed)

  return !Number.isNaN(parsed.getTime())
}

const isIdentifierName = (name: string): boolean => {
  const normalized = name.toLowerCase().replace(/[\s-]/g, '_')

  return /(^id$|_id$|^id_|identifier|^code$|_code$|^sku$|^uuid$|^reference$|_number$)/i
    .test(normalized)
}

const isCategoricalName = (name: string): boolean => {
  return /name|city|country|state|status|category|type|gender|department|region|payment|method|customer|product|brand/i
    .test(name)
}

const getColumnType = (
  name: string,
  values: string[],
): ColumnType => {
  const nonMissing = values.filter((value) => !isMissing(value))

  if (nonMissing.length === 0) return 'empty'

  if (isIdentifierName(name)) return 'identifier'

  if (nonMissing.every(isDate)) return 'date'

  if (nonMissing.every(isBoolean)) return 'boolean'

  if (nonMissing.every(isNumeric)) return 'numeric'

  const uniqueCount = new Set(nonMissing).size
  const uniqueRatio = uniqueCount / nonMissing.length

  const averageLength =
    nonMissing.reduce((total, value) => total + value.length, 0) /
    nonMissing.length

  if (isCategoricalName(name) && averageLength <= 60) {
    return 'categorical'
  }

  if (uniqueCount <= 20 && uniqueRatio <= 0.5) {
    return 'categorical'
  }

  if (averageLength > 60 || uniqueRatio > 0.8) {
    return 'text'
  }

  return 'categorical'
}

const calculateNumericSummary = (
  values: string[],
): NumericSummary | undefined => {
  const numbers = values
    .filter((value) => !isMissing(value))
    .map((value) => Number(value.trim().replace(/,/g, '')))
    .filter(Number.isFinite)
    .sort((a, b) => a - b)

  if (numbers.length === 0) return undefined

  const sum = numbers.reduce((total, value) => total + value, 0)

  const middle = Math.floor(numbers.length / 2)

  const median = numbers.length % 2 === 0
    ? (numbers[middle - 1] + numbers[middle]) / 2
    : numbers[middle]

  return {
    min: numbers[0],
    max: numbers[numbers.length - 1],
    sum,
    average: sum / numbers.length,
    median,
  }
}

const calculateTopValues = (
  values: string[],
): FrequencyItem[] => {
  const counts = new Map<string, number>()

  values
    .filter((value) => !isMissing(value))
    .forEach((value) => {
      const normalized = value.trim()
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1)
    })

  const total = values.filter((value) => !isMissing(value)).length

  return Array.from(counts.entries())
    .map(([value, count]) => ({
      value,
      count,
      percentage: total > 0 ? (count / total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .slice(0, 5)
}

const createColumnProfile = (
  name: string,
  rows: DataRow[],
): ColumnProfile => {
  const values = rows.map((row) => row[name] ?? '')
  const nonMissing = values.filter((value) => !isMissing(value))

  const missingValues = values.length - nonMissing.length
  const type = getColumnType(name, values)

  const profile: ColumnProfile = {
    name,
    type,
    totalValues: rows.length,
    missingValues,
    missingPercentage:
      rows.length > 0 ? (missingValues / rows.length) * 100 : 0,
    uniqueValues: new Set(nonMissing.map((value) => value.trim())).size,
  }

  if (type === 'numeric') {
    profile.numericSummary = calculateNumericSummary(values)
  }

  if (['categorical', 'boolean'].includes(type)) {
    profile.topValues = calculateTopValues(values)
  }

  return profile
}

const countDuplicateRows = (
  rows: DataRow[],
  headers: string[],
): number => {
  const seen = new Set<string>()
  let duplicateCount = 0

  for (const row of rows) {
    const key = JSON.stringify(
      headers.map((header) => row[header] ?? ''),
    )

    if (seen.has(key)) {
      duplicateCount++
    } else {
      seen.add(key)
    }
  }

  return duplicateCount
}

const calculateQualityScore = (
  totalCells: number,
  missingValues: number,
  rowCount: number,
  duplicateRows: number,
): number => {
  if (totalCells === 0 || rowCount === 0) return 0

  const completeness = 1 - missingValues / totalCells
  const duplicatePenalty = 1 - (duplicateRows / rowCount) * 0.5

  return Math.max(
    0,
    Math.round(completeness * duplicatePenalty * 100),
  )
}

const getQualityLabel = (score: number): string => {
  if (score >= 90) return 'Good'
  if (score >= 70) return 'Fair'
  return 'Needs attention'
}

export const inspectCsvFile = (
  file: File,
): Promise<DatasetInspection> => {
  return new Promise((resolve, reject) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      reject(new Error('Only CSV files are currently supported.'))
      return
    }

    if (file.size === 0) {
      reject(new Error('The selected CSV file is empty.'))
      return
    }

    Papa.parse<DataRow>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,

      complete: (results) => {
        const headers = results.meta.fields ?? []

        if (headers.length === 0) {
          reject(new Error('No column headers found.'))
          return
        }

        const duplicateHeaders = headers.filter(
          (header, index) => headers.indexOf(header) !== index,
        )

        if (duplicateHeaders.length > 0) {
          reject(
            new Error('Duplicate column headers detected. Please correct the CSV headers.'),
          )
          return
        }

        const rows = results.data.filter((row) =>
          headers.some((header) => !isMissing(row[header])),
        )

        if (rows.length === 0) {
          reject(new Error('The CSV contains headers but no usable records.'))
          return
        }

        const columns = headers.map((header) =>
          createColumnProfile(header, rows),
        )

        const totalMissingValues = columns.reduce(
          (total, column) => total + column.missingValues,
          0,
        )

        const totalCells = rows.length * headers.length

        const duplicateRows = countDuplicateRows(rows, headers)

        const missingPercentage = totalCells > 0
          ? (totalMissingValues / totalCells) * 100
          : 0

        const duplicatePercentage = rows.length > 0
          ? (duplicateRows / rows.length) * 100
          : 0

        const qualityScore = calculateQualityScore(
          totalCells,
          totalMissingValues,
          rows.length,
          duplicateRows,
        )

        const warnings: string[] = []

        if (results.errors.length > 0) {
          warnings.push(
            `${results.errors.length} CSV parsing issue(s) were detected.`,
          )
        }

        if (totalMissingValues > 0) {
          warnings.push(
            `${totalMissingValues} missing value(s) were found (${missingPercentage.toFixed(2)}% of all cells).`,
          )
        }

        if (duplicateRows > 0) {
          warnings.push(
            `${duplicateRows} exact duplicate row(s) were detected.`,
          )
        }

        resolve({
          fileName: file.name,
          fileSize: file.size,
          rowCount: rows.length,
          columnCount: headers.length,
          duplicateRows,
          duplicatePercentage,
          totalMissingValues,
          missingPercentage,
          qualityScore,
          qualityLabel: getQualityLabel(qualityScore),
          columns,
          preview: rows.slice(0, 10),
          records: rows,
          warnings,
        })
      },

      error: (error) => {
        reject(new Error(`Unable to read CSV file: ${error.message}`))
      },
    })
  })
}
