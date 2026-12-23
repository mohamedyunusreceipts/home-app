import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { formatQty } from '@/components/food/format'
import { normaliseUrl } from '@/components/home/url'
import type { RecipeIngredientRow, RecipeRow } from '@/components/food/types'
import { RecipeActions, RecipePhoto } from './recipe-actions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) notFound()

  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const [recipeResult, ingredientResult] = await Promise.all([
    supabase
      .from('recipes')
      .select(
        'id, name, photo_drive_file_id, servings, prep_min, cook_min, instructions_md, source_url, tags',
      )
      .eq('household_id', householdId)
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle<Omit<RecipeRow, 'household_id' | 'created_at'>>(),
    supabase
      .from('recipe_ingredients')
      .select('id, name, qty, unit')
      .eq('household_id', householdId)
      .eq('recipe_id', id)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .returns<Pick<RecipeIngredientRow, 'id' | 'name' | 'qty' | 'unit'>[]>(),
  ])
  // Don't offer an edit form with the ingredients missing: saving would drop them.
  if (recipeResult.error || ingredientResult.error) throw new Error('Could not load the recipe.')
  const recipe = recipeResult.data
  if (!recipe) notFound()

  const ingredients = ingredientResult.data ?? []
  const source = normaliseUrl(recipe.source_url)
  const facts = [
    recipe.servings ? `${recipe.servings} servings` : null,
    recipe.prep_min != null ? `${recipe.prep_min} min prep` : null,
    recipe.cook_min != null ? `${recipe.cook_min} min cook` : null,
    ...recipe.tags,
  ].filter(Boolean)

  return (
    <main className="min-h-screen px-4 pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl space-y-5">
        <ScreenHeader title={recipe.name} backHref="/food/recipes" backLabel="Back to Recipes" />

        {facts.length > 0 && <p className="-mt-3 text-sage-600">{facts.join(' · ')}</p>}
        {recipe.photo_drive_file_id && <RecipePhoto fileId={recipe.photo_drive_file_id} />}

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Ingredients</CardTitle>
          </CardHeader>
          <CardContent>
            {ingredients.length === 0 ? (
              <p className="text-sage-600">No ingredients saved.</p>
            ) : (
              <ul className="space-y-1.5 text-base text-sage-900">
                {ingredients.map((i) => (
                  <li key={i.id} className="break-words">
                    {i.name}
                    {formatQty(i.qty, i.unit) && (
                      <span className="text-sage-500"> · {formatQty(i.qty, i.unit)}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Method</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recipe.instructions_md ? (
              <p className="text-base break-words whitespace-pre-wrap text-sage-900">
                {recipe.instructions_md}
              </p>
            ) : (
              <p className="text-sage-600">No instructions saved.</p>
            )}
            {source && (
              <a
                href={source}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center font-medium text-terracotta-700 underline"
              >
                Open the original recipe
              </a>
            )}
          </CardContent>
        </Card>

        <RecipeActions recipe={{ ...recipe, ingredients }} />
      </div>
    </main>
  )
}
