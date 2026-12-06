import { getCollections, getFacets } from "@/lib/api";
import { HeaderBar, type MegaMenu } from "./HeaderBar";

const MEGA_SLUGS = ["ready-to-wear", "unstitched"];

export async function SiteHeader() {
  const collections = await getCollections().catch(() => []);
  const menus: Record<string, MegaMenu> = {};
  await Promise.all(
    MEGA_SLUGS.map(async (slug) => {
      const facets = await getFacets(slug);
      const c = collections.find((x) => x.slug === slug);
      menus[slug] = {
        fabrics: facets.fabrics,
        pieces: facets.piece_counts,
        cover: c?.cover_image ?? null,
        title: c?.title ?? slug,
      };
    })
  );
  return <HeaderBar menus={menus} />;
}
