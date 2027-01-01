import { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Plus, CheckCircle2, Clock, Check, Receipt, Paperclip,
  ArrowDownLeft, ArrowUpRight, FileDown, Percent, TrendingUp
} from 'lucide-react'
import { Button, Modal, Segmented, Select, Space, Tag } from 'antd'
import type { ColumnDef } from '@tanstack/react-table'
import type { EChartsOption } from 'echarts'
import {
  AppCard, AppChart, AppFileDrawer, AppKpiCard, AppPageHeader, AppStatusBadge, AppTable, MasterOptionSelect, Money,
  confirmAction, notifyError, notifySuccess, useCurrency, useTheme
} from '../../design-system'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { BuyerInvoiceItem, PaymentItem } from '../../types/erp'
import {
  BackendFinanceLedgerReport,
  BackendMarketingProject,
  BackendProductionOrder,
  FinanceLedgerProjectRow,
  FinanceLedgerTransactionRow,
  financeApi,
  marketingApi,
  productionApi
} from '../../services/api'
import { exportFinancePeriodReportPdf } from '../../shared/utils/pdfExport'

const EXPENSE_CATEGORIES = [
  'Sample Cost',
  'Production Material',
  'Logistics & Shipment',
  'VAT / Tax',
  'Employee Salary',
  'Utility Bills',
  'Other Expense'
]

const INCOME_CATEGORIES = [
  'Buyer Payment',
  'Sample Fee Income',
  'Other Income'
]

const STAGES = [
  { value: 'SAMPLE', label: 'Sample Stage' },
  { value: 'BULK_PRODUCTION', label: 'Bulk Production' },
  { value: 'SHIPMENT', label: 'Shipment / Logistics' },
  { value: 'GENERAL', label: 'General / Overhead' }
]

const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' }
]

export default function FinanceModule() {
  const { can, currentUser } = useAuth()
  const { tokens } = useTheme()
  const { activeCurrency, currencies, convert, formatMoney } = useCurrency()
  const { buyers, suppliers, departments, masterOptions } = useRelationalDb()

  const dynamicIncomeCategories = useMemo(() => {
    const list = masterOptions.filter(o => o.optionType === 'INCOME_CATEGORY').map(o => o.name)
    return list.length > 0 ? list : INCOME_CATEGORIES
  }, [masterOptions])

  const dynamicExpenseCategories = useMemo(() => {
    const list = masterOptions.filter(o => o.optionType === 'EXPENSE_CATEGORY').map(o => o.name)
    return list.length > 0 ? list : EXPENSE_CATEGORIES
  }, [masterOptions])

  const now = new Date()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'ledger' | 'invoices' | 'supplier' | 'salary' | 'buyer' | 'other'>('dashboard')
  const [invoices, setInvoices] = useState<BuyerInvoiceItem[]>([])
  const [payments, setPayments] = useState<PaymentItem[]>([])
  const [projects, setProjects] = useState<BackendMarketingProject[]>([])
  const [productionOrders, setProductionOrders] = useState<BackendProductionOrder[]>([])
  const [ledgerReport, setLedgerReport] = useState<BackendFinanceLedgerReport | null>(null)
  const [ledgerLoading, setLedgerLoading] = useState(false)

  // Period & Ledger Filters
  const [periodType, setPeriodType] = useState<'MONTHLY' | 'YEARLY' | 'ALL'>('MONTHLY')
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1)
  const [flowFilter, setFlowFilter] = useState<string>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [projectFilter, setProjectFilter] = useState<number | undefined>(undefined)
  const [poFilter, setPoFilter] = useState<number | undefined>(undefined)
  const [pendingFlowFilter, setPendingFlowFilter] = useState<string>('ALL')
  const [pendingCatFilter, setPendingCatFilter] = useState<string>('ALL')
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>('ALL')
  const [voucherStatusFilter, setVoucherStatusFilter] = useState<string>('ALL')

  const [modalOpen, setModalOpen] = useState(false)
  const [fileDrawer, setFileDrawer] = useState<{ entityType: string; entityId: string; title: string } | null>(null)

  const yearOptions = useMemo(() => {
    const y = now.getFullYear()
    return [y - 2, y - 1, y, y + 1].map(yr => ({ value: yr, label: String(yr) }))
  }, [])

  const loadLedger = useCallback(() => {
    setLedgerLoading(true)
    financeApi.getLedgerReport({
      periodType,
      year: selectedYear,
      month: periodType === 'MONTHLY' ? selectedMonth : undefined,
      flowDirection: flowFilter,
      expenseCategory: categoryFilter,
      projectId: projectFilter,
      productionOrderId: poFilter,
      targetCurrency: activeCurrency.code
    })
      .then(data => setLedgerReport(data))
      .catch(() => setLedgerReport(null))
      .finally(() => setLedgerLoading(false))
  }, [periodType, selectedYear, selectedMonth, flowFilter, categoryFilter, projectFilter, poFilter, activeCurrency.code])

  const loadData = useCallback(() => {
    financeApi.getInvoices().then(data => {
      setInvoices((data || []).map(inv => ({
        id: `INV-${inv.id}`,
        invoiceNo: inv.invoiceNo,
        buyer: inv.buyerName,
        poNumber: inv.poNumber || '',
        invoiceDate: inv.invoiceDate,
        paymentTerms: inv.paymentTerms,
        totalAmount: inv.totalAmount,
        currency: (inv.currency as any) || activeCurrency.code,
        paidAmount: inv.paidAmount,
        balanceDue: inv.balanceDue,
        dueDate: inv.dueDate,
        status: inv.status as any
      } as BuyerInvoiceItem)))
    }).catch(() => setInvoices([]))

    financeApi.getVouchers().then(data => {
      const mapped: PaymentItem[] = (data || []).map(v => ({
        id: `PAY-${v.id}`,
        voucherNo: v.voucherNo,
        category: v.type as any,
        partyName: v.partyName,
        voucherType: v.type as any,
        paymentType: (v.flowDirection === 'IN' || v.type === 'Buyer Payment' ? 'Receipt (Inflow)' : 'Payment (Outflow)'),
        subCategory: (v.expenseCategory || v.subCategory) as any,
        amount: v.amount,
        currency: (v.currency as any) || activeCurrency.code,
        paymentMethod: v.paymentMethod as any,
        paymentDate: v.paymentDate,
        referenceNo: v.referenceNo,
        status: v.status as any,
        approvedBy: v.approvedByName,
        notes: v.notes
      }))
      setPayments(mapped)
    }).catch(() => setPayments([]))

    loadLedger()
  }, [activeCurrency.code, loadLedger])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    marketingApi.getProjects().then(d => setProjects(d || [])).catch(() => setProjects([]))
    productionApi.getOrders().then(d => setProductionOrders(d || [])).catch(() => setProductionOrders([]))
  }, [])

  const handleApproveVoucher = async (rawId: number, voucherNo: string, amountVal: number, currencyCode: string, partyName: string, method: string) => {
    const ok = await confirmAction(
      `Approve & Realize Voucher ${voucherNo}?`,
      `Confirm posting ${formatMoney(amountVal, currencyCode || activeCurrency.code)} for ${partyName} (${method}).`,
      'Approve & Realize'
    )
    if (!ok) return
    try {
      await financeApi.approveVoucher(rawId, currentUser?.displayName || 'Finance Approver')
      notifySuccess(`Voucher ${voucherNo} approved & realized`)
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to approve voucher')
    }
  }

  // Relational Voucher Creation State
  const [flowDirection, setFlowDirection] = useState<'IN' | 'OUT'>('OUT')
  const [expenseCategory, setExpenseCategory] = useState<string>('Production Material')
  const [stage, setStage] = useState<string>('BULK_PRODUCTION')
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined)
  const [selectedPoId, setSelectedPoId] = useState<number | undefined>(undefined)
  const [selectedSupplierId, setSelectedSupplierId] = useState<number>(suppliers[0]?.id || 1)
  const [selectedBuyerId, setSelectedBuyerId] = useState<number>(buyers[0]?.id || 1)
  const [selectedDeptId, setSelectedDeptId] = useState<number>(departments[0]?.id || 1)
  const [selectedInvoiceNo, setSelectedInvoiceNo] = useState<string>('')
  const [expenseTitle, setExpenseTitle] = useState('')
  const [entryCurrency, setEntryCurrency] = useState<string>(activeCurrency.code)
  const [subtotalAmount, setSubtotalAmount] = useState<number>(1000)
  const [vatPercent, setVatPercent] = useState<number>(0)
  const [paymentDate, setPaymentDate] = useState<string>(now.toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState<'Bank Transfer / BEFTN' | 'Letter of Credit (L/C)' | 'Cheque' | 'Cash'>('Bank Transfer / BEFTN')
  const [refNo, setRefNo] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    setEntryCurrency(activeCurrency.code)
  }, [activeCurrency.code])

  const openVoucherModal = (defaultFlow: 'IN' | 'OUT', defaultCategory: string, defaultStage = 'GENERAL') => {
    setFlowDirection(defaultFlow)
    setExpenseCategory(defaultCategory)
    setStage(defaultStage)
    setEntryCurrency(activeCurrency.code)
    setVatPercent(defaultCategory === 'VAT / Tax' ? 15 : 0)
    setModalOpen(true)
  }

  const computedVatAmount = useMemo(() => {
    const sub = Number(subtotalAmount || 0)
    const pct = Number(vatPercent || 0)
    return Number(((sub * pct) / 100).toFixed(2))
  }, [subtotalAmount, vatPercent])

  const computedTotalAmount = useMemo(() => {
    return Number((Number(subtotalAmount || 0) + computedVatAmount).toFixed(2))
  }, [subtotalAmount, computedVatAmount])

  const supplierPayments = useMemo(() => payments.filter(p => p.category === 'Supplier Payment'), [payments])
  const salaryPayments = useMemo(() => payments.filter(p => p.category === 'Salary'), [payments])
  const buyerReceipts = useMemo(() => payments.filter(p => p.category === 'Buyer Payment'), [payments])
  const otherExpenses = useMemo(() => payments.filter(p => p.category === 'Other'), [payments])

  const filteredInvoices = useMemo(
    () => invoiceStatusFilter === 'ALL' ? invoices : invoices.filter(i => i.status === invoiceStatusFilter),
    [invoices, invoiceStatusFilter]
  )

  const filterByStatus = useCallback((list: PaymentItem[]) => {
    if (voucherStatusFilter === 'ALL') return list
    if (voucherStatusFilter === 'APPROVED') return list.filter(p => p.status === 'Approved' || p.status === 'Disbursed / Realized')
    return list.filter(p => p.status !== 'Approved' && p.status !== 'Disbursed / Realized')
  }, [voucherStatusFilter])

  const pendingColumns = useMemo<ColumnDef<FinanceLedgerTransactionRow, unknown>[]>(() => [
    { accessorKey: 'paymentDate', header: 'Date' },
    { accessorKey: 'voucherNo', header: 'Voucher', cell: ({ row }) => <b>{row.original.voucherNo}</b> },
    {
      accessorKey: 'flowDirection',
      header: 'Flow',
      cell: ({ row }) => (
        <Tag color={row.original.flowDirection === 'IN' ? 'green' : 'red'}>
          {row.original.flowDirection === 'IN' ? 'IN (Income)' : 'OUT (Expense)'}
        </Tag>
      ),
    },
    { accessorKey: 'expenseCategory', header: 'Category' },
    { accessorKey: 'partyName', header: 'Party' },
    {
      accessorKey: 'convertedAmount',
      header: `Amount (${activeCurrency.code})`,
      cell: ({ row }) => <b>{formatMoney(row.original.convertedAmount, activeCurrency.code)}</b>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <AppStatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) => {
        const tx = row.original
        return can.approve('/finance/payments') ? (
          <Button
            size="small"
            type="primary"
            icon={<Check size={12} />}
            onClick={() => handleApproveVoucher(tx.id, tx.voucherNo, tx.amount, tx.currency, tx.partyName, tx.paymentMethod)}
          >
            Approve
          </Button>
        ) : null
      },
    },
  ], [activeCurrency.code, can, formatMoney])

  const projectPnlColumns = useMemo<ColumnDef<FinanceLedgerProjectRow, unknown>[]>(() => [
    {
      accessorKey: 'projectNo',
      header: 'Project',
      cell: ({ row }) => (
        <div>
          <b>{row.original.projectNo}</b>
          <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>{row.original.projectName}</div>
        </div>
      ),
    },
    { accessorKey: 'poNumber', header: 'Prod. Order', cell: ({ row }) => <b>{row.original.poNumber}</b> },
    {
      accessorKey: 'income',
      header: 'Buyer Income (IN)',
      cell: ({ row }) => <span style={{ color: tokens.colors.success, fontWeight: 600 }}>+{formatMoney(row.original.income, activeCurrency.code)}</span>,
    },
    { accessorKey: 'sampleCost', header: 'Sample Cost', cell: ({ row }) => formatMoney(row.original.sampleCost, activeCurrency.code) },
    { accessorKey: 'materialCost', header: 'Prod. Material', cell: ({ row }) => formatMoney(row.original.materialCost, activeCurrency.code) },
    { accessorKey: 'logisticsCost', header: 'Logistics', cell: ({ row }) => formatMoney(row.original.logisticsCost, activeCurrency.code) },
    { accessorKey: 'vatTaxCost', header: 'VAT / Tax', cell: ({ row }) => formatMoney(row.original.vatTaxCost, activeCurrency.code) },
    {
      accessorKey: 'totalExpense',
      header: 'Total Expense',
      cell: ({ row }) => <span style={{ color: tokens.colors.danger }}>-{formatMoney(row.original.totalExpense, activeCurrency.code)}</span>,
    },
    {
      accessorKey: 'netProfit',
      header: 'Net Profit',
      cell: ({ row }) => (
        <b style={{ color: row.original.netProfit >= 0 ? tokens.colors.success : tokens.colors.danger }}>
          {formatMoney(row.original.netProfit, activeCurrency.code)}
        </b>
      ),
    },
  ], [activeCurrency.code, formatMoney, tokens.colors])

  const ledgerColumns = useMemo<ColumnDef<FinanceLedgerTransactionRow, unknown>[]>(() => [
    { accessorKey: 'paymentDate', header: 'Date' },
    { accessorKey: 'voucherNo', header: 'Voucher', cell: ({ row }) => <b>{row.original.voucherNo}</b> },
    {
      accessorKey: 'flowDirection',
      header: 'Flow',
      cell: ({ row }) => (
        <Tag color={row.original.flowDirection === 'IN' ? 'green' : 'red'}>
          {row.original.flowDirection === 'IN' ? 'IN' : 'OUT'}
        </Tag>
      ),
    },
    {
      accessorKey: 'expenseCategory',
      header: 'Category & Stage',
      cell: ({ row }) => (
        <div>
          <b>{row.original.expenseCategory}</b>
          <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>{row.original.stage}</div>
        </div>
      ),
    },
    {
      accessorKey: 'projectNo',
      header: 'Project / PO',
      cell: ({ row }) => (
        <div>
          <b>{row.original.projectNo || '-'}</b>
          <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>{row.original.poNumber ? `PO: ${row.original.poNumber}` : 'General'}</div>
        </div>
      ),
    },
    {
      accessorKey: 'partyName',
      header: 'Party & Notes',
      cell: ({ row }) => (
        <div>
          <b>{row.original.partyName}</b>
          <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>{row.original.notes || row.original.paymentMethod}</div>
        </div>
      ),
    },
    { accessorKey: 'convertedSubtotal', header: 'Subtotal', cell: ({ row }) => formatMoney(row.original.convertedSubtotal, activeCurrency.code) },
    { accessorKey: 'convertedVat', header: 'VAT / Tax', cell: ({ row }) => formatMoney(row.original.convertedVat, activeCurrency.code) },
    {
      accessorKey: 'convertedAmount',
      header: `Total (${activeCurrency.code})`,
      cell: ({ row }) => {
        const tx = row.original
        return (
          <div>
            <b style={{ color: tx.flowDirection === 'IN' ? tokens.colors.success : tokens.colors.danger }}>
              {tx.flowDirection === 'IN' ? '+' : '-'}{formatMoney(tx.convertedAmount, activeCurrency.code)}
            </b>
            {tx.currency && tx.currency !== activeCurrency.code && (
              <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>
                Orig: {tx.currency} {Number(tx.amount).toLocaleString()}
              </div>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const tx = row.original
        return (
          <Space size={6}>
            <AppStatusBadge status={tx.status} />
            {tx.status !== 'Approved' && tx.status !== 'Disbursed / Realized' && can.approve('/finance/payments') && (
              <Button
                size="small"
                type="primary"
                icon={<Check size={12} />}
                onClick={() => handleApproveVoucher(tx.id, tx.voucherNo, tx.amount, tx.currency, tx.partyName, tx.paymentMethod)}
              >
                Approve
              </Button>
            )}
          </Space>
        )
      },
    },
  ], [activeCurrency.code, can, formatMoney, tokens.colors])

  const invoiceColumns = useMemo<ColumnDef<BuyerInvoiceItem, unknown>[]>(() => [
    { accessorKey: 'invoiceNo', header: 'Invoice No', cell: ({ row }) => <b>{row.original.invoiceNo}</b> },
    {
      accessorKey: 'buyer',
      header: 'Buyer & Order',
      cell: ({ row }) => (
        <div>
          <b>{row.original.buyer}</b>
          <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>PO: {row.original.poNumber || '—'}</div>
        </div>
      ),
    },
    { accessorKey: 'invoiceDate', header: 'Invoice Date' },
    { accessorKey: 'paymentTerms', header: 'Terms', cell: ({ row }) => <Tag>{row.original.paymentTerms}</Tag> },
    {
      accessorKey: 'totalAmount',
      header: `Total (${activeCurrency.code})`,
      cell: ({ row }) => <b style={{ color: tokens.colors.primaryBlue }}>{formatMoney(row.original.totalAmount, row.original.currency || 'USD')}</b>,
    },
    {
      accessorKey: 'paidAmount',
      header: 'Paid',
      cell: ({ row }) => <span style={{ color: tokens.colors.success }}>{formatMoney(row.original.paidAmount, row.original.currency || 'USD')}</span>,
    },
    {
      accessorKey: 'balanceDue',
      header: 'Balance Due',
      cell: ({ row }) => (
        <b style={{ color: row.original.balanceDue > 0 ? tokens.colors.danger : tokens.colors.textSecondary }}>
          {formatMoney(row.original.balanceDue, row.original.currency || 'USD')}
        </b>
      ),
    },
    { accessorKey: 'dueDate', header: 'Due Date' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
    {
      id: 'files',
      header: 'Files',
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          size="small"
          icon={<Paperclip size={12} />}
          onClick={() => setFileDrawer({ entityType: 'FINANCE_INVOICE', entityId: row.original.invoiceNo, title: `Invoice Files · ${row.original.invoiceNo}` })}
        >
          Files
        </Button>
      ),
    },
  ], [activeCurrency.code, formatMoney, tokens.colors])

  const buildVoucherColumns = useCallback(
    (isInflow: boolean): ColumnDef<PaymentItem, unknown>[] => [
      { accessorKey: 'voucherNo', header: 'Voucher No', cell: ({ row }) => <b>{row.original.voucherNo}</b> },
      {
        accessorKey: 'partyName',
        header: 'Party & Notes',
        cell: ({ row }) => (
          <div>
            <b>{row.original.partyName}</b>
            <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>{row.original.notes}</div>
          </div>
        ),
      },
      { accessorKey: 'subCategory', header: 'Category', cell: ({ row }) => <Tag>{row.original.subCategory}</Tag> },
      {
        accessorKey: 'amount',
        header: `Amount (${activeCurrency.code})`,
        cell: ({ row }) => (
          <b style={{ color: isInflow ? tokens.colors.success : tokens.colors.danger }}>
            {isInflow ? '+' : '-'}<Money amount={row.original.amount} from={row.original.currency || 'USD'} />
          </b>
        ),
      },
      { accessorKey: 'paymentMethod', header: 'Method' },
      { accessorKey: 'paymentDate', header: 'Date' },
      {
        accessorKey: 'status',
        header: 'Status & Action',
        cell: ({ row }) => {
          const p = row.original
          return (
            <Space size={6}>
              <AppStatusBadge status={p.status} />
              {p.status !== 'Approved' && p.status !== 'Disbursed / Realized' && can.approve('/finance/payments') && (
                <Button
                  size="small"
                  type="primary"
                  icon={<Check size={12} />}
                  onClick={() => handleApproveVoucher(parseInt(p.id.replace(/\D/g, ''), 10), p.voucherNo, p.amount, p.currency || 'USD', p.partyName, p.paymentMethod)}
                >
                  Approve
                </Button>
              )}
            </Space>
          )
        },
      },
    ],
    [activeCurrency.code, can, tokens.colors]
  )

  const outflowVoucherColumns = useMemo(() => buildVoucherColumns(false), [buildVoucherColumns])
  const inflowVoucherColumns = useMemo(() => buildVoucherColumns(true), [buildVoucherColumns])

  const periodLabel = useMemo(() => {
    if (periodType === 'MONTHLY') {
      const mName = MONTH_OPTIONS.find(m => m.value === selectedMonth)?.label || String(selectedMonth)
      return `${mName} ${selectedYear}`
    }
    if (periodType === 'YEARLY') return `Full Year ${selectedYear}`
    return 'All Time'
  }, [periodType, selectedYear, selectedMonth])

  const handleCreateVoucher = async () => {
    let type = 'Other'
    let partyName = expenseTitle.trim()
    let subCategory = expenseCategory

    if (flowDirection === 'IN') {
      if (expenseCategory === 'Buyer Payment') {
        type = 'Buyer Payment'
        const b = buyers.find(x => x.id === selectedBuyerId)
        partyName = partyName || `${b?.name || 'Buyer'} Payment`
        subCategory = 'Buyer Payment'
      } else {
        type = expenseCategory
        const b = buyers.find(x => x.id === selectedBuyerId)
        partyName = partyName || b?.name || expenseCategory
      }
    } else {
      if (expenseCategory === 'Production Material') {
        type = 'Supplier Payment'
        const sup = suppliers.find(s => s.id === selectedSupplierId)
        partyName = partyName || sup?.name || 'Material Supplier'
        subCategory = sup?.category || 'Production Material'
      } else if (expenseCategory === 'Employee Salary') {
        type = 'Salary'
        const d = departments.find(x => x.id === selectedDeptId)
        partyName = partyName || `${d?.name || 'Department'} Salary`
        subCategory = 'Employee Salary'
      } else {
        type = 'Other'
        partyName = partyName || expenseCategory
      }
    }

    if (!partyName) {
      notifyError('Please enter a party or description')
      return
    }
    if (computedTotalAmount <= 0) {
      notifyError('Amount must be greater than zero')
      return
    }

    const proj = projects.find(p => p.id === selectedProjectId)
    const po = productionOrders.find(o => o.id === selectedPoId)
    const currObj = currencies.find(c => c.code === entryCurrency) || activeCurrency

    const ok = await confirmAction(
      'Save Financial Entry?',
      `Record ${flowDirection === 'IN' ? 'Income' : 'Expense'} (${expenseCategory}) for ${partyName} — ${currObj.symbol}${computedTotalAmount.toLocaleString()} (${entryCurrency})?`,
      'Save Entry'
    )
    if (!ok) return

    const code = `VCH-${flowDirection}-${String(payments.length + 101)}`
    try {
      await financeApi.saveVoucher({
        voucherNo: code,
        type,
        flowDirection,
        expenseCategory,
        subCategory,
        stage,
        partyName,
        projectId: proj?.id,
        projectNo: proj?.projectNo,
        projectName: proj?.projectName,
        productionOrderId: po?.id,
        poNumber: po?.poNumber,
        invoiceNo: flowDirection === 'IN' && expenseCategory === 'Buyer Payment' && selectedInvoiceNo ? selectedInvoiceNo : undefined,
        supplierId: expenseCategory === 'Production Material' ? selectedSupplierId : undefined,
        departmentId: expenseCategory === 'Employee Salary' ? selectedDeptId : undefined,
        referenceNo: refNo || `TXN-${Date.now().toString().slice(-6)}`,
        subtotalAmount: Number(subtotalAmount || 0),
        vatPercent: Number(vatPercent || 0),
        vatAmount: computedVatAmount,
        amount: computedTotalAmount,
        currency: entryCurrency,
        paymentMethod,
        paymentDate,
        status: 'Pending Approval',
        notes
      })
      notifySuccess(`Financial entry ${code} created successfully`)
      setModalOpen(false)
      setExpenseTitle('')
      setNotes('')
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save financial entry')
    }
  }

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Finance & Accounts"
        subtitle="Simple In & Out ledger, VAT/Tax tracking, project & production order P&L, and monthly/yearly reporting"
        breadcrumbs={[{ title: 'Finance & Accounts' }, { title: 'Ledger & Reports' }]}
        actions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ledgerReport && (
              <Button
                icon={<FileDown size={15} />}
                onClick={() =>
                  exportFinancePeriodReportPdf(ledgerReport, periodLabel, {
                    formatMoney,
                    currencyCode: activeCurrency.code,
                    fromCode: ledgerReport.targetCurrency
                  })
                }
              >
                Export {periodType === 'MONTHLY' ? 'Monthly' : periodType === 'YEARLY' ? 'Yearly' : ''} PDF
              </Button>
            )}
            {can.insert('/finance/payments') && (
              <Button
                type="primary"
                icon={<Plus size={15} />}
                onClick={() => openVoucherModal('OUT', 'Production Material', 'BULK_PRODUCTION')}
              >
                Record Income / Expense
              </Button>
            )}
          </div>
        }
      />

      <Segmented
        value={activeTab}
        onChange={(v) => setActiveTab(v as typeof activeTab)}
        options={[
          { value: 'dashboard', label: 'Accounting Dashboard' },
          { value: 'ledger', label: `In & Out Ledger (${ledgerReport?.transactions.length ?? 0})` },
          { value: 'invoices', label: `Buyer Invoices (${invoices.length})` },
          { value: 'supplier', label: `Supplier Payments (${supplierPayments.length})` },
          { value: 'salary', label: `Salary & Payroll (${salaryPayments.length})` },
          { value: 'buyer', label: `Buyer Receipts (${buyerReceipts.length})` },
          { value: 'other', label: `Other Expenses (${otherExpenses.length})` },
        ]}
      />

      {activeTab === 'dashboard' && (() => {
        const totalInv = invoices.reduce((a, i) => a + convert(i.totalAmount || 0, i.currency || 'USD'), 0)
        const totalPaidInv = invoices.reduce((a, i) => a + convert(i.paidAmount || 0, i.currency || 'USD'), 0)
        const totalReceivable = invoices.reduce((a, i) => a + convert(i.balanceDue || 0, i.currency || 'USD'), 0)
        const pendingTxs = (ledgerReport?.transactions || []).filter(
          t => t.status !== 'Approved' && t.status !== 'Disbursed / Realized'
        )
        const salaryCat = (ledgerReport?.expenseByCategory || []).find(c => c.category === 'Employee Salary')?.amount || 0
        const materialCat = (ledgerReport?.expenseByCategory || []).find(c => c.category === 'Production Material')?.amount || 0
        const logisticsCat = (ledgerReport?.expenseByCategory || []).find(c => c.category === 'Logistics & Shipment')?.amount || 0

        return (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <AppKpiCard
                label={`Total Income (${activeCurrency.code})`}
                value={formatMoney(ledgerReport?.totalIncome || 0, activeCurrency.code)}
                delta={periodLabel}
                deltaTone="success"
                icon={<ArrowDownLeft size={16} />}
                accentColor={tokens.colors.success}
              />
              <AppKpiCard
                label={`Total Expense (${activeCurrency.code})`}
                value={formatMoney(ledgerReport?.totalExpense || 0, activeCurrency.code)}
                delta={`${ledgerReport?.expenseByCategory.length || 0} active categories`}
                deltaTone="warning"
                icon={<ArrowUpRight size={16} />}
                accentColor={tokens.colors.danger}
              />
              <AppKpiCard
                label={`Net Profit (${ledgerReport?.profitMargin || '0.0%'})`}
                value={formatMoney(ledgerReport?.netProfit || 0, activeCurrency.code)}
                delta={(ledgerReport?.netProfit || 0) >= 0 ? 'Operating Surplus' : 'Operating Deficit'}
                deltaTone={(ledgerReport?.netProfit || 0) >= 0 ? 'success' : 'warning'}
                icon={<TrendingUp size={16} />}
                accentColor={(ledgerReport?.netProfit || 0) >= 0 ? tokens.colors.success : tokens.colors.danger}
              />
              <AppKpiCard
                label={`Total VAT / Tax (${activeCurrency.code})`}
                value={formatMoney(ledgerReport?.totalVatTax || 0, activeCurrency.code)}
                delta="Realized tax & VAT"
                icon={<Percent size={16} />}
                accentColor={tokens.colors.warning}
              />
              <AppKpiCard
                label="Accounts Receivable"
                value={formatMoney(totalReceivable, activeCurrency.code)}
                delta={`${formatMoney(totalPaidInv, activeCurrency.code)} collected of ${formatMoney(totalInv, activeCurrency.code)}`}
                icon={<Receipt size={16} />}
                accentColor={tokens.colors.primaryBlue}
              />
              <AppKpiCard
                label="Pending Approvals"
                value={pendingTxs.length}
                delta={`Outflow: ${formatMoney(ledgerReport?.pendingExpense || 0, activeCurrency.code)}`}
                deltaTone={pendingTxs.length > 0 ? 'warning' : 'success'}
                icon={<Clock size={16} />}
                accentColor={tokens.colors.accentTeal}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 14 }}>
              <AppChart
                title={`Monthly Cash Flow & VAT Trend (${selectedYear})`}
                subtitle={`Realized Income vs Expense in ${activeCurrency.code} (Currency Table Rates)`}
                height={260}
                loading={ledgerLoading}
                empty={!ledgerReport || ledgerReport.monthlyTrend.every(m => m.income === 0 && m.expense === 0)}
                exportFileName={`accounting-cashflow-${selectedYear}`}
                option={{
                  tooltip: { trigger: 'axis' },
                  legend: { data: ['Income (IN)', 'Expense (OUT)', 'VAT / Tax'] },
                  xAxis: { type: 'category', data: (ledgerReport?.monthlyTrend || []).map(m => m.month) },
                  yAxis: { type: 'value' },
                  series: [
                    { name: 'Income (IN)', type: 'bar', itemStyle: { color: tokens.colors.success }, data: (ledgerReport?.monthlyTrend || []).map(m => Number(m.income || 0)) },
                    { name: 'Expense (OUT)', type: 'bar', itemStyle: { color: tokens.colors.danger }, data: (ledgerReport?.monthlyTrend || []).map(m => Number(m.expense || 0)) },
                    { name: 'VAT / Tax', type: 'line', smooth: true, itemStyle: { color: tokens.colors.warning }, data: (ledgerReport?.monthlyTrend || []).map(m => Number(m.vatTax || 0)) }
                  ]
                } as EChartsOption}
              />

              <AppChart
                title={`Expense Distribution (${periodLabel})`}
                subtitle="Material, Sample, Logistics, VAT/Tax, Salary & Utilities"
                height={260}
                loading={ledgerLoading}
                empty={!ledgerReport || ledgerReport.expenseByCategory.length === 0}
                exportFileName={`accounting-expense-mix-${periodLabel}`}
                option={{
                  tooltip: { trigger: 'item' },
                  legend: { bottom: 0, type: 'scroll' },
                  series: [
                    {
                      name: 'Expense',
                      type: 'pie',
                      radius: ['42%', '68%'],
                      label: { show: true, formatter: '{b}: {d}%' },
                      data: (ledgerReport?.expenseByCategory || []).map(c => ({
                        name: c.category,
                        value: Number(c.amount || 0)
                      }))
                    }
                  ]
                } as EChartsOption}
              />
            </div>

            <section className="panel" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15 }}>Cross-Module Financial Integration</h3>
                  <small style={{ color: tokens.colors.textSecondary }}>
                    Real-time synchronization from HRM Payroll, Procurement/Inventory GRN, and Logistics
                  </small>
                </div>
                <Button size="small" onClick={() => setActiveTab('ledger')}>
                  Open Full In &amp; Out Ledger
                </Button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${tokens.colors.border}`, background: tokens.colors.surfaceSecondary }}>
                  <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>HRM PAYROLL DISBURSED</div>
                  <strong style={{ fontSize: 17 }}>{formatMoney(salaryCat, activeCurrency.code)}</strong>
                  <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>{salaryPayments.length} salary vouchers</div>
                </div>
                <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${tokens.colors.border}`, background: tokens.colors.surfaceSecondary }}>
                  <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>PROCUREMENT &amp; MATERIAL COST</div>
                  <strong style={{ fontSize: 17 }}>{formatMoney(materialCat, activeCurrency.code)}</strong>
                  <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>{supplierPayments.length} supplier / GRN entries</div>
                </div>
                <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${tokens.colors.border}`, background: tokens.colors.surfaceSecondary }}>
                  <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>LOGISTICS &amp; SHIPMENT</div>
                  <strong style={{ fontSize: 17 }}>{formatMoney(logisticsCat, activeCurrency.code)}</strong>
                  <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>Sample &amp; bulk shipping</div>
                </div>
              </div>
            </section>

            <AppCard
              title="Pending Financial Voucher Approvals"
              subtitle={`${pendingTxs.length} vouchers awaiting finance approval`}
            >
              <AppTable
                columns={pendingColumns}
                data={pendingTxs.filter(t => {
                  if (pendingFlowFilter !== 'ALL' && t.flowDirection !== pendingFlowFilter) return false
                  if (pendingCatFilter !== 'ALL' && t.expenseCategory !== pendingCatFilter) return false
                  return true
                })}
                loading={ledgerLoading}
                pageSize={10}
                searchPlaceholder="Search voucher, party, category..."
                emptyMessage="All financial vouchers are approved and realized."
                filters={
                  <Space wrap>
                    <Select
                      size="small"
                      style={{ width: 130 }}
                      value={pendingFlowFilter}
                      onChange={setPendingFlowFilter}
                      options={[
                        { value: 'ALL', label: 'All Flows' },
                        { value: 'IN', label: 'IN (Income)' },
                        { value: 'OUT', label: 'OUT (Expense)' },
                      ]}
                    />
                    <Select
                      size="small"
                      style={{ width: 170 }}
                      value={pendingCatFilter}
                      onChange={setPendingCatFilter}
                      options={[
                        { value: 'ALL', label: 'All Categories' },
                        ...EXPENSE_CATEGORIES.map(c => ({ value: c, label: c })),
                        ...INCOME_CATEGORIES.map(c => ({ value: c, label: c })),
                      ]}
                    />
                  </Space>
                }
              />
            </AppCard>
          </>
        )
      })()}

      {activeTab === 'ledger' && (
        <>
          {/* Period & Filter Bar */}
          <section className="panel" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <Segmented
                  size="small"
                  value={periodType}
                  onChange={(v) => setPeriodType(v as any)}
                  options={[
                    { value: 'MONTHLY', label: 'Monthly' },
                    { value: 'YEARLY', label: 'Yearly' },
                    { value: 'ALL', label: 'All Time' }
                  ]}
                />
                {periodType !== 'ALL' && (
                  <Select
                    size="small"
                    style={{ width: 92 }}
                    value={selectedYear}
                    onChange={setSelectedYear}
                    options={yearOptions}
                  />
                )}
                {periodType === 'MONTHLY' && (
                  <Select
                    size="small"
                    style={{ width: 125 }}
                    value={selectedMonth}
                    onChange={setSelectedMonth}
                    options={MONTH_OPTIONS}
                  />
                )}
                <Select
                  size="small"
                  style={{ width: 135 }}
                  value={flowFilter}
                  onChange={setFlowFilter}
                  options={[
                    { value: 'ALL', label: 'All (IN & OUT)' },
                    { value: 'IN', label: 'Income (IN)' },
                    { value: 'OUT', label: 'Expense (OUT)' }
                  ]}
                />
                <Select
                  size="small"
                  style={{ width: 175 }}
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={[
                    { value: 'ALL', label: 'All Categories' },
                    ...EXPENSE_CATEGORIES.map(c => ({ value: c, label: c })),
                    ...INCOME_CATEGORIES.map(c => ({ value: c, label: c }))
                  ]}
                />
                <Select
                  size="small"
                  allowClear
                  placeholder="Filter by Project"
                  style={{ width: 185 }}
                  value={projectFilter}
                  onChange={setProjectFilter}
                  options={projects.map(p => ({ value: p.id, label: `${p.projectNo} · ${p.projectName}` }))}
                />
                <Select
                  size="small"
                  allowClear
                  placeholder="Filter by Prod. Order"
                  style={{ width: 170 }}
                  value={poFilter}
                  onChange={setPoFilter}
                  options={productionOrders.map(po => ({ value: po.id, label: `${po.poNumber} · ${po.styleNo}` }))}
                />
              </div>
              <Tag color="blue" style={{ margin: 0 }}>
                Rate Source: Currency Table ({activeCurrency.code} = {activeCurrency.exchangeRate})
              </Tag>
            </div>
          </section>

          {/* Summary KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            <AppKpiCard
              label={`Total Income (${activeCurrency.code})`}
              value={formatMoney(ledgerReport?.totalIncome || 0, activeCurrency.code)}
              delta={`Pending: ${formatMoney(ledgerReport?.pendingIncome || 0, activeCurrency.code)}`}
              deltaTone="success"
              icon={<ArrowDownLeft size={16} />}
              accentColor={tokens.colors.success}
            />
            <AppKpiCard
              label={`Total Expense (${activeCurrency.code})`}
              value={formatMoney(ledgerReport?.totalExpense || 0, activeCurrency.code)}
              delta={`Pending: ${formatMoney(ledgerReport?.pendingExpense || 0, activeCurrency.code)}`}
              deltaTone="warning"
              icon={<ArrowUpRight size={16} />}
              accentColor={tokens.colors.danger}
            />
            <AppKpiCard
              label={`Total VAT / Tax (${activeCurrency.code})`}
              value={formatMoney(ledgerReport?.totalVatTax || 0, activeCurrency.code)}
              delta="Tax & VAT across realized entries"
              icon={<Percent size={16} />}
              accentColor={tokens.colors.warning}
            />
            <AppKpiCard
              label={`Net Profit / Loss (${ledgerReport?.profitMargin || '0.0%'})`}
              value={formatMoney(ledgerReport?.netProfit || 0, activeCurrency.code)}
              delta={periodLabel}
              deltaTone={(ledgerReport?.netProfit || 0) >= 0 ? 'success' : 'warning'}
              icon={<TrendingUp size={16} />}
              accentColor={(ledgerReport?.netProfit || 0) >= 0 ? tokens.colors.success : tokens.colors.danger}
            />
          </div>

          {/* Analytics Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 14 }}>
            <AppChart
              title={`Expense Breakdown by Category (${periodLabel})`}
              subtitle="Sample, Production Material, Logistics, VAT/Tax, Salary & Utilities"
              height={240}
              loading={ledgerLoading}
              empty={!ledgerReport || ledgerReport.expenseByCategory.length === 0}
              exportFileName={`expense-breakdown-${periodLabel}`}
              option={{
                tooltip: { trigger: 'axis' },
                xAxis: {
                  type: 'category',
                  data: (ledgerReport?.expenseByCategory || []).map(c => c.category),
                  axisLabel: { rotate: 15 }
                },
                yAxis: { type: 'value' },
                series: [
                  {
                    name: `Expense (${activeCurrency.code})`,
                    type: 'bar',
                    barMaxWidth: 36,
                    itemStyle: { color: tokens.colors.primaryBlue, borderRadius: [4, 4, 0, 0] },
                    data: (ledgerReport?.expenseByCategory || []).map(c => Number(c.amount || 0))
                  }
                ]
              } as EChartsOption}
            />

            <AppChart
              title={`Monthly Income vs Expense (${selectedYear})`}
              subtitle={`All values converted to ${activeCurrency.code} via currency master rates`}
              height={240}
              loading={ledgerLoading}
              empty={!ledgerReport || ledgerReport.monthlyTrend.every(m => m.income === 0 && m.expense === 0)}
              exportFileName={`monthly-trend-${selectedYear}`}
              option={{
                tooltip: { trigger: 'axis' },
                legend: { data: ['Income (IN)', 'Expense (OUT)', 'VAT / Tax'] },
                xAxis: { type: 'category', data: (ledgerReport?.monthlyTrend || []).map(m => m.month) },
                yAxis: { type: 'value' },
                series: [
                  {
                    name: 'Income (IN)',
                    type: 'bar',
                    itemStyle: { color: tokens.colors.success },
                    data: (ledgerReport?.monthlyTrend || []).map(m => Number(m.income || 0))
                  },
                  {
                    name: 'Expense (OUT)',
                    type: 'bar',
                    itemStyle: { color: tokens.colors.danger },
                    data: (ledgerReport?.monthlyTrend || []).map(m => Number(m.expense || 0))
                  },
                  {
                    name: 'VAT / Tax',
                    type: 'line',
                    itemStyle: { color: tokens.colors.warning },
                    data: (ledgerReport?.monthlyTrend || []).map(m => Number(m.vatTax || 0))
                  }
                ]
              } as EChartsOption}
            />
          </div>

          {/* Project & Production Order P&L Summary */}
          <AppCard
            title={`Project & Production Order Profitability (${periodLabel})`}
            subtitle="Sample cost, bulk production material, logistics/shipment, VAT/Tax vs buyer payment income"
          >
            <AppTable
              columns={projectPnlColumns}
              data={ledgerReport?.projectBreakdown || []}
              loading={ledgerLoading}
              pageSize={10}
              searchPlaceholder="Search project or production order..."
              emptyMessage="No project or production-order linked transactions in this period."
            />
          </AppCard>

          {/* Detailed In & Out Ledger */}
          <AppCard
            title={`In & Out Cashbook Ledger (${periodLabel})`}
            subtitle={`${ledgerReport?.transactions.length ?? 0} entries · Approve pending vouchers directly`}
          >
            <AppTable
              columns={ledgerColumns}
              data={ledgerReport?.transactions || []}
              loading={ledgerLoading}
              pageSize={15}
              searchPlaceholder="Search voucher, party, project, PO..."
              emptyMessage="No transactions found for the selected filters."
            />
          </AppCard>
        </>
      )}

      {activeTab === 'invoices' && (
        <>
          {(() => {
            const totalInv = invoices.reduce((a, i) => a + convert(i.totalAmount || 0, i.currency || 'USD'), 0)
            const totalPaid = invoices.reduce((a, i) => a + convert(i.paidAmount || 0, i.currency || 'USD'), 0)
            const totalBal = invoices.reduce((a, i) => a + convert(i.balanceDue || 0, i.currency || 'USD'), 0)
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                <AppKpiCard
                  label={`Total Invoiced (${activeCurrency.code})`}
                  value={formatMoney(totalInv, activeCurrency.code)}
                  delta={`Across ${invoices.length} invoices`}
                  icon={<Receipt size={16} />}
                />
                <AppKpiCard
                  label="Settled & Realized"
                  value={formatMoney(totalPaid, activeCurrency.code)}
                  delta={totalInv > 0 ? `${((totalPaid / totalInv) * 100).toFixed(1)}% realized` : '0% realized'}
                  deltaTone="success"
                  icon={<CheckCircle2 size={16} />}
                  accentColor={tokens.colors.success}
                />
                <AppKpiCard
                  label="Balance Outstanding"
                  value={formatMoney(totalBal, activeCurrency.code)}
                  deltaTone={totalBal > 0 ? 'warning' : 'success'}
                  icon={<Clock size={16} />}
                  accentColor={tokens.colors.warning}
                />
              </div>
            )
          })()}

          <AppCard
            title="Buyer Commercial & Proforma Invoices"
            subtitle={`${filteredInvoices.length} invoices linked to relational buyers`}
          >
            <AppTable
              columns={invoiceColumns}
              data={filteredInvoices}
              pageSize={15}
              searchPlaceholder="Search invoice, buyer, PO..."
              filters={
                <Select
                  size="small"
                  style={{ width: 150 }}
                  value={invoiceStatusFilter}
                  onChange={setInvoiceStatusFilter}
                  options={[
                    { value: 'ALL', label: 'All Statuses' },
                    { value: 'Submitted', label: 'Submitted' },
                    { value: 'Partially Paid', label: 'Partially Paid' },
                    { value: 'Settled', label: 'Settled' },
                  ]}
                />
              }
            />
          </AppCard>
        </>
      )}

      {activeTab === 'supplier' && (
        <AppCard
          title="Supplier Payments (Fabric Mills, Trims & Factory CMT)"
          subtitle="Direct procurement disbursements and manufacturing settlement vouchers"
          extra={
            can.insert('/finance/payments') ? (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => openVoucherModal('OUT', 'Production Material', 'BULK_PRODUCTION')}>
                New Supplier Payout
              </Button>
            ) : undefined
          }
        >
          <AppTable
            columns={outflowVoucherColumns}
            data={filterByStatus(supplierPayments)}
            pageSize={15}
            searchPlaceholder="Search voucher, supplier..."
            filters={
              <Select
                size="small"
                style={{ width: 150 }}
                value={voucherStatusFilter}
                onChange={setVoucherStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'PENDING', label: 'Pending Approval' },
                  { value: 'APPROVED', label: 'Approved / Realized' },
                ]}
              />
            }
          />
        </AppCard>
      )}

      {activeTab === 'salary' && (
        <AppCard
          title="Salary & Payroll Disbursements"
          subtitle="Monthly employee salary distribution, factory overtime, and bonus allowances"
          extra={
            can.insert('/finance/payments') ? (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => openVoucherModal('OUT', 'Employee Salary', 'GENERAL')}>
                New Salary Voucher
              </Button>
            ) : undefined
          }
        >
          <AppTable
            columns={outflowVoucherColumns}
            data={filterByStatus(salaryPayments)}
            pageSize={15}
            searchPlaceholder="Search voucher, employee, period..."
            filters={
              <Select
                size="small"
                style={{ width: 150 }}
                value={voucherStatusFilter}
                onChange={setVoucherStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'PENDING', label: 'Pending Approval' },
                  { value: 'APPROVED', label: 'Approved / Realized' },
                ]}
              />
            }
          />
        </AppCard>
      )}

      {activeTab === 'buyer' && (
        <AppCard
          title="Buyer Receipts (Income Under Project & Production Order)"
          subtitle="Export proceeds realized through Letter of Credit (L/C), Wire Transfers, and Sample Fees"
          extra={
            can.insert('/finance/payments') ? (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => openVoucherModal('IN', 'Buyer Payment', 'BULK_PRODUCTION')}>
                Record Buyer Income
              </Button>
            ) : undefined
          }
        >
          <AppTable
            columns={inflowVoucherColumns}
            data={filterByStatus(buyerReceipts)}
            pageSize={15}
            searchPlaceholder="Search receipt voucher, buyer..."
            filters={
              <Select
                size="small"
                style={{ width: 150 }}
                value={voucherStatusFilter}
                onChange={setVoucherStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'PENDING', label: 'Pending Approval' },
                  { value: 'APPROVED', label: 'Approved / Realized' },
                ]}
              />
            }
          />
        </AppCard>
      )}

      {activeTab === 'other' && (
        <AppCard
          title="Other Operating Costs (Sample, Logistics, VAT/Tax & Utilities)"
          subtitle="Sample development, sample/bulk shipment logistics, VAT/Tax, office utilities & rent"
          extra={
            can.insert('/finance/payments') ? (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => openVoucherModal('OUT', 'Logistics & Shipment', 'SHIPMENT')}>
                Add Expense Voucher
              </Button>
            ) : undefined
          }
        >
          <AppTable
            columns={outflowVoucherColumns}
            data={filterByStatus(otherExpenses)}
            pageSize={15}
            searchPlaceholder="Search voucher, description, category..."
            filters={
              <Select
                size="small"
                style={{ width: 150 }}
                value={voucherStatusFilter}
                onChange={setVoucherStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'PENDING', label: 'Pending Approval' },
                  { value: 'APPROVED', label: 'Approved / Realized' },
                ]}
              />
            }
          />
        </AppCard>
      )}

      {/* Enhanced In/Out + VAT/Tax + Project/PO Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleCreateVoucher}
        okText="Save Financial Entry"
        title="Record Income / Expense Entry (In & Out + VAT/Tax)"
        width={720}
      >
        <div className="form-grid" style={{ marginTop: 12 }}>
          <label className="form-field">
            <span>Transaction Flow *</span>
            <select
              value={flowDirection}
              onChange={e => {
                const nextFlow = e.target.value as 'IN' | 'OUT'
                setFlowDirection(nextFlow)
                setExpenseCategory(nextFlow === 'IN' ? 'Buyer Payment' : 'Production Material')
              }}
            >
              <option value="OUT">OUT (Expense / Cost / Payment)</option>
              <option value="IN">IN (Income / Buyer Payment)</option>
            </select>
          </label>

          <label className="form-field">
            <span>Category *</span>
            <select
              value={expenseCategory}
              onChange={e => setExpenseCategory(e.target.value)}
            >
              {(flowDirection === 'IN' ? dynamicIncomeCategories : dynamicExpenseCategories).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Cost / Order Stage</span>
            <select value={stage} onChange={e => setStage(e.target.value)}>
              {STAGES.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Payment Date *</span>
            <input
              type="date"
              value={paymentDate}
              onChange={e => setPaymentDate(e.target.value)}
            />
          </label>

          <label className="form-field">
            <span>Link Project (Optional)</span>
            <select
              value={selectedProjectId ?? ''}
              onChange={e => setSelectedProjectId(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">-- General / No Specific Project --</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.projectNo} · {p.projectName} ({p.buyerName})
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Link Production Order (Optional)</span>
            <select
              value={selectedPoId ?? ''}
              onChange={e => setSelectedPoId(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">-- General / No Specific PO --</option>
              {productionOrders.map(po => (
                <option key={po.id} value={po.id}>
                  {po.poNumber} · {po.styleNo} ({po.buyerName})
                </option>
              ))}
            </select>
          </label>

          {flowDirection === 'IN' && (
            <>
              <label className="form-field">
                <span>Select Buyer *</span>
                <select value={selectedBuyerId} onChange={e => setSelectedBuyerId(Number(e.target.value))}>
                  {buyers.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.country})</option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>Link Buyer Invoice (Auto-Settles on Approval)</span>
                <select value={selectedInvoiceNo} onChange={e => setSelectedInvoiceNo(e.target.value)}>
                  <option value="">-- Optional: Direct Project/PO Income --</option>
                  {invoices
                    .filter(inv => inv.status !== 'Settled')
                    .map(inv => (
                      <option key={inv.id} value={inv.invoiceNo}>
                        {inv.invoiceNo} · {inv.buyer} · Bal: {inv.balanceDue.toLocaleString()} ({inv.currency})
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}

          {flowDirection === 'OUT' && expenseCategory === 'Production Material' && (
            <label className="form-field full-width">
              <span>Select Supplier / Mill</span>
              <select value={selectedSupplierId} onChange={e => setSelectedSupplierId(Number(e.target.value))}>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.category}) — {s.country}</option>
                ))}
              </select>
            </label>
          )}

          {flowDirection === 'OUT' && expenseCategory === 'Employee Salary' && (
            <label className="form-field full-width">
              <span>Select Department</span>
              <select value={selectedDeptId} onChange={e => setSelectedDeptId(Number(e.target.value))}>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </label>
          )}

          <label className="form-field full-width">
            <span>Party / Description *</span>
            <input
              value={expenseTitle}
              onChange={e => setExpenseTitle(e.target.value)}
              placeholder={flowDirection === 'IN' ? 'e.g. Advance LC Payment from Buyer' : 'e.g. DHL Sample Courier / Utility Bill / Fabric Purchase'}
            />
          </label>

          <label className="form-field">
            <span>Currency (from Currency Table) *</span>
            <select value={entryCurrency} onChange={e => setEntryCurrency(e.target.value)}>
              {currencies.map(c => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — Rate: {c.exchangeRate}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Subtotal Amount ({entryCurrency}) *</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={subtotalAmount}
              onChange={e => setSubtotalAmount(Number(e.target.value))}
            />
          </label>

          <label className="form-field">
            <span>VAT / Tax (%)</span>
            <input
              type="number"
              min="0"
              step="0.1"
              value={vatPercent}
              onChange={e => setVatPercent(Number(e.target.value))}
            />
          </label>

          <label className="form-field">
            <span>Total Incl. VAT ({entryCurrency})</span>
            <input
              readOnly
              value={`${computedTotalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (VAT: ${computedVatAmount.toFixed(2)})`}
            />
          </label>

          <label className="form-field">
            <span>Payment Method</span>
            <MasterOptionSelect
              optionType="PAYMENT_METHOD"
              value={paymentMethod}
              onChange={val => setPaymentMethod(val as any)}
              fallbackOptions={['Bank Transfer / BEFTN', 'Letter of Credit (L/C)', 'Cheque', 'Cash']}
            />
          </label>

          <label className="form-field">
            <span>Transaction Reference</span>
            <input
              value={refNo}
              onChange={e => setRefNo(e.target.value)}
              placeholder="e.g. TXN-109283"
            />
          </label>

          <label className="form-field full-width">
            <span>Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Sample shipment airbill, bulk material batch, VAT challan no, or payment milestone..."
            />
          </label>
        </div>
      </Modal>

      <AppFileDrawer
        open={!!fileDrawer}
        onClose={() => setFileDrawer(null)}
        entityType={fileDrawer?.entityType || 'FINANCE_INVOICE'}
        entityId={fileDrawer?.entityId}
        title={fileDrawer?.title || 'Financial Attachments'}
      />
    </div>
  )
}
