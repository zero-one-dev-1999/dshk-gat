import { LoaderCircle } from 'lucide-react'

import { cn } from '@/Lib/utils'

// Suspense fallback'i tarjima yuklanmasdan oldin ham chiqadi — shuning uchun matnsiz
export default function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn('flex items-center justify-center text-muted-foreground', fullScreen ? 'h-svh' : 'h-64')}
    >
      <LoaderCircle className="size-6 animate-spin" />
    </div>
  )
}
