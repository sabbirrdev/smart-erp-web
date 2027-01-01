import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Checkbox, Divider, Form, Input, Space, Typography } from 'antd'
import { motion } from 'framer-motion'
import { ArrowRight, Lock, User } from 'lucide-react'
import { authApi } from '../../services/api'
import { jwtAuthStore } from '../../platform/jwtAuthStore'
import { useTheme } from '../../design-system'
import { BrandLogo } from '../../core/layout/BrandLogo'
import { useBranding } from '../../core/branding/BrandingContext'

const { Title, Text } = Typography

export default function LoginPage() {
  const navigate = useNavigate()
  const { tokens } = useTheme()
  const { branding } = useBranding()
  const [form] = Form.useForm()
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (jwtAuthStore.isAuthenticated()) {
      navigate('/dashboard', { replace: true })
    }
  }, [navigate])

  const handleLogin = async (values: { username: string; password: string }) => {
    setError('')
    setLoading(true)
    try {
      const res = await authApi.signIn({
        username: values.username.trim(),
        password: values.password,
      })
      jwtAuthStore.login(res)
      navigate('/', { replace: true })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      if (
        msg.includes('401') ||
        msg.toLowerCase().includes('unauthorized') ||
        msg.toLowerCase().includes('invalid')
      ) {
        setError('Invalid username or password. Please try again.')
      } else if (
        msg.includes('Failed to fetch') ||
        msg.includes('NetworkError') ||
        msg.toLowerCase().includes('server') ||
        msg.includes('500')
      ) {
        setError('Backend server offline. Please ensure backend is running at http://localhost:8080.')
      } else {
        setError(msg || 'Login failed. Please check credentials and try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const quickFill = (username: string, password: string) => {
    form.setFieldsValue({ username, password })
    setError('')
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: tokens.colors.background,
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        style={{ width: '100%', maxWidth: 420 }}
      >
        <Card
          style={{
            borderRadius: tokens.radii.lg,
            borderColor: tokens.colors.border,
            boxShadow: tokens.shadows.md,
          }}
          styles={{ body: { padding: 28 } }}
        >
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: 12 }}>
              <BrandLogo size={52} />
            </div>
            <Title level={4} style={{ margin: 0, fontWeight: 700, color: tokens.colors.text }}>
              {branding.companyName || 'ZANJ ERP'}
            </Title>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {branding.companyCode || 'Enterprise Resource Planning'} · Sign in to continue
            </Text>
          </div>

          {error && (
            <Alert
              type="error"
              message={error}
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          <Form
            form={form}
            layout="vertical"
            onFinish={handleLogin}
            requiredMark={false}
          >
            <Form.Item
              name="username"
              label="Username"
              rules={[{ required: true, message: 'Username is required' }]}
            >
              <Input
                size="large"
                prefix={<User size={15} style={{ color: tokens.colors.textMuted }} />}
                placeholder="Enter username"
                autoComplete="username"
                disabled={loading}
                autoFocus
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: 'Password is required' }]}
            >
              <Input.Password
                size="large"
                prefix={<Lock size={15} style={{ color: tokens.colors.textMuted }} />}
                placeholder="Enter password"
                autoComplete="current-password"
                disabled={loading}
              />
            </Form.Item>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)}>
                Remember me
              </Checkbox>
              <Button
                type="link"
                size="small"
                style={{ padding: 0 }}
                onClick={() => setError('Please contact your System Administrator to reset your password.')}
              >
                Forgot password?
              </Button>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              icon={!loading ? <ArrowRight size={15} /> : undefined}
              iconPosition="end"
            >
              Sign In
            </Button>
          </Form>

          <Divider plain style={{ margin: '18px 0 12px', fontSize: 11.5, color: tokens.colors.textSecondary }}>
            QUICK ENTERPRISE LOGIN
          </Divider>

          <Space style={{ width: '100%', justifyContent: 'center' }}>
            <Button size="small" onClick={() => quickFill('admin', 'Admin@123')}>
              Admin (admin)
            </Button>
            <Button size="small" onClick={() => quickFill('sabbir', 'Admin@123')}>
              CEO (sabbir)
            </Button>
          </Space>

          <div style={{ marginTop: 20, textAlign: 'center' }}>
            <Text type="secondary" style={{ fontSize: 11.5 }}>
              MSR Technologies Ltd. © 2026 · ZANJ ERP
            </Text>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
