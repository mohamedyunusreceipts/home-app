import { PageSkeleton } from '@/components/ui/page-skeleton'

// Shown at once for any screen without its own loading state.
export default function Loading() {
  return <PageSkeleton cards={4} columns={1} subtitle={false} maxWidth="max-w-2xl" padding="px-[18px] py-4" />
}
