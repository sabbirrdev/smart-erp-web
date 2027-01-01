import { BackendAttendance, BackendFinanceLedgerReport, BackendPayrollRecord } from '../../services/api'

function escapeHtml(val: unknown): string {
  const s = String(val ?? '')
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export interface PdfCurrencyOptions {
  formatMoney: (amount?: number | null, fromCode?: string) => string
  currencyCode: string
  fromCode?: string
}

function money(n?: number | null): string {
  return `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function createMoneyFormatter(currency?: PdfCurrencyOptions): (n?: number | null) => string {
  if (currency?.formatMoney) {
    const from = currency.fromCode || 'USD'
    return (n?: number | null) => currency.formatMoney(n, from)
  }
  return (n?: number | null) => money(n)
}

function openPrintDocument(title: string, bodyHtml: string, landscape = false) {
  const win = window.open('', '_blank', 'width=1100,height=800')
  if (!win) {
    alert('Please allow popups for this site to export PDF reports.')
    return
  }

  const branding = window.__ERP_BRANDING__
  const companyName = branding?.companyName || 'ZANJ ERP'
  const logoHtml = branding?.logoUrl
    ? `<img src="${escapeHtml(branding.logoUrl)}" alt="${escapeHtml(companyName)}" style="height:40px;max-width:140px;object-fit:contain;margin-bottom:4px;display:block;" />`
    : ''
  const processedBody = bodyHtml
    .replace(/ZANJ ERP/g, escapeHtml(companyName))
    .replace(/SMART ERP/g, escapeHtml(companyName))
    .replace(/<div class="doc-header">\s*<div>/g, `<div class="doc-header"><div>${logoHtml}`)

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: ${landscape ? 'A4 landscape' : 'A4 portrait'}; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 20px;
      font-size: 12px;
      line-height: 1.45;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .doc-brand { font-size: 18px; font-weight: 800; color: #4f46e5; letter-spacing: -0.02em; }
    .doc-title { font-size: 15px; font-weight: 700; margin-top: 2px; }
    .doc-meta { text-align: right; font-size: 11px; color: #475569; }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .summary-card {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 10px;
      background: #f8fafc;
    }
    .summary-card small { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 600; }
    .summary-card strong { display: block; font-size: 14px; margin-top: 2px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-size: 10.5px; text-transform: uppercase; color: #334155; font-weight: 700; }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
    tfoot td { font-weight: 700; background: #f8fafc; }
    .pos { color: #059669; font-weight: 600; }
    .neg { color: #dc2626; font-weight: 600; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 12px; }
    .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; }
    .box h4 { margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .kv { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
    .kv:last-child { border-bottom: none; }
    .net-banner {
      margin-top: 14px;
      padding: 12px 16px;
      background: #eef2ff;
      border: 1px solid #c7d2fe;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .net-banner strong { font-size: 18px; color: #4338ca; }
    .notes { margin-top: 12px; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px; color: #475569; }
    .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 32px; }
    .sig-line { border-top: 1px solid #475569; padding-top: 4px; text-align: center; font-size: 11px; color: #475569; }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  ${processedBody}
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 250);
    };
  </script>
</body>
</html>`)
  win.document.close()
}

export function exportPayslipPdf(r: BackendPayrollRecord, currency?: PdfCurrencyOptions) {
  const money = createMoneyFormatter(currency)
  const currencyLabel = currency?.currencyCode || 'USD'
  const gross = r.grossSalary ?? (Number(r.basicSalary || 0) + Number(r.allowances || 0))
  const html = `
    <div class="doc-header">
      <div>
        <div class="doc-brand">ZANJ ERP · HRM &amp; PAYROLL</div>
        <div class="doc-title">Employee Salary Slip &amp; Calculation Summary</div>
      </div>
      <div class="doc-meta">
        <div><strong>Pay Period:</strong> ${escapeHtml(r.payPeriod)}</div>
        <div><strong>Status:</strong> ${escapeHtml(r.status)}</div>
        <div><strong>Currency:</strong> ${escapeHtml(currencyLabel)}</div>
        <div><strong>Generated:</strong> ${new Date().toLocaleDateString()}</div>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><small>Employee</small><strong>${escapeHtml(r.employeeName)} (${escapeHtml(r.empCode)})</strong></div>
      <div class="summary-card"><small>Designation &amp; Dept</small><strong>${escapeHtml(r.designation)} · ${escapeHtml(r.department)}</strong></div>
      <div class="summary-card"><small>Salary Structure</small><strong>${escapeHtml(r.salaryStructureName || 'Configured Structure')}</strong></div>
      <div class="summary-card"><small>Attendance</small><strong>P: ${r.presentDays ?? '-'} | L: ${r.lateDays ?? 0} | A: ${r.absentDays ?? 0}</strong></div>
    </div>

    <div class="two-col">
      <div class="box">
        <h4>Earnings &amp; Allowances</h4>
        <div class="kv"><span>Basic Salary</span><strong>${money(r.basicSalary)}</strong></div>
        <div class="kv"><span>House Rent Allowance</span><span>${money(r.houseRentAllowance)}</span></div>
        <div class="kv"><span>Medical Allowance</span><span>${money(r.medicalAllowance)}</span></div>
        <div class="kv"><span>Transport Allowance</span><span>${money(r.transportAllowance)}</span></div>
        <div class="kv"><span>Other Allowances</span><span>${money(r.otherAllowances)}</span></div>
        <div class="kv"><span>Overtime Pay (${r.overtimeMinutes ?? 0} mins)</span><span class="pos">+${money(r.overtimePay)}</span></div>
        <div class="kv"><strong>Gross Salary</strong><strong class="pos">${money(gross)}</strong></div>
      </div>

      <div class="box">
        <h4>Deductions &amp; Attendance Penalties</h4>
        <div class="kv"><span>Income Tax (${r.taxDeductionPercent ?? 0}% on ${escapeHtml(r.taxDeductionBasis || 'BASIC')})</span><span class="neg">-${money(r.taxDeduction)}</span></div>
        <div class="kv"><span>Provident Fund (${r.pfDeductionPercent ?? 0}% on ${escapeHtml(r.pfDeductionBasis || 'BASIC')})</span><span class="neg">-${money(r.pfDeduction)}</span></div>
        <div class="kv"><span>Late Arrival Deduction (${r.lateDays ?? 0} lates / ${r.totalLateMinutes ?? 0} mins)</span><span class="neg">-${money(r.lateDeduction)}</span></div>
        <div class="kv"><span>Absent / Unpaid Leave (${r.absentDays ?? 0} absent, ${r.unpaidLeaveDays ?? 0} LWP)</span><span class="neg">-${money(r.absentDeduction)}</span></div>
        <div class="kv"><strong>Total Deductions</strong><strong class="neg">-${money(r.deductions)}</strong></div>
      </div>
    </div>

    <div class="net-banner">
      <div>
        <div style="font-size:11px;text-transform:uppercase;color:#4338ca;font-weight:700;">Net Payable Salary</div>
        <div style="font-size:11px;color:#475569;">Gross (${money(gross)}) + OT (${money(r.overtimePay)}) - Deductions (${money(r.deductions)})</div>
      </div>
      <strong>${money(r.netSalary)}</strong>
    </div>

    ${r.calculationNotes ? `<div class="notes"><strong>Calculation Formula:</strong> ${escapeHtml(r.calculationNotes)}</div>` : ''}

    <div class="signatures">
      <div class="sig-line">Prepared By (HR)</div>
      <div class="sig-line">Reviewed By (Finance)</div>
      <div class="sig-line">Employee Signature</div>
    </div>
  `
  openPrintDocument(`Payslip - ${r.employeeName} - ${r.payPeriod}`, html, false)
}

export function exportSalarySummaryPdf(payPeriod: string, records: BackendPayrollRecord[], currency?: PdfCurrencyOptions) {
  const money = createMoneyFormatter(currency)
  const currencyLabel = currency?.currencyCode || 'USD'
  const totalBasic = records.reduce((s, r) => s + Number(r.basicSalary || 0), 0)
  const totalAllow = records.reduce((s, r) => s + Number(r.allowances || 0), 0)
  const totalDed = records.reduce((s, r) => s + Number(r.deductions || 0), 0)
  const totalNet = records.reduce((s, r) => s + Number(r.netSalary || 0), 0)

  const rows = records.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.employeeName)}</strong><br/><small>${escapeHtml(r.empCode)}</small></td>
      <td>${escapeHtml(r.designation)}<br/><small>${escapeHtml(r.department)}</small></td>
      <td class="num">${money(r.basicSalary)}</td>
      <td class="num pos">+${money(r.allowances)}</td>
      <td class="num">${money(r.taxDeduction)}</td>
      <td class="num">${money(r.pfDeduction)}</td>
      <td class="num neg">-${money(Number(r.lateDeduction || 0) + Number(r.absentDeduction || 0))}</td>
      <td class="num neg">-${money(r.deductions)}</td>
      <td class="num"><strong>${money(r.netSalary)}</strong></td>
      <td>${escapeHtml(r.status)}</td>
    </tr>
  `).join('')

  const html = `
    <div class="doc-header">
      <div>
        <div class="doc-brand">ZANJ ERP · HRM &amp; PAYROLL</div>
        <div class="doc-title">Monthly Salary Summary Report — ${escapeHtml(payPeriod)}</div>
      </div>
      <div class="doc-meta">
        <div><strong>Employees:</strong> ${records.length}</div>
        <div><strong>Currency:</strong> ${escapeHtml(currencyLabel)}</div>
        <div><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><small>Total Basic</small><strong>${money(totalBasic)}</strong></div>
      <div class="summary-card"><small>Total Allowances</small><strong class="pos">+${money(totalAllow)}</strong></div>
      <div class="summary-card"><small>Total Deductions</small><strong class="neg">-${money(totalDed)}</strong></div>
      <div class="summary-card"><small>Total Net Payout</small><strong>${money(totalNet)}</strong></div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Employee</th>
          <th>Designation &amp; Dept</th>
          <th class="num">Basic</th>
          <th class="num">Allowances</th>
          <th class="num">Tax</th>
          <th class="num">PF</th>
          <th class="num">Att/Late Ded</th>
          <th class="num">Total Ded</th>
          <th class="num">Net Payout</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <td colspan="2">Grand Total (${records.length} Staff)</td>
          <td class="num">${money(totalBasic)}</td>
          <td class="num pos">+${money(totalAllow)}</td>
          <td class="num" colspan="3"></td>
          <td class="num neg">-${money(totalDed)}</td>
          <td class="num">${money(totalNet)}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  `
  openPrintDocument(`Salary Summary Report - ${payPeriod}`, html, true)
}

export function exportLateDeductionReportPdf(payPeriod: string, records: BackendPayrollRecord[], currency?: PdfCurrencyOptions) {
  const money = createMoneyFormatter(currency)
  const currencyLabel = currency?.currencyCode || 'USD'
  const totalLateDed = records.reduce((s, r) => s + Number(r.lateDeduction || 0), 0)
  const totalAbsentDed = records.reduce((s, r) => s + Number(r.absentDeduction || 0), 0)
  const totalLates = records.reduce((s, r) => s + Number(r.lateDays || 0), 0)
  const totalAbsents = records.reduce((s, r) => s + Number(r.absentDays || 0), 0)

  const rows = records.map(r => {
    const attDed = Number(r.lateDeduction || 0) + Number(r.absentDeduction || 0)
    return `
      <tr>
        <td><strong>${escapeHtml(r.employeeName)}</strong><br/><small>${escapeHtml(r.empCode)}</small></td>
        <td>${escapeHtml(r.department)}</td>
        <td class="num">${r.workingDays ?? 26}</td>
        <td class="num">${r.presentDays ?? 0}</td>
        <td class="num">${r.lateDays ?? 0} (${r.totalLateMinutes ?? 0}m)</td>
        <td class="num">${r.absentDays ?? 0}</td>
        <td class="num">${r.unpaidLeaveDays ?? 0}</td>
        <td class="num neg">-${money(r.lateDeduction)}</td>
        <td class="num neg">-${money(r.absentDeduction)}</td>
        <td class="num neg"><strong>-${money(attDed)}</strong></td>
      </tr>
    `
  }).join('')

  const html = `
    <div class="doc-header">
      <div>
        <div class="doc-brand">ZANJ ERP · HRM &amp; ATTENDANCE</div>
        <div class="doc-title">Attendance &amp; Late Deduction Report — ${escapeHtml(payPeriod)}</div>
      </div>
      <div class="doc-meta">
        <div><strong>Employees:</strong> ${records.length}</div>
        <div><strong>Currency:</strong> ${escapeHtml(currencyLabel)}</div>
        <div><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><small>Total Late Incidents</small><strong>${totalLates} days</strong></div>
      <div class="summary-card"><small>Total Absent Days</small><strong>${totalAbsents} days</strong></div>
      <div class="summary-card"><small>Total Late Deductions</small><strong class="neg">-${money(totalLateDed)}</strong></div>
      <div class="summary-card"><small>Total Absent Deductions</small><strong class="neg">-${money(totalAbsentDed)}</strong></div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Employee</th>
          <th>Department</th>
          <th class="num">Work Days</th>
          <th class="num">Present</th>
          <th class="num">Late (Mins)</th>
          <th class="num">Absent</th>
          <th class="num">Unpaid Leave</th>
          <th class="num">Late Deduction</th>
          <th class="num">Absent Deduction</th>
          <th class="num">Total Att. Ded</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <td colspan="7">Grand Total</td>
          <td class="num neg">-${money(totalLateDed)}</td>
          <td class="num neg">-${money(totalAbsentDed)}</td>
          <td class="num neg">-${money(totalLateDed + totalAbsentDed)}</td>
        </tr>
      </tfoot>
    </table>
  `
  openPrintDocument(`Attendance & Late Deduction Report - ${payPeriod}`, html, true)
}

export function exportDailyAttendancePdf(dateStr: string, records: BackendAttendance[]) {
  const presentCount = records.filter(r => r.status === 'Present').length
  const lateCount = records.filter(r => r.status === 'Late').length
  const absentCount = records.filter(r => r.status === 'Absent').length

  const rows = records.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.employeeName)}</strong><br/><small>${escapeHtml(r.empCode)}</small></td>
      <td>${escapeHtml(r.department)}</td>
      <td>${escapeHtml(r.checkIn || '-')}</td>
      <td>${escapeHtml(r.checkOut || '-')}</td>
      <td>${escapeHtml(r.workHours || '-')}</td>
      <td class="num">${r.lateMinutes ?? 0} min</td>
      <td class="num">${r.overtimeMinutes ?? 0} min</td>
      <td>${escapeHtml(r.status)}</td>
      <td>${escapeHtml(r.entryMode || 'Web Punch')}</td>
    </tr>
  `).join('')

  const html = `
    <div class="doc-header">
      <div>
        <div class="doc-brand">ZANJ ERP · HRM &amp; ATTENDANCE</div>
        <div class="doc-title">Daily Attendance &amp; Late Log Report — ${escapeHtml(dateStr)}</div>
      </div>
      <div class="doc-meta">
        <div><strong>Total Logs:</strong> ${records.length}</div>
        <div><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><small>Total Records</small><strong>${records.length}</strong></div>
      <div class="summary-card"><small>Present</small><strong class="pos">${presentCount}</strong></div>
      <div class="summary-card"><small>Late Arrivals</small><strong class="neg">${lateCount}</strong></div>
      <div class="summary-card"><small>Absent</small><strong class="neg">${absentCount}</strong></div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Employee</th>
          <th>Department</th>
          <th>Check-In</th>
          <th>Check-Out</th>
          <th>Work Hours</th>
          <th class="num">Late Mins</th>
          <th class="num">Overtime</th>
          <th>Status</th>
          <th>Mode</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `
  openPrintDocument(`Attendance Report - ${dateStr}`, html, true)
}

export function exportFinancePeriodReportPdf(
  report: BackendFinanceLedgerReport,
  periodLabel: string,
  currency?: PdfCurrencyOptions
) {
  const money = createMoneyFormatter(
    currency
      ? { ...currency, fromCode: report.targetCurrency }
      : undefined
  )
  const currencyLabel = `${report.targetCurrency} (${report.targetSymbol || ''})`

  const categoryRows = (report.expenseByCategory || []).map(c => `
    <tr>
      <td><strong>${escapeHtml(c.category)}</strong></td>
      <td class="num">${c.count}</td>
      <td class="num">${money(c.vatAmount)}</td>
      <td class="num"><strong>${money(c.amount)}</strong></td>
      <td class="num">${Number(c.percentage || 0).toFixed(1)}%</td>
    </tr>
  `).join('')

  const projectRows = (report.projectBreakdown || []).map(p => `
    <tr>
      <td><strong>${escapeHtml(p.projectNo)}</strong><br/><small>${escapeHtml(p.projectName)}</small></td>
      <td>${escapeHtml(p.poNumber)}</td>
      <td class="num pos">+${money(p.income)}</td>
      <td class="num">${money(p.sampleCost)}</td>
      <td class="num">${money(p.materialCost)}</td>
      <td class="num">${money(p.logisticsCost)}</td>
      <td class="num">${money(p.vatTaxCost)}</td>
      <td class="num neg">-${money(p.totalExpense)}</td>
      <td class="num ${Number(p.netProfit) >= 0 ? 'pos' : 'neg'}"><strong>${money(p.netProfit)}</strong></td>
    </tr>
  `).join('')

  const txRows = (report.transactions || []).map(t => `
    <tr>
      <td>${escapeHtml(t.paymentDate)}</td>
      <td><strong>${escapeHtml(t.voucherNo)}</strong><br/><small>${escapeHtml(t.status)}</small></td>
      <td><strong class="${t.flowDirection === 'IN' ? 'pos' : 'neg'}">${escapeHtml(t.flowDirection)}</strong></td>
      <td>${escapeHtml(t.expenseCategory)}<br/><small>${escapeHtml(t.stage)}</small></td>
      <td>${escapeHtml(t.projectNo || '-')}${t.poNumber ? `<br/><small>PO: ${escapeHtml(t.poNumber)}</small>` : ''}</td>
      <td>${escapeHtml(t.partyName)}</td>
      <td class="num">${money(t.convertedSubtotal)}</td>
      <td class="num">${money(t.convertedVat)}</td>
      <td class="num ${t.flowDirection === 'IN' ? 'pos' : 'neg'}"><strong>${t.flowDirection === 'IN' ? '+' : '-'}${money(t.convertedAmount)}</strong></td>
    </tr>
  `).join('')

  const html = `
    <div class="doc-header">
      <div>
        <div class="doc-brand">SMART ERP · FINANCE &amp; ACCOUNTING</div>
        <div class="doc-title">Income, Expense &amp; VAT/Tax Financial Report — ${escapeHtml(periodLabel)}</div>
      </div>
      <div class="doc-meta">
        <div><strong>Currency:</strong> ${escapeHtml(currencyLabel)}</div>
        <div><strong>Transactions:</strong> ${(report.transactions || []).length}</div>
        <div><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><small>Total Income (IN)</small><strong class="pos">${money(report.totalIncome)}</strong></div>
      <div class="summary-card"><small>Total Expense (OUT)</small><strong class="neg">${money(report.totalExpense)}</strong></div>
      <div class="summary-card"><small>Total VAT / Tax</small><strong>${money(report.totalVatTax)}</strong></div>
      <div class="summary-card"><small>Net Profit / Loss (${escapeHtml(report.profitMargin)})</small><strong class="${Number(report.netProfit) >= 0 ? 'pos' : 'neg'}">${money(report.netProfit)}</strong></div>
    </div>

    <h4 style="margin: 14px 0 6px; font-size: 12px; text-transform: uppercase; color: #334155;">Expense Breakdown by Category</h4>
    <table>
      <thead>
        <tr>
          <th>Expense Category</th>
          <th class="num">Entries</th>
          <th class="num">VAT / Tax Included</th>
          <th class="num">Total Expense</th>
          <th class="num">Share</th>
        </tr>
      </thead>
      <tbody>${categoryRows || '<tr><td colspan="5">No realized expenses in selected period.</td></tr>'}</tbody>
    </table>

    ${(report.projectBreakdown || []).length > 0 ? `
      <h4 style="margin: 16px 0 6px; font-size: 12px; text-transform: uppercase; color: #334155;">Project &amp; Production Order Profitability</h4>
      <table>
        <thead>
          <tr>
            <th>Project</th>
            <th>Prod. Order</th>
            <th class="num">Income</th>
            <th class="num">Sample</th>
            <th class="num">Material</th>
            <th class="num">Logistics</th>
            <th class="num">VAT/Tax</th>
            <th class="num">Total Cost</th>
            <th class="num">Net Profit</th>
          </tr>
        </thead>
        <tbody>${projectRows}</tbody>
      </table>
    ` : ''}

    <h4 style="margin: 16px 0 6px; font-size: 12px; text-transform: uppercase; color: #334155;">Detailed In &amp; Out Ledger</h4>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Voucher</th>
          <th>Flow</th>
          <th>Category / Stage</th>
          <th>Project / PO</th>
          <th>Party</th>
          <th class="num">Subtotal</th>
          <th class="num">VAT/Tax</th>
          <th class="num">Total</th>
        </tr>
      </thead>
      <tbody>${txRows || '<tr><td colspan="9">No transactions in selected period.</td></tr>'}</tbody>
    </table>
  `
  openPrintDocument(`Finance Report - ${periodLabel}`, html, true)
}
