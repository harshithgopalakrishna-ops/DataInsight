import type { DatasetInspection } from './datasetInspector'

export interface HealthcareFrequency {
  name: string
  admissions: number
  percentage: number
}

export interface HealthcareDepartmentSummary {
  department: string
  admissions: number
  percentage: number
  charges?: number
}

export interface HealthcareAgeGroup {
  group: string
  patients: number
  percentage: number
}

export interface HealthcareNumericSummary {
  validRecords: number
  average: number
  median: number
  min: number
  max: number
}

export interface HealthcareReadmissionSummary {
  totalRecords: number
  readmitted: number
  notReadmitted: number
  unknownRecords: number
  rate: number
}

export interface HealthcareChargeSummary {
  validRecords: number
  totalCharges: number
  averageCharges: number
  medianCharges: number
  minCharges: number
  maxCharges: number
}

export interface HealthcareTrend {
  month: string
  admissions: number
}

export interface HealthcareAnalytics {
  totalAdmissions: number
  admissionDateColumn?: string
  admissionTrend: HealthcareTrend[]
  departmentColumn?: string
  departmentSummaries: HealthcareDepartmentSummary[]
  diagnosisColumn?: string
  diagnosisSummaries: HealthcareFrequency[]
  admissionTypeSummaries: HealthcareFrequency[]
  ageColumn?: string
  ageSummary?: HealthcareNumericSummary
  ageGroups: HealthcareAgeGroup[]
  lengthOfStayColumn?: string
  lengthOfStaySummary?: HealthcareNumericSummary
  readmissionColumn?: string
  readmissionSummary?: HealthcareReadmissionSummary
  chargeColumn?: string
  chargeSummary?: HealthcareChargeSummary
  departmentCharges: HealthcareDepartmentSummary[]
  notes: string[]
  insights: {
    title: string
    description: string
    category: 'positive' | 'warning' | 'neutral' | 'opportunity'
  }[]
}

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '')

const findColumn = (
  columns: DatasetInspection['columns'],
  candidates: string[],
  pattern?: RegExp,
): string | undefined => {
  const normalizedCandidates = candidates.map(normalize)

  for (const candidate of normalizedCandidates) {
    const match = columns.find(
      column => normalize(column.name) === candidate,
    )

    if (match) return match.name
  }

  if (pattern) {
    const match = columns.find(column => pattern.test(normalize(column.name)))
    return match?.name
  }

  return undefined
}

const getNumber = (value: string | undefined): number | null => {
  if (!value || value.trim() === '') return null

  const parsed = Number(
    value.replace(/[₹$€£,\s]/g, '').replace(/[^\d.-]/g, ''),
  )

  return Number.isFinite(parsed) ? parsed : null
}

const getMedian = (values: number[]): number => {
  if (values.length === 0) return 0

  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle]
}

const summarizeNumbers = (
  values: number[],
): HealthcareNumericSummary | undefined => {
  if (values.length === 0) return undefined

  return {
    validRecords: values.length,
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    median: getMedian(values),
    min: Math.min(...values),
    max: Math.max(...values),
  }
}

const getFrequency = (
  records: Record<string, string>[],
  column: string | undefined,
): HealthcareFrequency[] => {
  if (!column) return []

  const counts = new Map<string, number>()
  let validRecords = 0

  records.forEach(record => {
    const value = record[column]?.trim()

    if (!value) return

    counts.set(value, (counts.get(value) ?? 0) + 1)
    validRecords += 1
  })

  return [...counts.entries()]
    .map(([name, admissions]) => ({
      name,
      admissions,
      percentage:
        validRecords > 0 ? (admissions / validRecords) * 100 : 0,
    }))
    .sort((a, b) => b.admissions - a.admissions)
}

const parseReadmission = (
  value: string | undefined,
): boolean | null => {
  if (!value) return null

  const normalized = normalize(value)

  if (
    ['true', 'yes', 'y', '1', 'readmitted'].includes(normalized)
  ) {
    return true
  }

  if (
    [
      'false',
      'no',
      'n',
      '0',
      'notreadmitted',
      'noreadmission',
    ].includes(normalized)
  ) {
    return false
  }

  return null
}

const parseDate = (value: string | undefined): Date | null => {
  if (!value?.trim()) return null

  const timestamp = Date.parse(value)

  if (Number.isNaN(timestamp)) return null

  return new Date(timestamp)
}

export const generateHealthcareAnalytics = (
  inspection: DatasetInspection,
): HealthcareAnalytics | null => {
  const { records, columns } = inspection

  const admissionDateColumn = findColumn(
    columns,
    [
      'admit_date',
      'admission_date',
      'date_admitted',
      'admission_datetime',
      'visit_date',
    ],
  )

  const departmentColumn = findColumn(
    columns,
    ['department', 'ward', 'unit', 'specialty', 'hospital_department'],
  )

  const diagnosisColumn = findColumn(
    columns,
    ['diagnosis', 'primary_diagnosis', 'condition', 'disease'],
  )

  const ageColumn = findColumn(
    columns,
    ['age', 'patient_age', 'age_years'],
  )

  const lengthOfStayColumn = findColumn(
    columns,
    [
      'length_of_stay',
      'lengthofstay',
      'los',
      'stay_duration',
      'duration_days',
    ],
  )

  const readmissionColumn = findColumn(
    columns,
    [
      'readmitted_30d',
      'readmission_30d',
      'readmitted_within_30_days',
      'readmission_flag',
      'readmitted',
    ],
  )

  const chargeColumn = findColumn(
    columns,
    [
      'total_charges',
      'total_amount',
      'hospital_charges',
      'charges',
      'bill_amount',
      'hospital_cost',
      'treatment_cost',
      'amount',
      'cost',
    ],
  )

  const admissionTypeColumn = findColumn(
    columns,
    ['admission_type', 'visit_type', 'admission_source'],
  )

  const hasHealthcareColumns = [
    admissionDateColumn,
    departmentColumn,
    diagnosisColumn,
    ageColumn,
    lengthOfStayColumn,
    readmissionColumn,
    chargeColumn,
    admissionTypeColumn,
  ].some(Boolean)

  if (!hasHealthcareColumns) return null

  const totalAdmissions = records.length
  const notes: string[] = []
  const insights: HealthcareAnalytics['insights'] = []

  // 1. Admission trends
  const monthlyAdmissions = new Map<string, number>()

  if (admissionDateColumn) {
    records.forEach(record => {
      const date = parseDate(record[admissionDateColumn])

      if (!date) return

      const month = `${date.getFullYear()}-${String(
        date.getMonth() + 1,
      ).padStart(2, '0')}`

      monthlyAdmissions.set(
        month,
        (monthlyAdmissions.get(month) ?? 0) + 1,
      )
    })
  }

  const admissionTrend = [...monthlyAdmissions.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, admissions]) => ({
      month,
      admissions,
    }))

  if (admissionDateColumn) {
    notes.push(
      `${admissionTrend.reduce((sum, item) => sum + item.admissions, 0)} admissions were included in the monthly trend from valid "${admissionDateColumn}" values.`,
    )
  }

  // 2. Department analysis
  const departmentFrequency = getFrequency(records, departmentColumn)

  const departmentSummaries: HealthcareDepartmentSummary[] =
    departmentFrequency.map(item => ({
      department: item.name,
      admissions: item.admissions,
      percentage: item.percentage,
    }))

  // 3. Diagnosis analysis
  const diagnosisSummaries = getFrequency(
    records,
    diagnosisColumn,
  )

  // 4. Admission type analysis
  const admissionTypeSummaries = getFrequency(
    records,
    admissionTypeColumn,
  )

  // 5. Age analysis
  const ageValues = ageColumn
    ? records
        .map(record => getNumber(record[ageColumn]))
        .filter((value): value is number => value !== null && value >= 0)
    : []

  const ageSummary = summarizeNumbers(ageValues)

  const ageGroupDefinitions = [
    { group: '0–17', min: 0, max: 17 },
    { group: '18–35', min: 18, max: 35 },
    { group: '36–50', min: 36, max: 50 },
    { group: '51–65', min: 51, max: 65 },
    { group: '66+', min: 66, max: Infinity },
  ]

  const ageGroups: HealthcareAgeGroup[] = ageGroupDefinitions
    .map(definition => {
      const patients = ageValues.filter(
        age => age >= definition.min && age <= definition.max,
      ).length

      return {
        group: definition.group,
        patients,
        percentage:
          ageValues.length > 0
            ? (patients / ageValues.length) * 100
            : 0,
      }
    })
    .filter(group => group.patients > 0)

  // 6. Length of stay analysis
  const explicitStayValues = lengthOfStayColumn
    ? records
        .map(record => getNumber(record[lengthOfStayColumn]))
        .filter((value): value is number => value !== null && value >= 0)
    : []

  const lengthOfStaySummary = summarizeNumbers(explicitStayValues)

  // 7. Readmission analysis
  let readmissionSummary: HealthcareReadmissionSummary | undefined

  if (readmissionColumn) {
    const readmissionValues = records.map(record =>
      parseReadmission(record[readmissionColumn]),
    )

    const readmitted = readmissionValues.filter(
      value => value === true,
    ).length

    const notReadmitted = readmissionValues.filter(
      value => value === false,
    ).length

    const unknownRecords = readmissionValues.filter(
      value => value === null,
    ).length

    const validRecords = readmitted + notReadmitted

    readmissionSummary = {
      totalRecords: validRecords,
      readmitted,
      notReadmitted,
      unknownRecords,
      rate:
        validRecords > 0 ? (readmitted / validRecords) * 100 : 0,
    }
  }

  // 8. Hospital charges
  const chargeValues = chargeColumn
    ? records
        .map(record => getNumber(record[chargeColumn]))
        .filter((value): value is number => value !== null && value >= 0)
    : []

  const chargeNumbers = summarizeNumbers(chargeValues)

  const chargeSummary: HealthcareChargeSummary | undefined =
    chargeNumbers
      ? {
          validRecords: chargeNumbers.validRecords,
          totalCharges: chargeValues.reduce(
            (sum, value) => sum + value,
            0,
          ),
          averageCharges: chargeNumbers.average,
          medianCharges: chargeNumbers.median,
          minCharges: chargeNumbers.min,
          maxCharges: chargeNumbers.max,
        }
      : undefined

  // 9. Department-wise charges
  const departmentChargeMap = new Map<
    string,
    { admissions: number; charges: number }
  >()

  if (departmentColumn && chargeColumn) {
    records.forEach(record => {
      const department = record[departmentColumn]?.trim()
      const charge = getNumber(record[chargeColumn])

      if (!department || charge === null || charge < 0) return

      const current = departmentChargeMap.get(department) ?? {
        admissions: 0,
        charges: 0,
      }

      current.admissions += 1
      current.charges += charge

      departmentChargeMap.set(department, current)
    })
  }

  const departmentCharges: HealthcareDepartmentSummary[] = [
    ...departmentChargeMap.entries(),
  ]
    .map(([department, values]) => ({
      department,
      admissions: values.admissions,
      percentage:
        chargeSummary && chargeSummary.validRecords > 0
          ? (values.admissions / chargeSummary.validRecords) * 100
          : 0,
      charges: values.charges,
    }))
    .sort((a, b) => (b.charges ?? 0) - (a.charges ?? 0))

  // 10. Data notes
  if (!admissionDateColumn) {
    notes.push('Admission trends were not generated because no admission date column was detected.')
  } else if (admissionTrend.length === 0) {
    notes.push('No valid admission dates were available for trend analysis.')
  }

  if (!departmentColumn) {
    notes.push('Department analysis was unavailable because no department column was detected.')
  }

  if (!diagnosisColumn) {
    notes.push('Diagnosis analysis was unavailable because no diagnosis column was detected.')
  }

  if (!ageColumn) {
    notes.push('Patient age analysis was unavailable because no age column was detected.')
  } else {
    notes.push(`${ageValues.length} valid age records were included in age analysis.`)
  }

  if (!lengthOfStayColumn) {
    notes.push('Length of stay analysis was unavailable because no explicit length-of-stay column was detected.')
  } else if (lengthOfStaySummary) {
    notes.push(
      `${lengthOfStaySummary.validRecords} valid length-of-stay values were included.`,
    )
  }

  if (!readmissionColumn) {
    notes.push('Readmission analysis was unavailable because no readmission indicator column was detected.')
  } else if (readmissionSummary) {
    notes.push(
      `${readmissionSummary.unknownRecords} records had missing or unrecognized readmission values.`,
    )
  }

  if (!chargeColumn) {
    notes.push('Hospital charge analysis was unavailable because no financial charge column was detected.')
  } else {
    notes.push(
      `${chargeValues.length} valid charge values were included. Missing or invalid values were excluded.`,
    )
  }

  // 11. Insights
  if (departmentSummaries.length > 0) {
    const topDepartment = departmentSummaries[0]

    insights.push({
      title: 'Highest admission department',
      description: `${topDepartment.department} recorded ${topDepartment.admissions} admissions (${topDepartment.percentage.toFixed(1)}% of valid department records).`,
      category: 'neutral',
    })
  }

  if (diagnosisSummaries.length > 0) {
    const topDiagnosis = diagnosisSummaries[0]

    insights.push({
      title: 'Most frequent diagnosis',
      description: `${topDiagnosis.name} was recorded in ${topDiagnosis.admissions} admissions.`,
      category: 'neutral',
    })
  }

  if (ageSummary) {
    insights.push({
      title: 'Average patient age',
      description: `The average age across ${ageSummary.validRecords} valid records was ${ageSummary.average.toFixed(1)} years.`,
      category: 'neutral',
    })
  }

  if (lengthOfStaySummary) {
    insights.push({
      title: 'Average length of stay',
      description: `Patients stayed an average of ${lengthOfStaySummary.average.toFixed(1)} days across ${lengthOfStaySummary.validRecords} valid records.`,
      category: 'neutral',
    })
  }

  if (readmissionSummary && readmissionSummary.totalRecords > 0) {
    insights.push({
      title: '30-day readmission rate',
      description: `${readmissionSummary.readmitted} of ${readmissionSummary.totalRecords} valid records were marked as readmitted (${readmissionSummary.rate.toFixed(1)}%).`,
      category: 'neutral',
    })
  }

  if (chargeSummary) {
    insights.push({
      title: 'Total hospital charges',
      description: `Total recorded charges were ${chargeSummary.totalCharges.toFixed(2)} across ${chargeSummary.validRecords} valid records.`,
      category: 'neutral',
    })
  }

  return {
    totalAdmissions,
    admissionDateColumn,
    admissionTrend,
    departmentColumn,
    departmentSummaries,
    diagnosisColumn,
    diagnosisSummaries,
    admissionTypeSummaries,
    ageColumn,
    ageSummary,
    ageGroups,
    lengthOfStayColumn,
    lengthOfStaySummary,
    readmissionColumn,
    readmissionSummary,
    chargeColumn,
    chargeSummary,
    departmentCharges,
    notes,
    insights,
  }
}
