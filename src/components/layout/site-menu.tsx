import { MenuBar } from "@/components/site-menu/menu-bar"
import { MenuProvider } from "@/components/site-menu/menu-context"
import { MenuLink } from "@/components/site-menu/menu-link"
import { MenuPanel } from "@/components/site-menu/menu-panel"
import { PageWordmark } from "@/components/site-menu/page-wordmark"
import { RegistrationsCorner } from "@/components/site-menu/registrations-corner"
import { menuLinks, siteConfig, siteRoutes } from "@/config/site"
import { serverRenderTime } from "@/lib/registrations/window"

/**
 * Site header with the hamburger menu (Figma "Menu Bar"), like wondermake.xyz:
 * - a "MICRO CLUB" wordmark sits in the page next to the toggle and scrolls away with it,
 * - the registrations button sits at the other end of the bar,
 * - once it has passed the toggle, a compact MC mark slides out from behind the fixed toggle,
 * - the toggle opens a full-screen panel of section links that wipes in from the left.
 *
 * Server Component: the header, home links and navigation are in the server-rendered HTML;
 * only state and animations live in the client islands.
 */
export function SiteMenu() {
  const homeLabel = `${siteConfig.name} home`

  return (
    <MenuProvider>
      <PageWordmark label={homeLabel} />
      {/* The page's render time: the countdown is in the server HTML (see `revalidate` on `/`). */}
      <RegistrationsCorner renderedAt={serverRenderTime()} />
      <MenuBar homeLabel={homeLabel} />
      <MenuPanel>
        <ul className="mx-auto max-w-site px-(--menu-left) pt-[calc(var(--menu-top)+var(--menu-size))] pb-8">
          {menuLinks.map((link) => (
            <li key={link.id}>
              <MenuLink sectionId={link.id}>{link.label}</MenuLink>
            </li>
          ))}
          <li>
            <MenuLink page={siteRoutes.blogs}>Blog</MenuLink>
          </li>
        </ul>
      </MenuPanel>
    </MenuProvider>
  )
}
