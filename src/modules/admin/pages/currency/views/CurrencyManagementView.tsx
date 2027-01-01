import React, { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Col, Form, Input, InputNumber, Popconfirm, Row, Space, Switch, Tag } from 'antd'
import { CheckCircle2, Coins, Edit3, Plus, RefreshCw, Star, Trash2 } from 'lucide-react'
import {
  AppCard,
  AppDrawer,
  AppKpiCard,
  AppPageHeader,
  AppStatusBadge,
  AppTable,
  useTheme,
} from '../../../../../design-system'
import { useAuth } from '../../../../../platform/useAuth'
import type { CurrencyRecord } from '../model/currency.types'
import { useCurrencyManagementViewModel } from '../viewModel/useCurrencyManagementViewModel'

export const CurrencyManagementView: React.FC = () => {
  const { tokens } = useTheme()
  const { can } = useAuth()
  const vm = useCurrencyManagementViewModel()

  const canInsert = can.insert('/admin/currencies')
  const canEdit = can.edit('/admin/currencies')
  const canDelete = can.delete('/admin/currencies')

  const columns = useMemo<ColumnDef<CurrencyRecord, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <Space size={6}>
            <strong>{row.original.code}</strong>
            {row.original.isBase && <Tag color="blue">DEFAULT BASE</Tag>}
          </Space>
        ),
      },
      { accessorKey: 'name', header: 'Currency Name' },
      {
        accessorKey: 'symbol',
        header: 'Symbol',
        cell: ({ row }) => <Tag>{row.original.symbol}</Tag>,
      },
      {
        accessorKey: 'exchangeRate',
        header: `Rate (1 ${vm.baseCurrency?.code || 'EUR'} =) `,
        cell: ({ row }) => <strong>{Number(row.original.exchangeRate).toFixed(4)}</strong>,
      },
      {
        accessorKey: 'decimalPlaces',
        header: 'Decimals',
        cell: ({ row }) => row.original.decimalPlaces ?? 2,
      },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <AppStatusBadge status={row.original.active !== false ? 'ACTIVE' : 'INACTIVE'} />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size="small">
            {canEdit && !row.original.isBase && (
              <Button
                size="small"
                icon={<Star size={13} />}
                onClick={() => vm.handleSetDefault(row.original)}
              >
                Set Default
              </Button>
            )}
            {canEdit && (
              <Button
                size="small"
                icon={<Edit3 size={13} />}
                onClick={() => vm.openEditDrawer(row.original)}
              >
                Edit
              </Button>
            )}
            {canDelete && !row.original.isBase && (
              <Popconfirm
                title={`Delete ${row.original.code}?`}
                onConfirm={() => vm.handleDelete(row.original)}
              >
                <Button size="small" danger icon={<Trash2 size={13} />} />
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ],
    [vm, canEdit, canDelete]
  )

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Multi-Currency & Exchange Rates"
        subtitle="Configure supported currencies, base currency (default EUR), and live conversion rates"
        breadcrumbs={[{ title: 'Administration' }, { title: 'Currency & Exchange Rates' }]}
        actions={
          <Space wrap>
            <Button icon={<RefreshCw size={14} />} loading={vm.loading} onClick={vm.loadCurrencies}>
              Refresh
            </Button>
            {canInsert && (
              <Button type="primary" icon={<Plus size={14} />} onClick={vm.openCreateDrawer}>
                Add Currency
              </Button>
            )}
          </Space>
        }
      />

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} md={8}>
          <AppKpiCard
            label="Default Base Currency"
            value={`${vm.baseCurrency?.code || 'EUR'} (${vm.baseCurrency?.symbol || '€'})`}
            delta={vm.baseCurrency?.name || 'Euro'}
            icon={<Star size={16} />}
            accentColor={tokens.colors.primaryNavy}
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <AppKpiCard
            label="Total Configured Currencies"
            value={vm.currencies.length}
            delta="Multi-currency enabled"
            icon={<Coins size={16} />}
            accentColor={tokens.colors.accentTeal}
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <AppKpiCard
            label="Active Currencies"
            value={vm.currencies.filter((c) => c.active !== false).length}
            delta="Available in global switcher"
            deltaTone="success"
            icon={<CheckCircle2 size={16} />}
            accentColor={tokens.colors.success}
          />
        </Col>
      </Row>

      <AppCard title="Currency Exchange Rate Registry" styles={{ body: { padding: 0 } }}>
        <AppTable
          columns={columns}
          data={vm.filteredCurrencies}
          loading={vm.loading}
          searchValue={vm.table.search}
          onSearchChange={vm.table.setSearch}
          searchPlaceholder="Search currency code, name, symbol..."
        />
      </AppCard>

      <AppDrawer
        open={vm.drawerOpen}
        onClose={vm.closeDrawer}
        title={vm.editingCurrency ? `Edit Currency · ${vm.editingCurrency.code}` : 'Add New Currency'}
        subtitle="Exchange rates are relative to the default base currency"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={vm.closeDrawer}>Cancel</Button>
            <Button type="primary" loading={vm.saving} onClick={vm.handleSave}>
              Save Currency
            </Button>
          </Space>
        }
      >
        <Form form={vm.form} layout="vertical">
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="code"
                label="Currency Code (ISO)"
                rules={[{ required: true, message: 'Code is required (e.g. EUR, USD, BDT)' }]}
              >
                <Input placeholder="e.g. BDT" maxLength={10} disabled={Boolean(vm.editingCurrency)} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="symbol"
                label="Currency Symbol"
                rules={[{ required: true, message: 'Symbol is required' }]}
              >
                <Input placeholder="e.g. ৳, €, $" maxLength={10} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="name"
            label="Currency Name"
            rules={[{ required: true, message: 'Name is required' }]}
          >
            <Input placeholder="e.g. Bangladeshi Taka" />
          </Form.Item>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="exchangeRate"
                label={`Exchange Rate (1 ${vm.baseCurrency?.code || 'EUR'} =)`}
                rules={[{ required: true, message: 'Exchange rate is required' }]}
              >
                <InputNumber min={0.000001} step={0.01} precision={6} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="decimalPlaces" label="Decimal Places">
                <InputNumber min={0} max={4} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="isBase" label="Default Base Currency" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="active" label="Active" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} placeholder="Optional rate source or remarks" />
          </Form.Item>
        </Form>
      </AppDrawer>
    </div>
  )
}

export default CurrencyManagementView
