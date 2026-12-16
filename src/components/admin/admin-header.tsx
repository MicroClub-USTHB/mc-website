import Link from "next/link"

import { AdminNav } from "@/components/admin/admin-nav"
import { ShortcutsHelp } from "@/components/admin/shortcuts/shortcuts-help"
import { SignOutButton } from "@/components/admin/sign-out-button"
import { ThemeSwitcher } from "@/components/admin/theme-switcher"
import { roleNav } from "@/config/admin"
import { isStaffRole } from "@/lib/auth/permissions"
import { getSession, homeFor } from "@/lib/auth/session"

const ROLE_LABEL: Record<string, string> = { president: "President", hr: "HR" }

/**
 * Quiet bar with the logo, the theme switcher and the signed-in user, above the links to their
 * role's pages: the page's content, not the chrome, carries the colour.
 */
export async function AdminHeader() {
  const session = await getSession()
  const user = session?.user
  const links = user && !user.mustChangePassword && isStaffRole(user.role) ? roleNav[user.role] : []

  return (
    <header className="border-b border-border bg-background text-foreground">
      <div className="mx-auto flex h-16 max-w-site items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href={user ? homeFor(user) : "/"}
          className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          {/* The logo file is white (for the site's blue bars): drawn here as a mask in `primary`. */}
          <span
            aria-hidden
            className="h-7 w-10 bg-primary mask-[url(/brand/mc-logo.svg)] mask-contain mask-center mask-no-repeat"
          />
          <span className="header-xs font-heading">Admin</span>
        </Link>
        <div className="flex items-center gap-3">
          {user && (
            <>
              <span className="hidden paragraph-sm text-muted-foreground sm:inline">
                {user.name}
                {user.role && ROLE_LABEL[user.role] && ` · ${ROLE_LABEL[user.role]}`}
              </span>
            </>
          )}
          {links.length > 0 && <ShortcutsHelp />}
          <ThemeSwitcher />
          {user && <SignOutButton />}
        </div>
      </div>
      {links.length > 0 && <AdminNav links={links} />}
    </header>
  )
}
