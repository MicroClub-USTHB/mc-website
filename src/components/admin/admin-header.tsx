import Image from "next/image"
import Link from "next/link"

import { AdminNav } from "@/components/admin/admin-nav"
import { ShortcutsHelp } from "@/components/admin/shortcuts/shortcuts-help"
import { SignOutButton } from "@/components/admin/sign-out-button"
import { ThemeSwitcher } from "@/components/admin/theme-switcher"
import { McBadge } from "@/components/ui/mc-badge"
import { roleNav } from "@/config/admin"
import { isStaffRole } from "@/lib/auth/permissions"
import { getSession, homeFor } from "@/lib/auth/session"

const ROLE_LABEL: Record<string, string> = { president: "President", hr: "HR" }

/**
 * Navy bar with the logo, the theme switcher and the signed-in user, above the links to their
 * role's pages.
 */
export async function AdminHeader() {
  const session = await getSession()
  const user = session?.user
  const links = user && !user.mustChangePassword && isStaffRole(user.role) ? roleNav[user.role] : []

  return (
    // Dark theme: a dark card bar (the dark tokens' `primary` is a light blue, under the white logo).
    <header className="bg-primary text-primary-foreground dark:border-b dark:border-border dark:bg-card dark:text-card-foreground">
      <div className="mx-auto flex h-16 max-w-site items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href={user ? homeFor(user) : "/"}
          className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          <Image src="/brand/mc-logo.svg" alt="" width={40} height={28} className="h-7 w-auto" />
          <span className="header-xs font-heading">Admin</span>
        </Link>
        <div className="flex items-center gap-3">
          {user && (
            <>
              <span className="hidden paragraph-sm sm:inline">{user.name}</span>
              {user.role && ROLE_LABEL[user.role] && (
                <McBadge variant="secondary" className="hidden sm:inline-flex">
                  {ROLE_LABEL[user.role]}
                </McBadge>
              )}
            </>
          )}
          {/* The shortcuts are those of the HR pages. */}
          {user?.role === "hr" && links.length > 0 && <ShortcutsHelp />}
          <ThemeSwitcher />
          {user && <SignOutButton />}
        </div>
      </div>
      {links.length > 0 && <AdminNav links={links} />}
    </header>
  )
}
