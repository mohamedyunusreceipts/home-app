/**
 * A garment photo filling its (relatively positioned) parent. Photos live in the
 * household's Drive, so they load through the authenticated thumbnail route. The
 * empty alt keeps a failed load invisible, leaving the parent's placeholder.
 */
export function ItemPhoto({
  driveFileId,
  size = 400,
}: {
  driveFileId: string | null
  size?: number
}) {
  if (!driveFileId) return null
  return (
    // next/image can't be used: its optimiser fetches without the user's session.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/drive/thumb/${encodeURIComponent(driveFileId)}?size=${size}`}
      alt=""
      loading="lazy"
      className="absolute inset-0 size-full object-cover"
    />
  )
}
