import { useEffect, useState, type ChangeEvent } from 'react'
import './App.css'
import {
  inspectCsvFile,
  type DatasetInspection,
} from './analytics/datasetInspector'
import {
  generateSalesAnalytics,
  type SalesAnalytics,
} from './analytics/salesAnalytics'
import {
  generateCustomerAnalytics,
  type CustomerAnalytics,
} from './analytics/customerAnalytics'
import {
  generateGeographicAnalytics,
  type GeographicAnalytics,
} from './analytics/geographicAnalytics'
import {
  generateStatusAnalytics,
  type StatusAnalytics,
} from './analytics/statusAnalytics'
import {
  generatePaymentAnalytics,
  type PaymentAnalytics,
} from './analytics/paymentAnalytics'
import {
  generateUniversalAnalytics,
  type UniversalAnalytics,
} from './analytics/universalAnalytics'
import {
  generateHealthcareAnalytics,
  type HealthcareAnalytics,
} from './analytics/healthcareAnalytics'
import {
  generateConsolidatedReport,
  type ConsolidatedReport,
  type ReportSection,
} from './analytics/reportGenerator'
import {
  detectCategories,
  type CategoryRecommendation,
  type CategoryId,
} from './analytics/categoryDetector'

type View = 'Overview' | 'My Datasets' | 'Reports' | 'Settings'
const getPieSlicePath = (
  startAngle: number,
  endAngle: number,
  radius: number,
  center: number,
) => {
  const start = {
    x: center + radius * Math.cos(startAngle),
    y: center + radius * Math.sin(startAngle),
  }

  const end = {
    x: center + radius * Math.cos(endAngle),
    y: center + radius * Math.sin(endAngle),
  }

  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0

  return [
    `M ${center} ${center}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    'Z',
  ].join(' ')
}

const reportChartColors = [
  '#7163dc',
  '#4295d1',
  '#26a887',
  '#e5a33c',
  '#e16b78',
  '#8292a8',
  '#9b70c9',
  '#54a6a0',
]
function App() {
  const [activeView, setActiveView] = useState<View>('My Datasets')
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking')
  const [inspection, setInspection] = useState<DatasetInspection | null>(null)
  const [salesAnalytics, setSalesAnalytics] = useState<SalesAnalytics | null>(null)
  const [customerAnalytics, setCustomerAnalytics] =
  useState<CustomerAnalytics | null>(null)
  const [geographicAnalytics, setGeographicAnalytics] =
  useState<GeographicAnalytics | null>(null)
  const [statusAnalytics, setStatusAnalytics] =
  useState<StatusAnalytics | null>(null)
  const [paymentAnalytics, setPaymentAnalytics] =
  useState<PaymentAnalytics | null>(null)
  const [universalAnalytics, setUniversalAnalytics] =
  useState<UniversalAnalytics | null>(null)
  const [healthcareAnalytics, setHealthcareAnalytics] =
  useState<HealthcareAnalytics | null>(null)
  const [generatedReports, setGeneratedReports] = useState<
  ConsolidatedReport[]
>([])
  const [recommendations, setRecommendations] = useState<CategoryRecommendation[]>([])
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>([])
  const [analyseEverything, setAnalyseEverything] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error('API unavailable')
        return response.json()
      })
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'))
  }, [])

  const navigation: View[] = ['My Datasets', 'Reports']

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setInspection(null)
    setError('')

    const extension = file.name.split('.').pop()?.toLowerCase()

    if (extension !== 'csv') {
      setError('Currently, only CSV files are supported. Excel support is planned.')
      return
    }

    if (file.size > 50 * 1024 * 1024) {
      setError('The file is larger than the current 50 MB upload limit.')
      return
    }

    setIsProcessing(true)

    try {
      const result = await inspectCsvFile(file)

      const detectedCategories = detectCategories(result)

      const salesResult = generateSalesAnalytics(result)

      setSalesAnalytics(salesResult)
      const customerResult = generateCustomerAnalytics(result)
      setCustomerAnalytics(customerResult)
      const geographicResult = generateGeographicAnalytics(result)
      setGeographicAnalytics(geographicResult)
      const statusResult = generateStatusAnalytics(result)
      setStatusAnalytics(statusResult)
      const paymentResult = generatePaymentAnalytics(result)
      setPaymentAnalytics(paymentResult)
      const universalResult = generateUniversalAnalytics(result)
      setUniversalAnalytics(universalResult)
      const healthcareResult = generateHealthcareAnalytics(result)
      setHealthcareAnalytics(healthcareResult)
      console.log('Healthcare Analytics Results:', healthcareResult)
      console.log('Universal Analytics Results:', universalResult)
      console.log('Payment Analytics Results:', paymentResult)
      console.log('Status Analytics Results:', statusResult)
      console.log('Geographic Analytics Results:', geographicResult)
      console.log('Customer Analytics Results:', customerResult)
      console.log('Detected categories:', detectedCategories)
      console.log('Sales Analytics Results:', salesResult)
      
      
      setRecommendations(detectedCategories)
      setSelectedCategories(detectedCategories.map((category) => category.id))
      setAnalyseEverything(false)
      setInspection(result)
      
      setActiveView('My Datasets')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect this file.')
    } finally {
      setIsProcessing(false)
    }
  }

  const formatNumber = (value: number) =>
    value.toLocaleString('en-IN', { maximumFractionDigits: 2 })

const handleGenerateReport = () => {
  if (!inspection) return

  const sections: ReportSection[] = []

  // 1. Universal Analytics
  if (universalAnalytics) {
     sections.push({
      id: 'universal',
      title: 'Universal Analytics',
      subtitle: 'Overall statistical and structural analysis',
      summary: `The dataset contains ${universalAnalytics.totalRecords} records and ${universalAnalytics.totalColumns} columns, including ${universalAnalytics.numericColumnCount} numeric, ${universalAnalytics.categoricalColumnCount} categorical and ${universalAnalytics.dateColumnCount} date columns.`,
      metrics: [
        {
          label: 'Total records',
          value: universalAnalytics.totalRecords,
          format: 'number',
        },
        {
          label: 'Total columns',
          value: universalAnalytics.totalColumns,
          format: 'number',
        },
        {
          label: 'Numeric columns',
          value: universalAnalytics.numericColumnCount,
          format: 'number',
        },
        {
          label: 'Categorical columns',
          value: universalAnalytics.categoricalColumnCount,
          format: 'number',
        },
        {
          label: 'Date columns',
          value: universalAnalytics.dateColumnCount,
          format: 'number',
        },
      ],
      tables: [
        {
          id: 'numeric-summary',
          title: 'Numeric Column Summary',
          columns: [
            { key: 'column', label: 'Column' },
            { key: 'valid', label: 'Valid values' },
            { key: 'missing', label: 'Missing' },
            { key: 'total', label: 'Total' },
            { key: 'average', label: 'Average' },
            { key: 'median', label: 'Median' },
            { key: 'minimum', label: 'Minimum' },
            { key: 'maximum', label: 'Maximum' },
          ],
          rows: universalAnalytics.numericSummaries.map((item) => ({
            column: item.column,
            valid: item.validValues,
            missing: item.missingValues,
            total: item.total,
            average: item.average,
            median: item.median,
            minimum: item.minimum,
            maximum: item.maximum,
          })),
        },
        {
          id: 'categorical-summary',
          title: 'Categorical Column Summary',
          columns: [
            { key: 'column', label: 'Column' },
            { key: 'total', label: 'Total values' },
            { key: 'unique', label: 'Unique values' },
            { key: 'missing', label: 'Missing' },
            { key: 'common', label: 'Most common value' },
          ],
          rows: universalAnalytics.categoricalSummaries.map((item) => ({
            column: item.column,
            total: item.totalValues,
            unique: item.uniqueValues,
            missing: item.missingValues,
            common: item.mostCommonValue ?? '—',
          })),
        },
        {
          id: 'date-summary',
          title: 'Date and Time Summary',
          columns: [
            { key: 'column', label: 'Column' },
            { key: 'valid', label: 'Valid dates' },
            { key: 'missing', label: 'Missing' },
            { key: 'earliest', label: 'Earliest date' },
            { key: 'latest', label: 'Latest date' },
          ],
          rows: universalAnalytics.dateSummaries.map((item) => ({
            column: item.column,
            valid: item.validDates,
            missing: item.missingValues,
            earliest: item.earliestDate ?? '—',
            latest: item.latestDate ?? '—',
          })),
        },
      ],
      insights: universalAnalytics.insights.map((item) => ({
        title: item.title,
        description: item.description,
        category: 'neutral',
      })),
      notes: [universalAnalytics.dataNote],
    })
  }

 
  // 2. Sales Analytics
  console.log('Selected categories at report generation:', selectedCategories)
  console.log('Analyse everything at report generation:', analyseEverything)
  if (
    salesAnalytics &&
    (analyseEverything || selectedCategories.includes('sales'))
  ) {
    const salesChartData =
      salesAnalytics.revenueByDate.length > 12
        ? (() => {
            const monthlyRevenue = new Map<string, number>()

            salesAnalytics.revenueByDate.forEach((item) => {
              const monthKey = item.date.slice(0, 7)

              monthlyRevenue.set(
                monthKey,
                (monthlyRevenue.get(monthKey) ?? 0) + item.revenue,
              )
            })

            return Array.from(monthlyRevenue.entries()).map(
              ([monthKey, revenue]) => {
                const [year, month] = monthKey.split('-')
                const monthName = new Date(
                  Number(year),
                  Number(month) - 1,
                  1,
                ).toLocaleString('en-IN', { month: 'short' })

                return {
                  label: `${monthName} ${year}`,
                  value: revenue,
                }
              },
            )
          })()
        : salesAnalytics.revenueByDate.map((item) => ({
            label: item.date,
            value: item.revenue,
          }))

    sections.push({
      id: 'sales',
      title: 'Sales Analytics',
      subtitle: 'Revenue and order performance',
      summary: `The dataset contains ${salesAnalytics.totalOrders} orders and generated ${formatNumber(salesAnalytics.totalRevenue)} in revenue from valid amount values.`,
      metrics: [
        { label: 'Total revenue', value: salesAnalytics.totalRevenue, format: 'currency' },
        { label: 'Total orders', value: salesAnalytics.totalOrders, format: 'number' },
        { label: 'Average order value', value: salesAnalytics.averageOrderValue, format: 'currency' },
        { label: 'Median order value', value: salesAnalytics.medianOrderValue, format: 'currency' },
        { label: 'Minimum order value', value: salesAnalytics.minimumOrderValue, format: 'currency' },
        { label: 'Maximum order value', value: salesAnalytics.maximumOrderValue, format: 'currency' },
      ],
      charts: [
        {
          id: 'revenue-trend',
          title:
            salesAnalytics.revenueByDate.length > 12
              ? 'Monthly Revenue'
              : 'Daily Revenue',
          type: 'line',
          data: salesChartData,
        },
      ],
      tables: [
        {
          id: 'daily-revenue-table',
          title:
            salesAnalytics.revenueByDate.length > 12
              ? 'Monthly Revenue Summary'
              : 'Daily Revenue Details',
          columns: [
            {
              key: 'date',
              label:
                salesAnalytics.revenueByDate.length > 12
                  ? 'Month'
                  : 'Date',
            },
            { key: 'orders', label: 'Valid orders' },
            { key: 'revenue', label: 'Revenue' },
          ],
          rows:
            salesAnalytics.revenueByDate.length > 12
              ? (() => {
                  const monthlyData = new Map<
                    string,
                    { orders: number; revenue: number }
                  >()

                  salesAnalytics.revenueByDate.forEach((item) => {
                    const month = item.date.slice(0, 7)
                    const current = monthlyData.get(month) ?? {
                      orders: 0,
                      revenue: 0,
                    }

                    monthlyData.set(month, {
                      orders: current.orders + item.orders,
                      revenue: current.revenue + item.revenue,
                    })
                  })

                  return Array.from(monthlyData.entries()).map(
                    ([month, values]) => ({
                      date: month,
                      orders: values.orders,
                      revenue: values.revenue,
                    }),
                  )
                })()
              : salesAnalytics.revenueByDate.map((item) => ({
                  date: item.date,
                  orders: item.orders,
                  revenue: item.revenue,
                })),
        },
      ],
      notes: salesAnalytics.dataNote ? [salesAnalytics.dataNote] : [],
    })
  }

  // 3. Customer Analytics
  if (
    customerAnalytics &&
    (analyseEverything || selectedCategories.includes('customers'))
  ) {
    sections.push({
      id: 'customers',
      title: 'Customer Analytics',
      subtitle: 'Customer activity and purchasing behaviour',
      summary: `The dataset contains ${customerAnalytics.totalCustomers} unique customers, including ${customerAnalytics.repeatCustomers} repeat ${customerAnalytics.repeatCustomers === 1 ? 'customer' : 'customers'} and ${customerAnalytics.oneTimeCustomers} one-time ${customerAnalytics.oneTimeCustomers === 1 ? 'customer' : 'customers'}.`,
      metrics: [
        { label: 'Total customers', value: customerAnalytics.totalCustomers, format: 'number' },
        { label: 'Repeat customers', value: customerAnalytics.repeatCustomers, format: 'number' },
        { label: 'One-time customers', value: customerAnalytics.oneTimeCustomers, format: 'number' },
        { label: 'Average orders per customer', value: customerAnalytics.averageOrdersPerCustomer, format: 'number' },
      ],
      charts: [
        {
          id: 'purchase-frequency',
          title: 'Purchase Frequency',
          type: 'bar',
          data: customerAnalytics.purchaseFrequency.map((item) => ({
            label: `${item.orders} ${item.orders === 1 ? 'order' : 'orders'}`,
            value: item.customers,
          })),
        },
      ],
      tables: [
        {
          id: 'top-customers',
          title: 'Top Customers by Revenue',
          columns: [
            { key: 'customer', label: 'Customer' },
            { key: 'orders', label: 'Orders' },
            { key: 'revenue', label: 'Revenue' },
          ],
          rows: customerAnalytics.topCustomers.map((item) => ({
            customer: item.customer,
            orders: item.orders,
            revenue: item.revenue,
          })),
        },
      ],
      notes: customerAnalytics.dataNote ? [customerAnalytics.dataNote] : [],
    })
  }

  
  // 4. Geographic Analytics
  if (
    geographicAnalytics &&
    (analyseEverything || selectedCategories.includes('geography'))
  ) {
    sections.push({
      id: 'geography',
      title: 'Geographic Analytics',
      subtitle: 'Location-wise business performance',
      summary: `The dataset contains records across ${geographicAnalytics.totalLocations} locations. The highest-revenue location is ${geographicAnalytics.topLocation?.location ?? 'not available'}.`,
      metrics: [
        { label: 'Total locations', value: geographicAnalytics.totalLocations, format: 'number' },
        { label: 'Total location records', value: geographicAnalytics.totalRecords, format: 'number' },
        { label: 'Top location', value: geographicAnalytics.topLocation?.location ?? '—', format: 'text' },
        { label: 'Top location revenue', value: geographicAnalytics.topLocation?.revenue ?? 0, format: 'currency' },
      ],
      charts: [
        {
          id: 'location-revenue',
          title: 'Top 10 Locations by Revenue',
          type: 'bar',
          data: [...geographicAnalytics.locationSummaries]
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10)
            .map((item) => ({
              label: item.location,
              value: item.revenue,
            })),
        },
      ],
      tables: [
        {
          id: 'location-performance',
          title: 'Top 10 Location Performance',
          description:
            geographicAnalytics.locationSummaries.length > 10
              ? `Showing the top 10 of ${geographicAnalytics.locationSummaries.length} locations by revenue.`
              : 'Location-wise records and revenue performance.',
          columns: [
            { key: 'location', label: 'Location' },
            { key: 'orders', label: 'Records' },
            { key: 'valid', label: 'Valid amounts' },
            { key: 'revenue', label: 'Revenue' },
          ],
          rows: [...geographicAnalytics.locationSummaries]
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10)
            .map((item) => ({
              location: item.location,
              orders: item.orders,
              valid: item.validAmountRecords,
              revenue: item.revenue,
            })),
        },
      ],
      notes: [geographicAnalytics.dataNote],
    })
  }

  // 5. Status Analytics
  if (
    statusAnalytics &&
    (analyseEverything || selectedCategories.includes('order_status'))
  ) {
    const isHealthcareStatus =
      statusAnalytics.statusColumn
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '') === 'dischargestatus'

    sections.push({
      id: 'status',
      title: isHealthcareStatus
        ? 'Discharge Outcome Analytics'
        : 'Status Analytics',
      subtitle: isHealthcareStatus
        ? 'Healthcare discharge outcome distribution'
        : 'Status distribution and record outcomes',
      summary: `The dataset contains ${statusAnalytics.totalRecords} records across ${statusAnalytics.totalStatuses} distinct statuses. The most common status is ${statusAnalytics.mostCommonStatus?.status ?? 'not available'}.`,
      
      metrics: [
        {
          label: isHealthcareStatus
            ? 'Total discharge records'
            : 'Total records',
          value: statusAnalytics.totalRecords,
          format: 'number' as const,
        },
        {
          label: 'Distinct statuses',
          value: statusAnalytics.totalStatuses,
          format: 'number' as const,
        },
        ...(isHealthcareStatus
          ? [
              {
                label: 'Home discharges',
                value:
                  statusAnalytics.statusSummaries.find(
                    (item) => item.status.toLowerCase() === 'home',
                  )?.records ?? 0,
                format: 'number' as const,
              },
              {
                label: 'Home with care',
                value:
                  statusAnalytics.statusSummaries.find(
                    (item) => item.status.toLowerCase() === 'home with care',
                  )?.records ?? 0,
                format: 'number' as const,
              },
              {
                label: 'Transferred',
                value:
                  statusAnalytics.statusSummaries.find(
                    (item) => item.status.toLowerCase() === 'transferred',
                  )?.records ?? 0,
                format: 'number' as const,
              },
              {
                label: 'Rehabilitation facility',
                value:
                  statusAnalytics.statusSummaries.find(
                    (item) => item.status.toLowerCase() === 'rehab facility',
                  )?.records ?? 0,
                format: 'number' as const,
              },
            ]
          : [
              {
                label: 'Completed records',
                value: statusAnalytics.completedRecords,
                format: 'number' as const,
              },
              {
                label: 'Pending records',
                value: statusAnalytics.pendingRecords,
                format: 'number' as const,
              },
              {
                label: 'Cancelled records',
                value: statusAnalytics.cancelledRecords,
                format: 'number' as const,
              },
            ]),
        {
          label: 'Most common status',
          value: statusAnalytics.mostCommonStatus?.status ?? '—',
          format: 'text' as const,
        },
      ],

      charts: [
        {
          id: 'status-distribution',
          title: isHealthcareStatus
            ? 'Discharge Outcome Distribution'
            : 'Status Distribution',
          type: 'donut',
          data: statusAnalytics.statusSummaries.map((item) => ({
            label: item.status,
            value: item.records,
          })),
        },
      ],
      tables: [
        {
          id: 'status-details',
          title: isHealthcareStatus
            ? 'Discharge Outcome Details'
            : 'Status Distribution Details',
          columns: [
            { key: 'status', label: 'Status' },
            { key: 'records', label: 'Records' },
            { key: 'percentage', label: 'Distribution (%)' },
            ...(statusAnalytics.amountColumn
              ? [
                  {
                    key: 'revenue',
                    label: isHealthcareStatus
                      ? 'Total charges'
                      : 'Revenue',
                  },
                  { key: 'valid', label: 'Valid amounts' },
                ]
              : []),
          ],
          rows: statusAnalytics.statusSummaries.map((item) => ({
            status: item.status,
            records: item.records,
            percentage: item.percentage,
            revenue: item.revenue,
            valid: item.validAmountRecords,
          })),
        },
      ],
      notes: [statusAnalytics.dataNote],
    })
  }

  // 6. Healthcare Analytics
  if (
    healthcareAnalytics &&
    (analyseEverything || selectedCategories.includes('healthcare'))
  ) {
    sections.push({
      id: 'healthcare',
      title: 'Healthcare Analytics',
      subtitle: 'Hospital admissions, patient demographics and operational performance',
      summary: `The dataset contains ${healthcareAnalytics.totalAdmissions} admission records. ${
        healthcareAnalytics.departmentSummaries.length > 0
          ? `${healthcareAnalytics.departmentSummaries.length} departments were identified.`
          : ''
      } ${
        healthcareAnalytics.diagnosisSummaries.length > 0
          ? `${healthcareAnalytics.diagnosisSummaries.length} distinct diagnoses were identified.`
          : ''
      }`,

      metrics: [
        {
          label: 'Total admissions',
          value: healthcareAnalytics.totalAdmissions,
          format: 'number',
        },
        ...(healthcareAnalytics.departmentSummaries.length > 0
          ? [
              {
                label: 'Departments',
                value: healthcareAnalytics.departmentSummaries.length,
                format: 'number' as const,
              },
            ]
          : []),
        ...(healthcareAnalytics.diagnosisSummaries.length > 0
          ? [
              {
                label: 'Distinct diagnoses',
                value: healthcareAnalytics.diagnosisSummaries.length,
                format: 'number' as const,
              },
            ]
          : []),
        ...(healthcareAnalytics.ageSummary
          ? [
              {
                label: 'Average patient age',
                value: healthcareAnalytics.ageSummary.average,
                format: 'number' as const,
              },
            ]
          : []),
        ...(healthcareAnalytics.lengthOfStaySummary
          ? [
              {
                label: 'Average length of stay',
                value: healthcareAnalytics.lengthOfStaySummary.average,
                format: 'number' as const,
              },
              {
                label: 'Median length of stay',
                value: healthcareAnalytics.lengthOfStaySummary.median,
                format: 'number' as const,
              },
            ]
          : []),
        ...(healthcareAnalytics.readmissionSummary
          ? [
              {
                label: '30-day readmissions',
                value: healthcareAnalytics.readmissionSummary.readmitted,
                format: 'number' as const,
              },
              {
                label: 'Readmission rate',
                value: healthcareAnalytics.readmissionSummary.rate,
                format: 'percentage' as const,
              },
            ]
          : []),
        ...(healthcareAnalytics.chargeSummary
          ? [
              {
                label: 'Total hospital charges',
                value: healthcareAnalytics.chargeSummary.totalCharges,
                format: 'currency' as const,
              },
              {
                label: 'Average hospital charges',
                value: healthcareAnalytics.chargeSummary.averageCharges,
                format: 'currency' as const,
              },
            ]
          : []),
      ],

      charts: [
        ...(healthcareAnalytics.admissionTrend.length > 0
          ? [
              {
                id: 'healthcare-admission-trend',
                title: 'Monthly Admission Trends',
                type: 'line' as const,
                data: healthcareAnalytics.admissionTrend.map(item => ({
                  label: item.month,
                  value: item.admissions,
                })),
              },
            ]
          : []),
        ...(healthcareAnalytics.departmentSummaries.length > 0
          ? [
              {
                id: 'healthcare-department-distribution',
                title: 'Admissions by Department',
                type: 'bar' as const,
                data: healthcareAnalytics.departmentSummaries
                  .slice(0, 10)
                  .map(item => ({
                    label: item.department,
                    value: item.admissions,
                  })),
              },
            ]
          : []),
        ...(healthcareAnalytics.diagnosisSummaries.length > 0
          ? [
              {
                id: 'healthcare-diagnosis-distribution',
                title: 'Top Diagnoses',
                type: 'bar' as const,
                data: healthcareAnalytics.diagnosisSummaries
                  .slice(0, 10)
                  .map(item => ({
                    label: item.name,
                    value: item.admissions,
                  })),
              },
            ]
          : []),
        ...(healthcareAnalytics.ageGroups.length > 0
          ? [
              {
                id: 'healthcare-age-distribution',
                title: 'Patient Age Distribution',
                type: 'donut' as const,
                data: healthcareAnalytics.ageGroups.map(item => ({
                  label: item.group,
                  value: item.patients,
                })),
              },
            ]
          : []),
      ],

      tables: [
        ...(healthcareAnalytics.departmentSummaries.length > 0
          ? [
              {
                id: 'healthcare-department-details',
                title: 'Department Admission Details',
                columns: [
                  { key: 'department', label: 'Department' },
                  { key: 'admissions', label: 'Admissions' },
                  { key: 'percentage', label: 'Distribution (%)' },
                ],
                rows: healthcareAnalytics.departmentSummaries.map(item => ({
                  department: item.department,
                  admissions: item.admissions,
                  percentage: item.percentage,
                })),
              },
            ]
          : []),
        ...(healthcareAnalytics.diagnosisSummaries.length > 0
          ? [
              {
                id: 'healthcare-diagnosis-details',
                title: 'Diagnosis Frequency Details',
                columns: [
                  { key: 'diagnosis', label: 'Diagnosis' },
                  { key: 'admissions', label: 'Admissions' },
                  { key: 'percentage', label: 'Distribution (%)' },
                ],
                rows: healthcareAnalytics.diagnosisSummaries
                  .slice(0, 10)
                  .map(item => ({
                    diagnosis: item.name,
                    admissions: item.admissions,
                    percentage: item.percentage,
                  })),
              },
            ]
          : []),
        ...(healthcareAnalytics.ageGroups.length > 0
          ? [
              {
                id: 'healthcare-age-details',
                title: 'Patient Age Group Details',
                columns: [
                  { key: 'ageGroup', label: 'Age group' },
                  { key: 'patients', label: 'Patients' },
                  { key: 'percentage', label: 'Distribution (%)' },
                ],
                rows: healthcareAnalytics.ageGroups.map(item => ({
                  ageGroup: item.group,
                  patients: item.patients,
                  percentage: item.percentage,
                })),
              },
            ]
          : []),
        ...(healthcareAnalytics.departmentCharges.length > 0
          ? [
              {
                id: 'healthcare-department-charges',
                title: 'Hospital Charges by Department',
                columns: [
                  { key: 'department', label: 'Department' },
                  { key: 'admissions', label: 'Valid charge records' },
                  { key: 'charges', label: 'Total charges' },
                ],
                rows: healthcareAnalytics.departmentCharges.map(item => ({
                  department: item.department,
                  admissions: item.admissions,
                  charges: item.charges ?? 0,
                })),
              },
            ]
          : []),
      ],

      insights: healthcareAnalytics.insights,
      notes: healthcareAnalytics.notes,
    })
  }

  // 6. Payment Analytics
  if (
    paymentAnalytics &&
    (analyseEverything || selectedCategories.includes('payments'))
  ) {
    sections.push({
      id: 'payments',
      title: 'Payment Analytics',
      subtitle: 'Transaction methods and payment performance',
      summary: `${paymentAnalytics.successfulPayments} successful, ${paymentAnalytics.failedPayments} failed and ${paymentAnalytics.pendingPayments} pending payments.`,
      metrics: [
        { label: 'Total transactions', value: paymentAnalytics.totalTransactions, format: 'number' },
        { label: 'Payment methods', value: paymentAnalytics.totalPaymentMethods, format: 'number' },
        { label: 'Successful payments', value: paymentAnalytics.successfulPayments, format: 'number' },
        { label: 'Failed payments', value: paymentAnalytics.failedPayments, format: 'number' },
        { label: 'Pending payments', value: paymentAnalytics.pendingPayments, format: 'number' },
        { label: 'Success rate', value: paymentAnalytics.successPercentage, format: 'percentage' },
        { label: 'Failure rate', value: paymentAnalytics.failurePercentage, format: 'percentage' },
        { label: 'Most used method', value: paymentAnalytics.mostUsedPaymentMethod?.method ?? '—', format: 'text' },
      ],
      charts: [
        {
          id: 'payment-methods',
          title: 'Payment Method Distribution',
          type: 'donut',
          data: paymentAnalytics.methodSummaries.map((item) => ({
            label: item.method,
            value: item.transactions,
          })),
        },
        {
          id: 'payment-status',
          title: 'Payment Status Distribution',
          type: 'pie',
          data: paymentAnalytics.statusSummaries.map((item) => ({
            label: item.status,
            value: item.transactions,
          })),
        },
      ],
      tables: [
        {
          id: 'payment-method-details',
          title: 'Payment Method Performance',
          columns: [
            { key: 'method', label: 'Payment method' },
            { key: 'transactions', label: 'Transactions' },
            { key: 'percentage', label: 'Distribution (%)' },
            { key: 'revenue', label: 'Revenue' },
          ],
          rows: paymentAnalytics.methodSummaries.map((item) => ({
            method: item.method,
            transactions: item.transactions,
            percentage: item.percentage,
            revenue: item.revenue,
          })),
        },
        {
          id: 'payment-status-details',
          title: 'Payment Status Details',
          columns: [
            { key: 'status', label: 'Status' },
            { key: 'transactions', label: 'Transactions' },
            { key: 'percentage', label: 'Distribution (%)' },
          ],
          rows: paymentAnalytics.statusSummaries.map((item) => ({
            status: item.status,
            transactions: item.transactions,
            percentage: item.percentage,
          })),
        },
      ],
      notes: [paymentAnalytics.dataNote],
    })
  }

  if (sections.length === 0) {
    setError('Select at least one available analytics category before generating a report.')
    return
  }
   const recommendations: string[] = []

// Customer retention recommendation
if (
  sections.some((section) => section.id === 'customers') &&
  customerAnalytics &&
  customerAnalytics.repeatCustomers < customerAnalytics.oneTimeCustomers
) {
  recommendations.push(
    `Customer retention needs attention: ${customerAnalytics.repeatCustomers} of ${customerAnalytics.totalCustomers} customers are repeat customers, while ${customerAnalytics.oneTimeCustomers} are one-time customers. Consider introducing customer feedback, loyalty initiatives or targeted follow-up campaigns.`,
  )
}

// Pending orders recommendation
if (
  sections.some((section) => section.id === 'status') &&
  statusAnalytics &&
  statusAnalytics.pendingRecords > 0
) {
  recommendations.push(
    `${statusAnalytics.pendingRecords} of ${statusAnalytics.totalRecords} records have pending statuses. Review pending transactions or orders to identify delays and improve completion rates.`,
  )
}

// Cancelled orders recommendation
if (
  sections.some((section) => section.id === 'status') &&
  statusAnalytics &&
  statusAnalytics.cancelledRecords > 0
) {
  recommendations.push(
    `${statusAnalytics.cancelledRecords} records have cancelled or failed statuses. Investigate the reasons behind these outcomes to identify potential operational improvements.`,
  )
}

// Geographic performance recommendation
if (
  sections.some((section) => section.id === 'geography') &&
  geographicAnalytics?.topLocation
) {
  recommendations.push(
    `${geographicAnalytics.topLocation.location} is the highest-revenue location, generating ${geographicAnalytics.topLocation.revenue.toLocaleString('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})}. Examine the factors contributing to its performance to identify practices that may work in other locations.`,
  )
}
  const report = generateConsolidatedReport({
    datasetName: inspection.fileName,
    totalRecords: inspection.rowCount,
    totalColumns: inspection.columnCount,
    qualityScore: inspection.qualityScore,
   executiveSummary: `Analysis of ${formatNumber(inspection.rowCount)} records across ${inspection.columnCount} columns in "${inspection.fileName}". The report includes data-quality profiling and ${sections.length - (universalAnalytics ? 1 : 0)} specialised analytics sections.`,
    sections,
    recommendations,
    methodology: [
      'The dataset was processed locally in the browser.',
      'Universal Analytics provides general numeric, categorical and date-based summaries.',
      'Specialised analytics are included only when selected and available for the dataset.',
      'Financial calculations use valid numeric values from the detected amount or charge columns only.',
      'Missing or invalid values are handled according to each analytics module.',
      'Results depend on automatically detected column names, data types and available records.',
    ],
  })

  setGeneratedReports((current) => [report, ...current])
  setActiveView('Reports')
  setError('')
}


  const navigationClick = (view: View) => {
    setActiveView(view)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">D</div>
          <span>DataInsight</span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item}
              className={`nav-item ${activeView === item ? 'active' : ''}`}
              onClick={() => navigationClick(item)}
            >
              <span className="nav-icon">
                {item === 'Overview' ? '◫' :
                  item === 'My Datasets' ? '▤' :
                    item === 'Reports' ? '▥' : '⚙'}
              </span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <div className="privacy-icon">◇</div>
            <div>
              <strong>Your data matters</strong>
              <p>Privacy-first analytics</p>
            </div>
          </div>

          <div className="user-profile">
            <div className="avatar">H</div>
            <div className="user-details">
              <strong>My Workspace</strong>
              <span>Personal account</span>
            </div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{activeView}</strong>
          </div>

          <div className="topbar-right">
            <div className={`connection-status ${apiStatus}`}>
              <span className="status-dot" />
              {apiStatus === 'checking' ? 'Checking connection' :
                apiStatus === 'online' ? 'System operational' : 'API unavailable'}
            </div>
            <div className="topbar-avatar">H</div>
          </div>
        </header>

        <div className="page-container">
          {activeView === 'Overview' && (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">YOUR ANALYTICS WORKSPACE</div>
                  <h1>Turn your data into <span>decisions.</span></h1>
                  <p className="welcome-description">
                    Upload any dataset. Discover patterns, understand performance,
                    and uncover insights—all in one place.
                  </p>
                </div>
              </section>

              <section className="upload-section">
                <div className="section-heading">
                  <div>
                    <h2>Start analysing</h2>
                    <p>Bring your data. We'll help you understand it.</p>
                  </div>
                  <span className="supported-formats">CSV · Excel planned</span>
                </div>

                <label className="upload-card">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                  />
                  <div className="upload-icon">
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 16V4m0 0L7 9m5-5 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </div>
                  <h3>Upload your CSV dataset</h3>
                  <p>Choose a CSV file from your computer</p>
                  <small>CSV format · Maximum 50 MB</small>
                </label>

                {isProcessing && (
                  <div className="feedback-message">
                    Inspecting your dataset. Please wait...
                  </div>
                )}

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}
              </section>

              <section className="overview-section">
                <div className="section-heading">
                  <div>
                    <h2>Your workspace</h2>
                    <p>Your datasets and generated reports will appear here.</p>
                  </div>
                </div>

                <div className="empty-state">
                  <div className="empty-illustration">
                    <div className="empty-sheet">
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="empty-chart">
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                  <h3>Your workspace is ready</h3>
                  <p>Upload your first CSV file to inspect its structure and data quality.</p>
                  <button
                    className="primary-button"
                    onClick={() =>
                      document.querySelector<HTMLInputElement>('.upload-card input')?.click()
                    }
                  >
                    Upload a dataset <span>→</span>
                  </button>
                </div>
              </section>

              <footer className="page-footer">
                <span>DataInsight <span className="footer-dot">·</span> Built for better decisions</span>
                <span>Privacy-first analytics</span>
              </footer>
            </>
          )}

          {activeView === 'My Datasets' && (
            <section className="dataset-page">
              <div className="eyebrow">YOUR DATA</div>
              <h1>Dataset inspection</h1>
              <p className="page-description">
  Inspect your dataset structure and data quality.
</p>

{inspection && (
  <div className="report-shortcut">
    <div>
      <strong>Ready to view your report?</strong>
      <p>Jump directly to the consolidated report generation section.</p>
    </div>

    <button
      type="button"
      className="primary-button"
      onClick={() => {
        const reportSection = document.getElementById(
          'report-generation-section'
        )

        reportSection?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }}
    >
      View Consolidated Report
    </button>
  </div>
)}
              <section className="upload-section">
  <div className="section-heading">
    <div>
      <h2>Upload a dataset</h2>
      <p>Choose a CSV file to begin your analysis.</p>
    </div>
    <span className="supported-formats">CSV · Excel planned</span>
  </div>

  <label className="upload-card">
    <input
      type="file"
      accept=".csv,text/csv"
      onChange={handleFileChange}
    />
    <div className="upload-icon">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 16V4m0 0L7 9m5-5 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    </div>
    <h3>Upload your CSV dataset</h3>
    <p>Choose a CSV file from your computer</p>
    <small>CSV format · Maximum 50 MB</small>
  </label>

  {isProcessing && (
    <div className="feedback-message">
      Inspecting your dataset. Please wait...
    </div>
  )}

  {error && (
    <div className="error-message" role="alert">
      {error}
    </div>
  )}
</section>

              {!inspection && (
                <div className="simple-empty">
  Upload a CSV file above to inspect its structure, explore analytics, and generate a consolidated report.
</div>
              )}

              {inspection && (
                <>
                <section className="inspection-section">
  <h2>Recommended analytics</h2>
  <p>
    DataInsight identified these categories from your dataset.
    Select the areas you want to analyse.
  </p>

  {recommendations.length === 0 ? (
    <p>No specific business categories detected.
      You can still choose comprehensive analysis.
    </p>
  ) : (
    <div className="category-grid">
      {recommendations.map((category) => (
        <label key={category.id} className="category-card">
          <input
            type="checkbox"
            checked={selectedCategories.includes(category.id)}
            disabled={analyseEverything}
            onChange={(event) => {
              setSelectedCategories((current) =>
                event.target.checked
                  ? [...current, category.id]
                  : current.filter((id) => id !== category.id)
              )
            }}
          />

          <div>
            <strong>{category.title}</strong>
            <p>{category.description}</p>
            <small>
              Confidence: {category.confidence}
            </small>
            <ul>
              {category.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        </label>
      ))}
    </div>
  )}

  <label className="analyse-everything">
    <input
      type="checkbox"
      checked={analyseEverything}
      onChange={(event) => {
        setAnalyseEverything(event.target.checked)
        if (event.target.checked) {
          setSelectedCategories(recommendations.map((item) => item.id))
        }
      }}
    />
    Analyse everything — comprehensive analysis
  </label>

  <p>
    Selected categories: {analyseEverything
      ? 'All available analysis modules'
      : selectedCategories.length}
  </p>
</section>
{universalAnalytics && (
  <section className="inspection-section">
    <h2>Universal Analytics</h2>
    <p>
      A general analysis of your dataset, automatically identifying
      numeric, categorical and date-based information.
    </p>

    {/* Dataset Overview */}
    <div className="metric-grid">
      <div className="metric-card">
        <span>Total records</span>
        <strong>{formatNumber(universalAnalytics.totalRecords)}</strong>
      </div>

      <div className="metric-card">
        <span>Total columns</span>
        <strong>{formatNumber(universalAnalytics.totalColumns)}</strong>
      </div>

      <div className="metric-card">
        <span>Numeric columns</span>
        <strong>{formatNumber(universalAnalytics.numericColumnCount)}</strong>
      </div>

      <div className="metric-card">
        <span>Categorical columns</span>
        <strong>{formatNumber(universalAnalytics.categoricalColumnCount)}</strong>
      </div>

      <div className="metric-card">
        <span>Date columns</span>
        <strong>{formatNumber(universalAnalytics.dateColumnCount)}</strong>
      </div>
    </div>

    {/* Numeric Analysis */}
    {universalAnalytics.numericSummaries.length > 0 && (
      <>
        <h3>Numeric Column Analysis</h3>
        <p>Statistical summaries of detected numeric columns.</p>

        <div className="table-wrapper report-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Column</th>
                <th>Valid values</th>
                <th>Missing</th>
                <th>Total</th>
                <th>Average</th>
                <th>Median</th>
                <th>Minimum</th>
                <th>Maximum</th>
              </tr>
            </thead>

            <tbody>
              {universalAnalytics.numericSummaries.map((item) => (
                <tr key={item.column}>
                  <td>{item.column}</td>
                  <td>{formatNumber(item.validValues)}</td>
                  <td>{formatNumber(item.missingValues)}</td>
                  <td>{formatNumber(item.total)}</td>
                  <td>{formatNumber(item.average)}</td>
                  <td>{formatNumber(item.median)}</td>
                  <td>{formatNumber(item.minimum)}</td>
                  <td>{formatNumber(item.maximum)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )}

    {/* Categorical Analysis */}
    {universalAnalytics.categoricalSummaries.length > 0 && (
      <>
        <h3>Categorical Column Analysis</h3>
        <p>
          Understand distinct values and the most frequently occurring
          categories in your dataset.
        </p>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Column</th>
                <th>Total values</th>
                <th>Unique values</th>
                <th>Missing</th>
                <th>Most common value</th>
              </tr>
            </thead>

            <tbody>
              {universalAnalytics.categoricalSummaries.map((item) => (
                <tr key={item.column}>
                  <td>{item.column}</td>
                  <td>{formatNumber(item.totalValues)}</td>
                  <td>{formatNumber(item.uniqueValues)}</td>
                  <td>{formatNumber(item.missingValues)}</td>
                  <td>{item.mostCommonValue ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Most Frequent Values</h3>

        {universalAnalytics.categoricalSummaries.map((item) => (
          <div key={item.column}>
            <h4>{item.column}</h4>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Value</th>
                    <th>Occurrences</th>
                    <th>Distribution</th>
                  </tr>
                </thead>

                <tbody>
                  {item.topValues.map((value) => (
                    <tr key={value.value}>
                      <td>{value.value}</td>
                      <td>{formatNumber(value.count)}</td>
                      <td>{value.percentage.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </>
    )}

    {/* Date Analysis */}
    {universalAnalytics.dateSummaries.length > 0 && (
      <>
        <h3>Date and Time Analysis</h3>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Column</th>
                <th>Valid dates</th>
                <th>Missing</th>
                <th>Earliest date</th>
                <th>Latest date</th>
              </tr>
            </thead>

            <tbody>
              {universalAnalytics.dateSummaries.map((item) => (
                <tr key={item.column}>
                  <td>{item.column}</td>
                  <td>{formatNumber(item.validDates)}</td>
                  <td>{formatNumber(item.missingValues)}</td>
                  <td>{item.earliestDate ?? '—'}</td>
                  <td>{item.latestDate ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )}

    {/* Automatically Generated Insights */}
    <h3>Universal Insights</h3>

    {universalAnalytics.insights.length > 0 ? (
      <div className="warning-list">
        {universalAnalytics.insights.map((insight, index) => (
          <div key={index} className="warning-item">
            <span>◇</span>
            <div>
              <strong>{insight.title}</strong>
              <p>{insight.description}</p>
            </div>
          </div>
        ))}
      </div>
    ) : (
      <p>No general insights could be generated for this dataset.</p>
    )}

    <div className="warning-item">
      <span>!</span>
      {universalAnalytics.dataNote}
    </div>
  </section>
)}

{salesAnalytics && (
  (analyseEverything || selectedCategories.includes('sales')) && (
    <section className="inspection-section">
      <h2>Sales Analytics</h2>
      <p>
        Revenue and order performance calculated from your complete dataset.
      </p>

      <div className="metric-grid">
        <div className="metric-card">
          <span>Total revenue</span>
          <strong>
            {salesAnalytics.totalRevenue.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
            })}
          </strong>
        </div>

        <div className="metric-card">
          <span>Total orders</span>
          <strong>{formatNumber(salesAnalytics.totalOrders)}</strong>
        </div>

        <div className="metric-card">
          <span>Average order value</span>
          <strong>
            {salesAnalytics.averageOrderValue.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
            })}
          </strong>
        </div>

        <div className="metric-card">
          <span>Median order value</span>
          <strong>
            {salesAnalytics.medianOrderValue.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
            })}
          </strong>
        </div>

        <div className="metric-card">
          <span>Minimum order value</span>
          <strong>
            {salesAnalytics.minimumOrderValue.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
            })}
          </strong>
        </div>

        <div className="metric-card">
          <span>Maximum order value</span>
          <strong>
            {salesAnalytics.maximumOrderValue.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 2,
            })}
          </strong>
        </div>
      </div>

      {salesAnalytics.dataNote && (
        <div className="warning-item">
          <span>!</span>
          {salesAnalytics.dataNote}
        </div>
      )}

      {salesAnalytics.revenueByDate.length > 0 && (
        <>
          <h3>Daily Revenue</h3>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Valid orders</th>
                  <th>Revenue</th>
                </tr>
              </thead>

              <tbody>
                {salesAnalytics.revenueByDate.map((item) => (
                  <tr key={item.date}>
                    <td>{item.date}</td>
                    <td>{formatNumber(item.orders)}</td>
                    <td>
                      {item.revenue.toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR',
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
)}


{customerAnalytics &&
  (analyseEverything || selectedCategories.includes('customers')) && (
    <section className="inspection-section">
      <h2>Customer Analytics</h2>
      <p>
        Understand customer activity, repeat purchases and revenue contribution.
      </p>

      <div className="metric-grid">
        <div className="metric-card">
          <span>Total customers</span>
          <strong>{formatNumber(customerAnalytics.totalCustomers)}</strong>
        </div>

        <div className="metric-card">
          <span>Repeat customers</span>
          <strong>{formatNumber(customerAnalytics.repeatCustomers)}</strong>
        </div>

        <div className="metric-card">
          <span>One-time customers</span>
          <strong>{formatNumber(customerAnalytics.oneTimeCustomers)}</strong>
        </div>

        <div className="metric-card">
          <span>Average orders per customer</span>
          <strong>{formatNumber(customerAnalytics.averageOrdersPerCustomer)}</strong>
        </div>
      </div>

      <h3>Top 5 Customers by Revenue</h3>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Orders</th>
              <th>Revenue</th>
            </tr>
          </thead>

          <tbody>
            {customerAnalytics.topCustomers.map((customer) => (
              <tr key={customer.customer}>
                <td>{customer.customer}</td>
                <td>{formatNumber(customer.orders)}</td>
                <td>
                  {customer.revenue.toLocaleString('en-IN', {
                    style: 'currency',
                    currency: 'INR',
                    maximumFractionDigits: 2,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Purchase Frequency</h3>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Number of orders</th>
              <th>Number of customers</th>
            </tr>
          </thead>

          <tbody>
            {customerAnalytics.purchaseFrequency.map((frequency) => (
              <tr key={frequency.orders}>
                <td>
                  {frequency.orders}{' '}
                  {frequency.orders === 1 ? 'Order' : 'Orders'}
                </td>
                <td>{formatNumber(frequency.customers)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {customerAnalytics.dataNote && (
        <div className="warning-item">
          <span>!</span>
          {customerAnalytics.dataNote}
        </div>
      )}
    </section>
  )}

{geographicAnalytics &&
  (analyseEverything || selectedCategories.includes('geography')) && (
    <section className="inspection-section">
      <h2>Geographic Analytics</h2>
      <p>
        Understand location-wise performance, revenue distribution and business activity.
      </p>

      <div className="metric-grid">
        <div className="metric-card">
          <span>Total locations</span>
          <strong>{formatNumber(geographicAnalytics.totalLocations)}</strong>
        </div>

        <div className="metric-card">
          <span>Total records by location</span>
          <strong>{formatNumber(geographicAnalytics.totalRecords)}</strong>
        </div>

        <div className="metric-card">
          <span>Top-performing location</span>
          <strong>
            {geographicAnalytics.topLocation?.location ?? '—'}
          </strong>
        </div>

        <div className="metric-card">
          <span>Top location revenue</span>
          <strong>
            {geographicAnalytics.topLocation
              ? geographicAnalytics.topLocation.revenue.toLocaleString(
                  'en-IN',
                  {
                    style: 'currency',
                    currency: 'INR',
                    maximumFractionDigits: 2,
                  },
                )
              : '—'}
          </strong>
        </div>
      </div>

      <h3>Location-wise Performance</h3>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Location</th>
              <th>Orders / Records</th>
              <th>Valid amount records</th>
              <th>Revenue</th>
            </tr>
          </thead>

          <tbody>
            {geographicAnalytics.locationSummaries.map((location) => (
              <tr key={location.location}>
                <td>{location.location}</td>
                <td>{formatNumber(location.orders)}</td>
                <td>{formatNumber(location.validAmountRecords)}</td>
                <td>
                  {location.revenue.toLocaleString('en-IN', {
                    style: 'currency',
                    currency: 'INR',
                    maximumFractionDigits: 2,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="warning-item">
        <span>!</span>
        {geographicAnalytics.dataNote}
      </div>
    </section>
  )}

{statusAnalytics &&
  (analyseEverything || selectedCategories.includes('order_status')) && (
    <section className="inspection-section">
      <h2>Status Analytics</h2>
      <p>
        Understand status distribution, completion rates and
        status-wise revenue across your dataset.
      </p>

      <div className="metric-grid">
        <div className="metric-card">
          <span>Total statuses</span>
          <strong>{formatNumber(statusAnalytics.totalStatuses)}</strong>
        </div>

        <div className="metric-card">
          <span>Completed records</span>
          <strong>{formatNumber(statusAnalytics.completedRecords)}</strong>
        </div>

        <div className="metric-card">
          <span>Pending records</span>
          <strong>{formatNumber(statusAnalytics.pendingRecords)}</strong>
        </div>

        <div className="metric-card">
          <span>Cancelled records</span>
          <strong>{formatNumber(statusAnalytics.cancelledRecords)}</strong>
        </div>

        <div className="metric-card">
          <span>Most common status</span>
          <strong>
            {statusAnalytics.mostCommonStatus?.status ?? '—'}
          </strong>
        </div>

        <div className="metric-card">
          <span>Records without status</span>
          <strong>{formatNumber(statusAnalytics.unclassifiedRecords)}</strong>
        </div>
      </div>

      <h3>Status Distribution</h3>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Records</th>
              <th>Distribution</th>
              {statusAnalytics.amountColumn && <th>Revenue</th>}
              {statusAnalytics.amountColumn && <th>Valid amounts</th>}
            </tr>
          </thead>

          <tbody>
            {statusAnalytics.statusSummaries.map((item) => (
              <tr key={item.status}>
                <td>{item.status}</td>
                <td>{formatNumber(item.records)}</td>
                <td>{item.percentage.toFixed(2)}%</td>

                {statusAnalytics.amountColumn && (
                  <td>
                    {item.revenue.toLocaleString('en-IN', {
                      style: 'currency',
                      currency: 'INR',
                      maximumFractionDigits: 2,
                    })}
                  </td>
                )}

                {statusAnalytics.amountColumn && (
                  <td>{formatNumber(item.validAmountRecords)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {statusAnalytics.unclassifiedRecords > 0 && (
        <div className="warning-item">
          <span>!</span>
          {formatNumber(statusAnalytics.unclassifiedRecords)} records
          have missing status values and are excluded from the distribution.
        </div>
      )}

      <div className="warning-item">
        <span>!</span>
        {statusAnalytics.dataNote}
      </div>
    </section>
  )}

{paymentAnalytics &&
  (analyseEverything || selectedCategories.includes('payments')) && (
    <section className="inspection-section">
      <h2>Payment Analytics</h2>
      <p>
        Understand payment methods, transaction performance and
        payment success rates.
      </p>

      <div className="metric-grid">
        <div className="metric-card">
          <span>Total transactions</span>
          <strong>{formatNumber(paymentAnalytics.totalTransactions)}</strong>
        </div>

        <div className="metric-card">
          <span>Payment methods</span>
          <strong>{formatNumber(paymentAnalytics.totalPaymentMethods)}</strong>
        </div>

        <div className="metric-card">
          <span>Successful payments</span>
          <strong>{formatNumber(paymentAnalytics.successfulPayments)}</strong>
        </div>

        <div className="metric-card">
          <span>Failed payments</span>
          <strong>{formatNumber(paymentAnalytics.failedPayments)}</strong>
        </div>

        <div className="metric-card">
          <span>Pending payments</span>
          <strong>{formatNumber(paymentAnalytics.pendingPayments)}</strong>
        </div>

        <div className="metric-card">
          <span>Most used payment method</span>
          <strong>
            {paymentAnalytics.mostUsedPaymentMethod?.method ?? '—'}
          </strong>
        </div>

        <div className="metric-card">
          <span>Payment success rate</span>
          <strong>{paymentAnalytics.successPercentage.toFixed(2)}%</strong>
        </div>

        <div className="metric-card">
          <span>Payment failure rate</span>
          <strong>{paymentAnalytics.failurePercentage.toFixed(2)}%</strong>
        </div>
      </div>

      {paymentAnalytics.methodSummaries.length > 0 && (
        <>
          <h3>Payment Method Performance</h3>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payment method</th>
                  <th>Transactions</th>
                  <th>Distribution</th>
                  {paymentAnalytics.amountColumn && <th>Revenue</th>}
                  {paymentAnalytics.amountColumn && <th>Valid amounts</th>}
                </tr>
              </thead>

              <tbody>
                {paymentAnalytics.methodSummaries.map((item) => (
                  <tr key={item.method}>
                    <td>{item.method}</td>
                    <td>{formatNumber(item.transactions)}</td>
                    <td>{item.percentage.toFixed(2)}%</td>

                    {paymentAnalytics.amountColumn && (
                      <td>
                        {item.revenue.toLocaleString('en-IN', {
                          style: 'currency',
                          currency: 'INR',
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    )}

                    {paymentAnalytics.amountColumn && (
                      <td>{formatNumber(item.validAmountRecords)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {paymentAnalytics.statusSummaries.length > 0 && (
        <>
          <h3>Payment Status Breakdown</h3>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payment status</th>
                  <th>Transactions</th>
                  <th>Distribution</th>
                </tr>
              </thead>

              <tbody>
                {paymentAnalytics.statusSummaries.map((item) => (
                  <tr key={item.status}>
                    <td>{item.status}</td>
                    <td>{formatNumber(item.transactions)}</td>
                    <td>{item.percentage.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="warning-item">
        <span>!</span>
        {paymentAnalytics.dataNote}
      </div>
    </section>
  )}

<section
  className="inspection-section report-generation-section"
  id="report-generation-section"
>
  <h2>Generate Consolidated Report</h2>
  <p>
    Combine your universal analysis and selected analytics
    into one detailed business report.
  </p>

  <div className="metric-grid">
    <div className="metric-card">
      <span>Available report sections</span>
      <strong>
        {[
          universalAnalytics ? 1 : 0,
          analyseEverything || selectedCategories.includes('sales') ? (salesAnalytics ? 1 : 0) : 0,
          analyseEverything || selectedCategories.includes('customers') ? (customerAnalytics ? 1 : 0) : 0,
          analyseEverything || selectedCategories.includes('geography') ? (geographicAnalytics ? 1 : 0) : 0,
          analyseEverything || selectedCategories.includes('order_status') ? (statusAnalytics ? 1 : 0) : 0,
          analyseEverything || selectedCategories.includes('payments') ? (paymentAnalytics ? 1 : 0) : 0,
        ].reduce((total, value) => total + value, 0)}
      </strong>
    </div>
    <div className="metric-card">
      <span>Report format</span>
      <strong>Detailed</strong>
    </div>
  </div>

  <button
    className="primary-button"
    onClick={handleGenerateReport}
  >
    Generate Consolidated Report <span>→</span>
  </button>
</section>






                  <div className="dataset-file-card">
                    <div className="file-symbol">▤</div>
                    <div className="file-information">
                      <strong>{inspection.fileName}</strong>
                      <span>
                        {(inspection.fileSize / 1024).toFixed(1)} KB · Processed locally in your browser
                      </span>
                    </div>
                    <span className="inspection-status">Inspected</span>
                  </div>

                  <div className="metric-grid">
  <div className="metric-card">
    <span>Total rows</span>
    <strong>{formatNumber(inspection.rowCount)}</strong>
  </div>

  <div className="metric-card">
    <span>Total columns</span>
    <strong>{formatNumber(inspection.columnCount)}</strong>
  </div>

  <div className="metric-card">
    <span>Missing values</span>
    <strong>{formatNumber(inspection.totalMissingValues)}</strong>
    <small>{inspection.missingPercentage.toFixed(2)}% of all cells</small>
  </div>

  <div className="metric-card">
    <span>Duplicate rows</span>
    <strong>{formatNumber(inspection.duplicateRows)}</strong>
    <small>{inspection.duplicatePercentage.toFixed(2)}% of records</small>
  </div>

  <div className="metric-card">
    <span>Data quality score</span>
    <strong>{inspection.qualityScore}/100</strong>
    <small>{inspection.qualityLabel}</small>
  </div>

  <div className="metric-card">
    <span>File size</span>
    <strong>{(inspection.fileSize / 1024).toFixed(1)} KB</strong>
    <small>Processed locally</small>
  </div>
</div>

                  <section className="inspection-section">
                    <h2>Column analysis</h2>
                    <p>Detected column types and basic data-quality information.</p>

                    <div className="table-wrapper">
                      <table className="data-table">
  <thead>
    <tr>
      <th>Column</th>
      <th>Detected type</th>
      <th>Missing</th>
      <th>Unique values</th>
      <th>Average</th>
      <th>Median</th>
      <th>Min</th>
      <th>Max</th>
      <th>Top values</th>
    </tr>
  </thead>

  <tbody>
    {inspection.columns.map((column) => (
      <tr key={column.name}>
        <td>{column.name}</td>

        <td>
          <span className="type-tag">{column.type}</span>
        </td>

        <td>
          {formatNumber(column.missingValues)}
          <small>{column.missingPercentage.toFixed(1)}%</small>
        </td>

        <td>{formatNumber(column.uniqueValues)}</td>

        <td>
          {column.numericSummary
            ? formatNumber(column.numericSummary.average)
            : '—'}
        </td>

        <td>
          {column.numericSummary
            ? formatNumber(column.numericSummary.median)
            : '—'}
        </td>

        <td>
          {column.numericSummary
            ? formatNumber(column.numericSummary.min)
            : '—'}
        </td>

        <td>
          {column.numericSummary
            ? formatNumber(column.numericSummary.max)
            : '—'}
        </td>

        <td>
          {column.topValues && column.topValues.length > 0
            ? column.topValues
                .slice(0, 3)
                .map((item) => `${item.value} (${item.count})`)
                .join(', ')
            : '—'}
        </td>
      </tr>
    ))}
  </tbody>
</table>
                    </div>
                  </section>

                  {inspection.warnings.length > 0 && (
                    <section className="inspection-section">
                      <h2>Data quality observations</h2>
                      <div className="warning-list">
                        {inspection.warnings.map((warning, index) => (
                          <div key={index} className="warning-item">
                            <span>!</span>
                            {warning}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="inspection-section">
                    <h2>Data preview</h2>
                    <p>Showing the first {inspection.preview.length} records.</p>

                    <div className="table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            {inspection.columns.map((column) => (
                              <th key={column.name}>{column.name}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {inspection.preview.map((row, index) => (
                            <tr key={index}>
                              {inspection.columns.map((column) => (
                                <td key={column.name}>
                                  {row[column.name] || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <button
                    className="secondary-button"
                    onClick={() => {
                      setInspection(null)
                      setError('')
                      setActiveView('My Datasets')
                    }}
                  >
                    Inspect another dataset
                  </button>
                </>
              )}
            </section>
          )}

          {activeView === 'Reports' && (
  <section className="report-page">
    <div className="eyebrow">YOUR INSIGHTS</div>
    <h1>Analytics Reports</h1>
    <p className="page-description">
      Detailed reports generated from your uploaded datasets.
    </p>

    {generatedReports.length === 0 ? (
      <div className="simple-empty">
        <h3>No reports generated yet</h3>
        <p>
          Upload a dataset, select your analytics categories,
          and generate your first consolidated report.
        </p>
        <button
          className="primary-button"
          onClick={() => setActiveView(inspection ? 'My Datasets' : 'Overview')}
        >
          {inspection ? 'Return to Dataset' : 'Upload a Dataset'} <span>→</span>
        </button>
      </div>
    ) : (
      generatedReports.map((report) => (
        <article className="report-document" key={report.reportId}>
          {/* Report Header */}
          <header className="report-header">
            <div>
              <span className="eyebrow">DATAINSIGHT · BUSINESS INTELLIGENCE</span>
              <h2>{report.title}</h2>
              <p>Consolidated analysis of {report.datasetName}</p>
            </div>
            <span className="report-version">Version {report.version}</span>
          </header>

          <div className="report-meta">
            <span><strong>Report ID:</strong> {report.reportId}</span>
            <span>
              <strong>Generated:</strong>{' '}
              {new Date(report.generatedAt).toLocaleString('en-IN')}
            </span>
            <span><strong>Dataset:</strong> {report.datasetName}</span>
          </div>

          {/* Report Overview */}
          <section className="report-section">
            <h3>Report Overview</h3>

            <div className="metric-grid">
              <div className="metric-card">
                <span>Total records</span>
                <strong>{formatNumber(report.summary.totalRecords)}</strong>
              </div>
              <div className="metric-card">
                <span>Total columns</span>
                <strong>{formatNumber(report.summary.totalColumns)}</strong>
              </div>
              <div className="metric-card">
                <span>Data quality score</span>
                <strong>{report.summary.qualityScore}/100</strong>
              </div>
              <div className="metric-card">
                <span>Report sections</span>
                <strong>{report.summary.totalSections}</strong>
              </div>
              <div className="metric-card">
                <span>Charts</span>
                <strong>{report.summary.totalCharts}</strong>
              </div>
              <div className="metric-card">
                <span>Tables</span>
                <strong>{report.summary.totalTables}</strong>
              </div>
            </div>
          </section>

          {/* Executive Summary */}
          <section className="report-section">
            <h3>1. Executive Summary</h3>
            <p>{report.executiveSummary}</p>
          </section>

          {/* Analytics Sections */}
          {report.sections.map((section, sectionIndex) => (
            <section className="report-section" key={section.id}>
              <div className="report-section-heading">
                <div>
                  <span className="report-section-number">
                    SECTION {sectionIndex + 2}
                  </span>
                  <h3>{section.title}</h3>
                  {section.subtitle && <p>{section.subtitle}</p>}
                </div>
              </div>

              {section.summary && (
                <p className="report-section-summary">{section.summary}</p>
              )}

              {/* Section Metrics */}
              {section.metrics && section.metrics.length > 0 && (
                <div className="metric-grid">
                  {section.metrics.map((metric) => {
                    const displayValue =
                      metric.format === 'currency' && typeof metric.value === 'number'
                        ? metric.value.toLocaleString('en-IN', {
                            style: 'currency',
                            currency: 'INR',
                            maximumFractionDigits: 2,
                          })
                        : metric.format === 'percentage' && typeof metric.value === 'number'
                          ? `${metric.value.toFixed(2)}%`
                          : typeof metric.value === 'number'
                            ? formatNumber(metric.value)
                            : metric.value

                    return (
                      <div className="metric-card" key={metric.label}>
                        <span>{metric.label}</span>
                        <strong>{displayValue}</strong>
                        {metric.description && <small>{metric.description}</small>}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Charts */}
{section.charts?.map((chart) => {
  const chartValues = chart.data.map((item) =>
    Math.max(item.value, 0),
  )

  const maximum = Math.max(...chartValues, 1)
  const total = chartValues.reduce((sum, value) => sum + value, 0)

  const circumference = 2 * Math.PI * 70

  return (
    <div className="report-chart" key={chart.id}>
      <h4>{chart.title}</h4>

      {chart.description && <p>{chart.description}</p>}

      {chart.data.length === 0 ? (
        <p>No chart data available.</p>
      ) : total === 0 ? (
        <p>No positive values available to visualise.</p>
      ) : (
        <>
          
{chart.type === 'bar' && (
  <div className="report-svg-container">
    {chart.data.length > 10 && (
      <p className="report-chart-note">
        Showing the top 10 of {chart.data.length} categories.
        The remaining {chart.data.length - 10} categories
        are included in the detailed report data.
      </p>
    )}
    <svg
      className="report-bar-svg"
      viewBox={`0 0 720 ${Math.max(100, Math.min(chart.data.length, 10) * 42 + 20)}`}
      role="img"
      aria-label={`${chart.title} horizontal bar chart`}
      preserveAspectRatio="xMinYMin meet"
    >
      {[0, 1, 2, 3, 4].map((step) => {
        const x = 180 + step * 100

        return (
          <line
            key={step}
            x1={x}
            y1="8"
            x2={x}
            y2={Math.min(chart.data.length, 10) * 42 + 8}
            stroke="#e9edf4"
            strokeDasharray="4 4"
          />
        )
      })}

      {[...chart.data]
        .sort((a, b) => b.value - a.value)
        .slice(0, 10)
        .map((item, index) => {
          const barHeight = 22
          const y = 12 + index * 42
          const barWidth = (Math.max(item.value, 0) / maximum) * 400

          return (
            <g key={item.label}>
              <text
                x="168"
                y={y + 15}
                textAnchor="end"
                fontSize="12"
                fill="#66748a"
              >
                {item.label.length > 22
                  ? `${item.label.slice(0, 21)}…`
                  : item.label}
              </text>

              <rect
                x="180"
                y={y}
                width={barWidth}
                height={barHeight}
                rx="5"
                fill={reportChartColors[index % reportChartColors.length]}
              >
                <title>
                  {item.label}: {formatNumber(item.value)}
                </title>
              </rect>

              <text
                x={Math.min(180 + barWidth + 8, 690)}
                y={y + 15}
                fontSize="11"
                fill="#203754"
                fontWeight="600"
              >
                {formatNumber(item.value)}
              </text>
            </g>
          )
        })}
    </svg>
  </div>
)}


          
{chart.type === 'line' && (
  <div className="report-svg-container">
    {(() => {
      const visibleIndexes = Array.from(
        { length: Math.min(chart.data.length, 12) },
        (_, index) =>
          chart.data.length <= 12
            ? index
            : Math.round(
                (index * (chart.data.length - 1)) / 11,
              ),
      )

      const visibleData = visibleIndexes.map(
        (index) => chart.data[index],
      )

      const visibleMaximum = Math.max(
        ...visibleData.map((item) => Math.max(item.value, 0)),
        1,
      )

      return (
        <svg
          className="report-line-svg"
          viewBox="0 0 640 300"
          role="img"
          aria-label={`${chart.title} line chart`}
        >
          {[0, 1, 2, 3, 4].map((step) => {
            const y = 230 - step * 48

            return (
              <g key={step}>
                <line
                  x1="48"
                  y1={y}
                  x2="620"
                  y2={y}
                  stroke="#e9edf4"
                  strokeDasharray="4 4"
                />
                <text
                  x="40"
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#8994a7"
                >
                  {formatNumber((visibleMaximum * step) / 4)}
                </text>
              </g>
            )
          })}

          <polyline
            points={visibleData
              .map((item, index) => {
                const x =
                  visibleData.length === 1
                    ? 334
                    : 55 +
                      (index / (visibleData.length - 1)) * 540

                const y =
                  230 -
                  (Math.max(item.value, 0) / visibleMaximum) * 190

                return `${x},${y}`
              })
              .join(' ')}
            fill="none"
            stroke="#7163dc"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {visibleData.map((item, index) => {
            const x =
              visibleData.length === 1
                ? 334
                : 55 +
                  (index / (visibleData.length - 1)) * 540

            const y =
              230 -
              (Math.max(item.value, 0) / visibleMaximum) * 190

            return (
              <g key={item.label}>
                <circle
                  cx={x}
                  cy={y}
                  r="5"
                  fill="#ffffff"
                  stroke="#7163dc"
                  strokeWidth="3"
                >
                  <title>
                    {item.label}: {formatNumber(item.value)}
                  </title>
                </circle>

                <text
                  x={x}
                  y="250"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#66748a"
                >
                  {item.label.length > 10
                    ? `${item.label.slice(0, 9)}…`
                    : item.label}
                </text>
              </g>
            )
          })}
        </svg>
      )
    })()}
  </div>
)}

{chart.type === 'donut' && (
  <div className="report-donut-layout">
    {(() => {
      const sortedData = [...chart.data]
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value)

      const displayData =
        sortedData.length > 7
          ? [
              ...sortedData.slice(0, 6),
              {
                label: 'Other',
                value: sortedData
                  .slice(6)
                  .reduce((sum, item) => sum + item.value, 0),
              },
            ]
          : sortedData

      const displayTotal = displayData.reduce(
        (sum, item) => sum + item.value,
        0,
      )

      let accumulatedValue = 0

      return (
        <>
          <svg
            className="report-donut-svg"
            viewBox="0 0 240 240"
            role="img"
            aria-label={`${chart.title} donut chart`}
          >
            <circle
              cx="120"
              cy="120"
              r="70"
              fill="none"
              stroke="#edf0f7"
              strokeWidth="30"
            />

            {displayData.map((item, index) => {
              const length =
                (item.value / displayTotal) * circumference

              const offset =
                (accumulatedValue / displayTotal) * circumference

              accumulatedValue += item.value

              return (
                <circle
                  key={item.label}
                  cx="120"
                  cy="120"
                  r="70"
                  fill="none"
                  stroke={
                    reportChartColors[
                      index % reportChartColors.length
                    ]
                  }
                  strokeWidth="30"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 120 120)"
                >
                  <title>
                    {item.label}: {formatNumber(item.value)}
                  </title>
                </circle>
              )
            })}

            <text
              x="120"
              y="114"
              textAnchor="middle"
              fontSize="12"
              fill="#8994a7"
            >
              Total
            </text>

            <text
              x="120"
              y="137"
              textAnchor="middle"
              fontSize="19"
              fontWeight="700"
              fill="#203754"
            >
              {formatNumber(displayTotal)}
            </text>
          </svg>

          <div className="report-chart-legend">
            {displayData.map((item, index) => (
              <div className="report-legend-item" key={item.label}>
                <span
                  className="report-legend-color"
                  style={{
                    background:
                      reportChartColors[
                        index % reportChartColors.length
                      ],
                  }}
                />
                <span>{item.label}</span>
                <strong>{formatNumber(item.value)}</strong>
              </div>
            ))}
          </div>
        </>
      )
    })()}
  </div>
)}

{chart.type === 'pie' && (
  <div className="report-pie-layout">
    {(() => {
      const sortedData = [...chart.data]
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value)

      const displayData =
        sortedData.length > 7
          ? [
              ...sortedData.slice(0, 6),
              {
                label: 'Other',
                value: sortedData
                  .slice(6)
                  .reduce((sum, item) => sum + item.value, 0),
              },
            ]
          : sortedData

      const displayTotal = displayData.reduce(
        (sum, item) => sum + item.value,
        0,
      )

      let accumulatedValue = 0

      return (
        <>
          <svg
            className="report-pie-svg"
            viewBox="0 0 240 240"
            role="img"
            aria-label={`${chart.title} pie chart`}
          >
            {displayData.length === 1 ? (
              <circle
                cx="120"
                cy="120"
                r="100"
                fill={reportChartColors[0]}
              />
            ) : (
              displayData.map((item, index) => {
                const startAngle =
                  -Math.PI / 2 +
                  (accumulatedValue / displayTotal) *
                    2 *
                    Math.PI

                accumulatedValue += item.value

                const endAngle =
                  -Math.PI / 2 +
                  (accumulatedValue / displayTotal) *
                    2 *
                    Math.PI

                return (
                  <path
                    key={item.label}
                    d={getPieSlicePath(
                      startAngle,
                      endAngle,
                      100,
                      120,
                    )}
                    fill={
                      reportChartColors[
                        index % reportChartColors.length
                      ]
                    }
                    stroke="#ffffff"
                    strokeWidth="2"
                  >
                    <title>
                      {item.label}: {formatNumber(item.value)}
                    </title>
                  </path>
                )
              })
            )}
          </svg>

          <div className="report-chart-legend">
            {displayData.map((item, index) => (
              <div className="report-legend-item" key={item.label}>
                <span
                  className="report-legend-color"
                  style={{
                    background:
                      reportChartColors[
                        index % reportChartColors.length
                      ],
                  }}
                />
                <span>{item.label}</span>
                <strong>
                  {displayTotal > 0
                    ? `${((item.value / displayTotal) * 100).toFixed(1)}%`
                    : '0%'}
                </strong>
              </div>
            ))}
          </div>
        </>
      )
    })()}
  </div>
)}

      
                <small className="report-chart-note">
            {chart.type === 'line'
              ? 'Trend analysis · Values shown in sequence'
              : 'Distribution · Values shown by category'}
          </small>
        </>
      )}
    </div>
  )
})}

              {/* Tables */}
              {section.tables?.map((table) => (
                <div className="report-table-section" key={table.id}>
                  <h4>{table.title}</h4>
                  {table.description && <p>{table.description}</p>}

                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          {table.columns.map((column) => (
                            <th key={column.key}>{column.label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.length === 0 ? (
                          <tr>
                            <td colSpan={table.columns.length}>
                              No records available.
                            </td>
                          </tr>
                        ) : (
                          table.rows.map((row, rowIndex) => (
                            <tr key={rowIndex}>
                              {table.columns.map((column) => (
                                <td key={column.key}>
                                  {(() => {
  const value = row[column.key]

  if (value === null || value === undefined) {
    return '—'
  }

  if (typeof value === 'number') {
    return formatNumber(value)
  }

  return value
})()}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              {/* Insights */}
              {section.insights && section.insights.length > 0 && (
                <div className="report-insights">
                  <h4>Key Insights</h4>
                  {section.insights.map((insight, index) => (
                    <div className="report-insight-item" key={index}>
                      <strong>{insight.title}</strong>
                      <p>{insight.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Notes */}
              {section.notes && section.notes.length > 0 && (
                <div className="report-notes">
                  <strong>Data Notes</strong>
                  {section.notes.map((note, index) => (
                    <p key={index}>{note}</p>
                  ))}
                </div>
              )}
            </section>
          ))}

          {/* Recommendations */}
          <section className="report-section">
            <h3>Key Findings & Recommendations</h3>
            {report.recommendations.length > 0 ? (
              <ul>
                {report.recommendations.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>
                Automated business recommendations are not yet available.
                Review the analytics findings above before making decisions.
              </p>
            )}
          </section>

          {/* Methodology */}
          <section className="report-section">
            <h3>Methodology & Data Notes</h3>
            <ul>
              {report.methodology.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </section>
          {/* Data Limitations & Interpretation */}
<section className="report-section">
  <h3>Data Limitations & Interpretation</h3>
  <ul>
    <li>
      Findings are based only on the records and columns available in the uploaded dataset.
    </li>
    <li>
      Missing or invalid values are excluded from calculations where applicable and may affect reported totals.
    </li>
    <li>
      Automatically detected columns and analytical categories are heuristic and should be reviewed for accuracy.
    </li>
    <li>
      Recommendations are rule-based suggestions derived from observed data patterns. They do not establish causes or guarantee business outcomes.
    </li>
    <li>
      Results describe the uploaded dataset and should not automatically be treated as representative of the entire business.
    </li>
  </ul>
</section>

          <footer className="report-footer">
            <strong>DataInsight</strong>
            <span>Privacy-first analytics · Report {report.reportId}</span>
          </footer>
        </article>
      ))
    )}

    {generatedReports.length > 0 && (
  <div className="report-actions">
    <button
      className="secondary-button"
      onClick={() => setActiveView('My Datasets')}
    >
      Back to Dataset
    </button>

    <button
      className="primary-button"
      onClick={() => window.print()}
    >
      Download PDF
    </button>
  </div>
    )}
</section>
          )}
    
          {activeView === 'Settings' && (
            <section className="simple-page">
              <div className="eyebrow">PREFERENCES</div>
              <h1>Settings</h1>
              <p>Workspace and application preferences.</p>
              <div className="settings-panel">
                <strong>Backend connection</strong>
                <span>
                  {apiStatus === 'online' ? 'Connected' :
                    apiStatus === 'checking' ? 'Checking...' : 'Disconnected'}
                </span>
                <p>DataInsight API connection status.</p>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
