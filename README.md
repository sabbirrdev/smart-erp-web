# MSR Smart ERP — Enterprise Frontend

Commercial full-stack ERP web application built with **React 18**, **TypeScript**, **Vite**, **Ant Design**, **TanStack Table**, **dnd-kit**, **Apache ECharts**, **FullCalendar**, and **Lucide React**, connected to the **Spring Boot + PostgreSQL + Flyway + JWT** backend.

## Implemented Modules

- **Executive & Operations**: CEO Overview & KPIs, CD Daily Operations Register
- **CRM & Marketing**: Customers, Lead Pipeline & Project Conversion
- **Design & Product Development**: Mockups, Tech Packs, Sampling & Production Handover
- **Inventory & Procurement**: Dynamic Product Categories/Units, Warehouses, Stock Ledger, PR → PO → GRN
- **Production & Automated Fulfillment**: Production Orders, BOM Raw Material Deduction, QC Inspection, Smart Packaging (Batch & Barcode/QR)
- **Logistics & Export Shipping**: Optimal Carrier Routing, Shipments, Tracking IDs, Packing Slips & Shipping Documents
- **Finance & Accounting**: Buyer Invoices, Voucher Approvals, Payment Realization, Multi-Currency Conversion (`EUR` Base)
- **Fixed Assets**: Asset Register, Depreciation Schedules & Transfer Logs
- **HRM Suite**: Employees, Attendance, Leave Policies & Calendar, Attendance-Driven Payroll & Payslip PDF
- **Tasks & Collaboration**: List, Kanban Drag-and-Drop, Calendar, Manager Approvals & Audit Trail
- **Administration**: Master Data Registry, Multi-Currency Master, Organization Setup, RBAC Users & Roles

## Local Development

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```
