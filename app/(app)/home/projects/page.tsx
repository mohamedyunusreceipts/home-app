import { Card, CardContent } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SectionNav } from '@/components/home/section-nav'
import { AddSheet, EditSheet } from '@/components/home/action-sheets'
import { ProjectFields } from '@/components/home/simple-fields'
import { formatZar, formatProjectStatus } from '@/components/home/format'
import type { HomeProjectRow } from '@/components/home/map'
import {
  addHomeProjectAction,
  deleteHomeProjectAction,
  updateHomeProjectAction,
} from '../actions'

export default async function HomeProjectsPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('home_projects')
    .select('id, household_id, name, status, budget, notes_md, photo_drive_file_ids')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .returns<HomeProjectRow[]>()

  const projects = rows ?? []

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Home projects" backHref="/home" backLabel="Back to House" />
      <SectionNav active="/home/projects" />

      <AddSheet
        label="Add a project"
        title="Add a project"
        action={addHomeProjectAction}
        saved="Project added"
        submitLabel="Add project"
      >
        <ProjectFields />
      </AddSheet>

      <Card>
        <CardContent>
          {projects.length === 0 ? (
            <p className="text-sage-600">No projects yet. Add your first one above.</p>
          ) : (
            <ul className="space-y-3">
              {projects.map((p) => (
                <li
                  key={p.id}
                  className="rounded-md border border-sage-200 bg-cream-50 px-4 py-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 font-medium break-words text-sage-900">{p.name}</p>
                    <span className="shrink-0 rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-medium text-sage-700">
                      {formatProjectStatus(p.status)}
                    </span>
                  </div>
                  {p.notes_md && (
                    <p className="mt-1 text-sm break-words whitespace-pre-wrap text-sage-700">
                      {p.notes_md}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-sage-600">
                      {p.budget != null ? `Budget ${formatZar(p.budget)}` : 'No budget set'}
                    </p>
                    <EditSheet
                      itemName={p.name}
                      title="Edit project"
                      action={updateHomeProjectAction.bind(null, p.id)}
                      onDelete={deleteHomeProjectAction.bind(null, p.id)}
                      deleteLabel="Delete project"
                    >
                      <ProjectFields row={p} />
                    </EditSheet>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
