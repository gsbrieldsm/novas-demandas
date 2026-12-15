import { useId } from 'react'
import clsx from 'clsx'

/**
 * Marca GM tec (brandbook v3): quatro setas, três em bronze (o negócio) e a
 * última em ciano (a tecnologia). No nome, "GM" em Sora Semibold e "tec" em
 * Sora Light, na cor ciano.
 *
 * tone:
 *  - "dark"  → fundo escuro: setas com brilho (screen), "tec" ciano elétrico
 *  - "light" → fundo claro: setas com multiplicar, "tec" ciano profundo
 *  - "white" / "black" → monocromáticas (carimbos, documentos de 1 cor)
 */
type Tone = 'dark' | 'light' | 'white' | 'black'

const SETAS = [
  { x: -42, cor: ['#5E482D', '#7A5D3A'] },
  { x: -12, cor: ['#8C6C44', '#A4825A'] },
  { x: 18, cor: ['#BC996C', '#D9BF98'] },
  { x: 48, cor: ['#2EE6FF', '#12C8F5'] },
]
const PROPORCAO = 172 / 144

const MONO: Partial<Record<Tone, string>> = { white: '#FFFFFF', black: '#0D1114' }

export function GmtecSymbol({
  size = 24,
  tone = 'dark',
  className,
  title,
}: {
  size?: number
  tone?: Tone
  className?: string
  title?: string
}) {
  const id = useId().replace(/:/g, '')
  const mono = MONO[tone]
  const blend = tone === 'light' ? 'multiply' : 'screen'
  return (
    <svg
      viewBox="-84 -72 172 144"
      width={Math.round(size * PROPORCAO)}
      height={size}
      className={clsx('flex-shrink-0 overflow-visible', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {!mono && (
        <defs>
          {SETAS.map((s, i) => (
            <linearGradient key={i} id={`${id}-${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={s.cor[0]} />
              <stop offset="1" stopColor={s.cor[1]} />
            </linearGradient>
          ))}
        </defs>
      )}
      <g style={{ isolation: 'isolate' }}>
        {SETAS.map((s, i) => (
          <path
            key={i}
            d={`M${s.x - 30} -62 L${s.x + 22} 0 L${s.x - 30} 62`}
            fill="none"
            stroke={mono ?? `url(#${id}-${i})`}
            strokeWidth={26}
            style={mono ? undefined : { mixBlendMode: blend }}
          />
        ))}
      </g>
    </svg>
  )
}

/** Nome "GMtec" (sem o símbolo). */
export function GmtecWordmark({
  size = 24,
  tone = 'dark',
  className,
}: {
  size?: number
  tone?: Tone
  className?: string
}) {
  const gm = MONO[tone] ?? (tone === 'light' ? '#0D1114' : '#FFFFFF')
  const tec = MONO[tone] ?? (tone === 'light' ? '#0093B3' : '#2EE6FF')
  return (
    <span
      className={clsx('font-gmtec whitespace-nowrap leading-none', className)}
      style={{ fontSize: size * 1.08, letterSpacing: '-0.035em', color: gm, fontWeight: 600 }}
    >
      GM<span style={{ fontWeight: 300, color: tec }}>tec</span>
    </span>
  )
}

/** Logo completo: símbolo + nome. `size` é a altura do símbolo em px. */
export function GmtecLogo({
  size = 24,
  tone = 'dark',
  className,
  wordmarkClassName,
}: {
  size?: number
  tone?: Tone
  className?: string
  wordmarkClassName?: string
}) {
  return (
    <span className={clsx('inline-flex items-center', className)} style={{ gap: size * 0.34 }} role="img" aria-label="GM tec">
      <GmtecSymbol size={size} tone={tone} />
      <GmtecWordmark size={size} tone={tone} className={wordmarkClassName} />
    </span>
  )
}
