---
trigger: glob
globs: "src/app/**/*.tsx, src/components/**/*.tsx, src/components/**/*.tsx, src/server/**/*.ts, src/shared/**/*.ts, src/app/api/**/*.ts, drizzle/**/*.sql"
---

# Performance decision guide

Performance is a selection process, not a checklist. Inspect the relevant code path and expected data size first. Apply the smallest technique that addresses a demonstrated or credible bottleneck; record cache invalidation, consistency, and operational costs where relevant.

## Frontend options

- Rendering: React Server Components, Streaming SSR, Suspense boundaries, PPR, SSG, ISR, route groups, parallel/intercepting routes.
- Loading cost: `next/dynamic`, code splitting, tree shaking, bundle analysis, `next/image` with modern formats, `next/font`, and link prefetching.
- Runtime work: React Compiler or targeted memoization, list virtualization, debouncing, throttling, optimistic UI, client caching with the repository's chosen library, and Web Workers for CPU-heavy work.
- Visual stability: reserve media/layout space and avoid layout shifts. Prefer composited `transform` and `opacity` motion; honor reduced motion.

## Backend and data options

- Next.js Data/Full Route caches, request memoization (`React.cache`), `use cache`/supported cache APIs, and targeted revalidation.
- Route handlers, server actions, middleware, and Edge Runtime only where their runtime and caching semantics fit the operation.
- Database indexes, connection pooling, selected columns, eager loading/DataLoader for N+1 patterns, cursor pagination, and parallel independent reads.
- Redis/Upstash or CDN caching only with a concrete key, tenant boundary, freshness, invalidation, and failure policy.
- Read replicas, background queues/jobs, payload compression, streaming responses, and rate limiting only when the workload or product behavior needs them.

## Decision order

1. Check existing architecture and measurements/volume assumptions.
2. Consult this catalogue and the local `ui-ux-pro-max` React performance guidance for a directly relevant option.
3. Prefer a small implementation with explicit lifecycle and failure behavior.
4. If the decision depends on current external product/library behavior, use web research only if the user has enabled or requested it. If web search is disabled, leave the fact unverified and ask or choose a stable repository-supported option.
