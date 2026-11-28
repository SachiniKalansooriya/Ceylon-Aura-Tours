import { prisma } from "@/lib/prisma";

/**
 * Old slugs are kept so renamed package/destination URLs 301 to the new one
 * instead of returning 404 and losing their links and ranking.
 *
 * Each row points at the record's id (not its slug), so a chain of renames
 * (a → b → c) always resolves to the current slug in a single hop.
 */
export type SlugKind = "package" | "destination";

/** Call after a record's slug changed from `oldSlug` to `newSlug`. */
export async function rememberOldSlug(kind: SlugKind, targetId: string, oldSlug: string, newSlug: string) {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return;
  await prisma.$transaction([
    // The new slug is live again, so it must no longer redirect anywhere.
    prisma.slugRedirect.deleteMany({ where: { kind, oldSlug: newSlug } }),
    prisma.slugRedirect.upsert({
      where: { kind_oldSlug: { kind, oldSlug } },
      create: { kind, oldSlug, targetId },
      update: { targetId },
    }),
  ]);
}

/** Call after a record is deleted, so its old URLs return 404 instead of redirecting nowhere. */
export async function forgetSlugsFor(kind: SlugKind, targetId: string) {
  await prisma.slugRedirect.deleteMany({ where: { kind, targetId } });
}

/** Current slug of the published record an old slug belonged to, or null. */
export async function resolveOldSlug(kind: SlugKind, slug: string): Promise<string | null> {
  const redirect = await prisma.slugRedirect.findUnique({ where: { kind_oldSlug: { kind, oldSlug: slug } } });
  if (!redirect) return null;
  const where = { id: redirect.targetId, published: true };
  const target =
    kind === "package"
      ? await prisma.package.findFirst({ where, select: { slug: true } })
      : await prisma.destination.findFirst({ where, select: { slug: true } });
  return target && target.slug !== slug ? target.slug : null;
}
