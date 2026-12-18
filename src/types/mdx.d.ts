declare module '*.mdx' {
  import type { MDXProps } from 'mdx/types'
  import type { NodeMeta } from '../content/schema'
  export const frontmatter: NodeMeta
  export default function MDXContent(props: MDXProps): JSX.Element
}
