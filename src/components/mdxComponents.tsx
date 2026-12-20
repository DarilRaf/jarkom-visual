import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Children, isValidElement } from 'react'

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

/** Styling isi MDX di side panel (tanpa plugin typography biar ringan). */
export const mdxComponents = {
  h2: ({ children }: ComponentPropsWithoutRef<'h2'>) => {
    const id = slugify(textOf(Children.toArray(children)))
    const trap = id === 'jebakan-ujian'
    return (
      <h2
        id={id}
        className={`mt-9 mb-3 inline-block scroll-mt-4 rounded-md border-2 border-ink px-2.5 py-0.5 font-display text-lg font-extrabold text-ink shadow-[2px_2px_0_0_var(--color-ink)] first:mt-0 ${
          trap ? '-rotate-1 bg-rose-100' : 'bg-hi'
        }`}
      >
        {trap && <span aria-hidden>⚠ </span>}
        {children}
      </h2>
    )
  },
  h3: (p: ComponentPropsWithoutRef<'h3'>) => <h3 className="mt-5 mb-2 font-display font-bold text-ink" {...p} />,
  p: (p: ComponentPropsWithoutRef<'p'>) => <p className="my-3 leading-relaxed text-ink-2" {...p} />,
  ul: (p: ComponentPropsWithoutRef<'ul'>) => <ul className="my-3 list-disc space-y-1.5 pl-5 text-ink-2" {...p} />,
  ol: (p: ComponentPropsWithoutRef<'ol'>) => <ol className="my-3 list-decimal space-y-1.5 pl-5 text-ink-2" {...p} />,
  strong: (p: ComponentPropsWithoutRef<'strong'>) => <strong className="font-bold text-ink" {...p} />,
  code: (p: ComponentPropsWithoutRef<'code'>) => (
    <code className="rounded border border-line bg-card px-1 py-px font-mono text-[0.82em] text-ink" {...p} />
  ),
  pre: (p: ComponentPropsWithoutRef<'pre'>) => (
    <pre
      className="my-4 overflow-x-auto rounded-lg border-2 border-ink bg-card p-3 text-[13px] leading-relaxed shadow-[2px_2px_0_0_var(--color-ink)] [&>code]:border-0 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-ink"
      {...p}
    />
  ),
  table: (p: ComponentPropsWithoutRef<'table'>) => (
    <div className="my-4 overflow-x-auto rounded-lg border-2 border-ink bg-card shadow-[2px_2px_0_0_var(--color-ink)]">
      <table className="w-full border-collapse text-sm" {...p} />
    </div>
  ),
  th: (p: ComponentPropsWithoutRef<'th'>) => (
    <th className="border-b-2 border-ink bg-wash px-2 py-1.5 text-left font-bold text-ink not-first:border-l not-first:border-l-line" {...p} />
  ),
  td: (p: ComponentPropsWithoutRef<'td'>) => <td className="border-t border-line px-2 py-1.5 text-ink-2 not-first:border-l" {...p} />,
  a: (p: ComponentPropsWithoutRef<'a'>) => <a className="font-bold underline decoration-hi decoration-[3px] underline-offset-2 hover:bg-hi" target="_blank" rel="noreferrer" {...p} />,
}
