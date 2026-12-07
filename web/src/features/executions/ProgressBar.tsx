export function ProgressBar({ className, label, value }: { className?: string; label: string; value: number }) {
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value}
      className={`progress-track${className ? ` ${className}` : ''}`}
      role="progressbar"
    >
      <span style={{ width: `${value}%` }} />
    </div>
  )
}
