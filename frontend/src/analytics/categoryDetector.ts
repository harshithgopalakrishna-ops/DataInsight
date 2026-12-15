import type { DatasetInspection } from './datasetInspector'

export type CategoryId =
  | 'sales'
  | 'customers'
  | 'geography'
  | 'order_status'
  | 'payments'
  | 'hr'
  | 'healthcare'
  | 'logistics'

export type ConfidenceLevel = 'High' | 'Medium'

export interface CategoryRecommendation {
  id: CategoryId
  title: string
  description: string
  confidence: ConfidenceLevel
  reasons: string[]
}

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '')

const matches = (columns: string[], pattern: RegExp): string[] =>
  columns.filter((column) => pattern.test(normalize(column)))

export const detectCategories = (
  inspection: DatasetInspection,
): CategoryRecommendation[] => {
  const columns = inspection.columns.map((column) => column.name)

  const numericColumns = inspection.columns
    .filter((column) => column.type === 'numeric')
    .map((column) => column.name)

  const recommendations: CategoryRecommendation[] = []
    // Identify healthcare datasets before checking other categories.
  const healthcareColumns = matches(
    columns,
    /patient|admission|discharge|diagnosis|hospital|ward|bed|treatment/,
  )

  const isHealthcareDataset = healthcareColumns.length > 0

  // SALES ANALYTICS
  const amountColumns = matches(
    columns,
    /amount|revenue|sales|price|total|subtotal|value|profit|cost/,
  )

  const orderColumns = matches(
    columns,
    /orderid|orderno|transactionid|invoiceid/,
  )

  const dateColumns = inspection.columns
    .filter((column) => column.type === 'date')
    .map((column) => column.name)

    if (
    !isHealthcareDataset &&
    amountColumns.length > 0 &&
    (orderColumns.length > 0 || dateColumns.length > 0)
  ) {
    recommendations.push({
      id: 'sales',
      title: 'Sales Analytics',
      description: 'Explore revenue, transaction values and sales trends.',
      confidence: 'High',
      reasons: [
        `Detected financial columns: ${amountColumns.join(', ')}`,
        orderColumns.length > 0
          ? `Detected transaction identifiers: ${orderColumns.join(', ')}`
          : `Detected date columns: ${dateColumns.join(', ')}`,
      ],
    })
  }

  // CUSTOMER ANALYTICS
  const customerColumns = matches(
    columns,
    /customer|client|buyer|consumer/,
  )

  if (customerColumns.length > 0) {
    recommendations.push({
      id: 'customers',
      title: 'Customer Analytics',
      description: 'Understand customer distribution and repeat activity.',
      confidence: 'High',
      reasons: [
        `Detected customer-related columns: ${customerColumns.join(', ')}`,
      ],
    })
  }

  // GEOGRAPHIC ANALYTICS
  const geographyColumns = matches(
    columns,
    /city|country|state|region|location|district|zipcode|postalcode/,
  )

  if (geographyColumns.length > 0) {
    recommendations.push({
      id: 'geography',
      title: 'Geographic Analysis',
      description: 'Compare records and performance across locations.',
      confidence: 'High',
      reasons: [
        `Detected geographic columns: ${geographyColumns.join(', ')}`,
      ],
    })
  }

  // ORDER AND STATUS ANALYTICS
  const statusColumns = matches(
    columns,
    /status|orderstatus|delivery_status|fulfillment/,
  )

  if (statusColumns.length > 0) {
    recommendations.push({
      id: 'order_status',
      title: 'Status Analysis',
      description: 'Examine completed, pending, cancelled and other statuses.',
      confidence: 'High',
      reasons: [
        `Detected status-related columns: ${statusColumns.join(', ')}`,
      ],
    })
  }

  // PAYMENT ANALYTICS
  const paymentColumns = matches(
    columns,
    /payment|method|paymentmode|paymentstatus|transactiontype/,
  )

  if (paymentColumns.length > 0) {
    recommendations.push({
      id: 'payments',
      title: 'Payment Analytics',
      description: 'Explore payment methods, transactions and payment outcomes.',
      confidence: 'High',
      reasons: [
        `Detected payment-related columns: ${paymentColumns.join(', ')}`,
      ],
    })
  }

  // HUMAN RESOURCES ANALYTICS
  const hrColumns = matches(
    columns,
     /employee|staff|designation|salary|attendance|attrition|performance/,
  )

  if (hrColumns.length > 0) {
    recommendations.push({
      id: 'hr',
      title: 'HR Analytics',
      description: 'Explore workforce, attendance and employee performance.',
      confidence: 'High',
      reasons: [
        `Detected HR-related columns: ${hrColumns.join(', ')}`,
      ],
    })
  }

  // HEALTHCARE ANALYTICS
  
  if (healthcareColumns.length > 0) {
    recommendations.push({
      id: 'healthcare',
      title: 'Healthcare Analytics',
      description: 'Explore patient records, admissions and healthcare operations.',
      confidence: 'High',
      reasons: [
        `Detected healthcare-related columns: ${healthcareColumns.join(', ')}`,
      ],
    })
  }

  // LOGISTICS ANALYTICS
  const logisticsColumns = matches(
    columns,
    /delivery|shipment|shipping|distance|warehouse|dispatch|transport|tracking/,
  )

  if (logisticsColumns.length > 0) {
    recommendations.push({
      id: 'logistics',
      title: 'Logistics Analytics',
      description: 'Explore delivery operations, shipment activity and logistics.',
      confidence: 'High',
      reasons: [
        `Detected logistics-related columns: ${logisticsColumns.join(', ')}`,
      ],
    })
  }

  // Numeric-only fallback: identify a possible operational dataset.
  if (
    recommendations.length === 0 &&
    numericColumns.length > 0
  ) {
    recommendations.push({
      id: 'sales',
      title: 'General Numeric Analysis',
      description: 'Explore numerical distributions and summary statistics.',
      confidence: 'Medium',
      reasons: [
        `Detected numeric columns: ${numericColumns.join(', ')}`,
        'No specific business category could be confidently identified.',
      ],
    })
  }

  return recommendations
}
