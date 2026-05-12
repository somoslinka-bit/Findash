import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | React.ReactNode
  sub?: string | React.ReactNode
  className?: string
  valueClassName?: string
}

export function StatCard({ label, value, sub, className, valueClassName }: StatCardProps) {
  return (
    <div className={cn(
      'bg-card border border-border rounded-xl p-5 space-y-1 hover:border-accent/30 transition-colors duration-200',
      className
    )}>
      <p className="text-xs text-text-secondary font-medium uppercase tracking-wider">{label}</p>
      <p className={cn('text-2xl font-semibold number-font', valueClassName)}>{value}</p>
      {sub && <p className="text-sm text-text-secondary">{sub}</p>}
    </div>
  )
}
