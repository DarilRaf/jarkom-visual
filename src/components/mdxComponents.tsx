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
  h2: ({ children }: ComponentPropsWithoutRef<'h2'>) => (
    <h2
      id={slugify(textOf(Children.toArray(children)))}
      className="mt-8 mb-3 scroll-mt-4 border-b border-slate-700 pb-1 text-lg font-semibold text-amber-300 first:mt-0"
    >
      {children}
    </h2>
  ),
  h3: (p: ComponentPropsWithoutRef<'h3'>) => <h3 className="mt-5 mb-2 font-semibold text-slate-100" {...p} />,
  p: (p: ComponentPropsWithoutRef<'p'>) => <p className="my-3 leading-relaxed text-slate-300" {...p} />,
  ul: (p: ComponentPropsWithoutRef<'ul'>) => <ul className="my-3 list-disc space-y-1.5 pl-5 text-slate-300" {...p} />,
  ol: (p: ComponentPropsWithoutRef<'ol'>) => <ol className="my-3 list-decimal space-y-1.5 pl-5 text-slate-300" {...p} />,
  strong: (p: ComponentPropsWithoutRef<'strong'>) => <strong className="font-semibold text-slate-100" {...p} />,
  code: (p: ComponentPropsWithoutRef<'code'>) => (
    <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em] text-sky-300" {...p} />
  ),
  pre: (p: ComponentPropsWithoutRef<'pre'>) => (
    <pre
      className="my-4 overflow-x-auto rounded-md border border-slate-800 bg-slate-900 p-3 text-[13px] leading-relaxed [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-slate-200"
      {...p}
    />
  ),
  table: (p: ComponentPropsWithoutRef<'table'>) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm" {...p} />
    </div>
  ),
  th: (p: ComponentPropsWithoutRef<'th'>) => (
    <th className="border border-slate-700 bg-slate-800 px-2 py-1.5 text-left font-semibold text-slate-100" {...p} />
  ),
  td: (p: ComponentPropsWithoutRef<'td'>) => <td className="border border-slate-700 px-2 py-1.5 text-slate-300" {...p} />,
  a: (p: ComponentPropsWithoutRef<'a'>) => <a className="text-sky-400 underline" target="_blank" rel="noreferrer" {...p} />,
}
