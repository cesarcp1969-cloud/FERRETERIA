---
Task ID: 1
Agent: main
Task: Fix category image upload - "Actualizar" button not working when uploading an image

Work Log:
- Investigated the issue: user reported that when uploading an image in categories, the "Actualizar" (update) button doesn't work
- Found root cause: Prisma client was stale - it didn't include the `imageUrl` field, causing:
  1. GET /api/categories not returning `imageUrl` field in responses
  2. PUT /api/categories/[id] failing silently when trying to update `imageUrl` (500 error)
  3. The form submission appeared to not work because the API returned errors
- Regenerated Prisma client with `bun run db:push` and cleared `.next` cache
- Updated category-form.tsx with improvements:
  - Better error recovery: when upload fails, revert to previous imageUrl/preview instead of clearing
  - Better button UX: show "Guardando..." and "Subiendo imagen..." states instead of just disabling
  - Reset file input properly when dialog opens/closes
  - Prevent submit while image is still uploading with a warning toast
  - Disable remove image button during upload
- Tested all three APIs successfully: GET categories (with imageUrl), POST upload, PUT category with imageUrl

Stage Summary:
- Root cause: stale Prisma client cache after schema migration (added imageUrl field)
- Fix: regenerated Prisma client + cleared .next cache + improved form error handling
- All APIs verified working: categories now return imageUrl, upload creates files, PUT saves imageUrl
