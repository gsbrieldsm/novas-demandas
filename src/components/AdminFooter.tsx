'use client'

import { GmtecLogo } from '@/components/GmtecLogo'

export function AdminFooter() {
  return (
    <footer
      className="mt-auto px-8 py-6 flex items-center justify-between"
      style={{
        background: 'var(--gm-hero)',
      }}
    >
      <div className="flex items-center gap-3">
        <GmtecLogo size={26} />
      </div>
      <p className="text-xs" style={{ color: 'rgb(var(--gm-muted))' }}>
        Tecnologia que trabalha por você.
      </p>
    </footer>
  )
}
