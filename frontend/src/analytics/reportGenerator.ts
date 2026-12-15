export interface ReportMetric {
  label: string
  value: string | number
  description?: string
  format?: 'number' | 'currency' | 'percentage' | 'text'
}

export interface ReportChart {
  id: string
  title: string
  description?: string
  type: 'bar' | 'line' | 'donut' | 'pie'
  data: {
    label: string
    value: number
  }[]
}

export interface ReportTable {
  id: string
  title: string
  description?: string
  columns: {
    key: string
    label: string
  }[]
  rows: Record<string, string | number | null>[]
}

export interface ReportInsight {
  title: string
  description: string
  category: 'positive' | 'warning' | 'neutral' | 'opportunity'
}

export interface ReportSection {
  id: string
  title: string
  subtitle?: string
  summary?: string
  metrics?: ReportMetric[]
  charts?: ReportChart[]
  tables?: ReportTable[]
  insights?: ReportInsight[]
  notes?: string[]
}

export interface ConsolidatedReportInput {
  datasetName: string
  totalRecords: number
  totalColumns: number
  qualityScore: number
  executiveSummary: string
  sections: ReportSection[]
  recommendations: string[]
  methodology: string[]
}

export interface ConsolidatedReport {
  reportId: string
  title: string
  version: string
  datasetName: string
  generatedAt: string
  summary: {
    totalRecords: number
    totalColumns: number
    qualityScore: number
    totalSections: number
    totalCharts: number
    totalTables: number
    totalInsights: number
  }
  executiveSummary: string
  sections: ReportSection[]
  recommendations: string[]
  methodology: string[]
}

export const generateConsolidatedReport = (
  input: ConsolidatedReportInput
): ConsolidatedReport => {
  const generatedAt = new Date().toISOString()

  const totalCharts = input.sections.reduce(
    (total, section) => total + (section.charts?.length ?? 0),
    0
  )

  const totalTables = input.sections.reduce(
    (total, section) => total + (section.tables?.length ?? 0),
    0
  )

  const totalInsights = input.sections.reduce(
    (total, section) => total + (section.insights?.length ?? 0),
    0
  )

  return {
    reportId: `DI-${Date.now()}`,
    title: 'DataInsight — Business Analytics Report',
    version: '1.0',
    datasetName: input.datasetName,
    generatedAt,
    summary: {
      totalRecords: input.totalRecords,
      totalColumns: input.totalColumns,
      qualityScore: input.qualityScore,
      totalSections: input.sections.length,
      totalCharts,
      totalTables,
      totalInsights,
    },
    executiveSummary: input.executiveSummary,
    sections: input.sections,
    recommendations: input.recommendations,
    methodology: input.methodology,
  }
}
