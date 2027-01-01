import React from 'react'
import { Card, type CardProps } from 'antd'
import { motion } from 'framer-motion'
import { useTheme } from '../hooks/useTheme'

export interface AppCardProps extends CardProps {
  animated?: boolean
  hoverable?: boolean
  subtitle?: React.ReactNode
}

export const AppCard: React.FC<AppCardProps> = ({
  animated = true,
  hoverable = false,
  subtitle,
  title,
  style,
  children,
  ...props
}) => {
  const { tokens } = useTheme()

  const resolvedTitle = subtitle ? (
    <div>
      <div>{title}</div>
      <div style={{ fontSize: 12, fontWeight: 400, color: tokens.colors.textSecondary, marginTop: 2 }}>
        {subtitle}
      </div>
    </div>
  ) : (
    title
  )

  const card = (
    <Card
      hoverable={hoverable}
      title={resolvedTitle}
      style={{
        background: tokens.colors.surface,
        borderColor: tokens.colors.border,
        borderRadius: tokens.radii.lg,
        boxShadow: tokens.shadows.xs,
        ...style,
      }}
      {...props}
    >
      {children}
    </Card>
  )

  if (!animated) return card

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
    >
      {card}
    </motion.div>
  )
}
