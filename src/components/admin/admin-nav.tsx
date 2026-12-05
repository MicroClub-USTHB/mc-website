"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import type { AdminLink } from "@/config/admin"
import { cn } from "@/lib/utils"

/** Links under the header bar, between the pages of the signed-in role. */
export function AdminNav({ links }: { links: AdminLink[] }) {
  const pathname = usePathname()
  const within = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const isActive = (link: AdminLink) =>
    link.children ? link.children.some((child) => within(child.href)) : within(link.href)
  const children = links.find(isActive)?.children

  return (
    <nav
      aria-label="Admin pages"
      className="border-t border-primary-foreground/15 dark:border-border"
    >
      <ul className="mx-auto flex max-w-site gap-1 overflow-x-auto px-4 py-2 sm:px-8">
        {links.map((link) => {
          const active = isActive(link)
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-1.5 paragraph-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  // Dark theme: on the header's dark card bar (see `AdminHeader`).
                  active
                    ? "bg-primary-foreground text-primary dark:bg-accent dark:text-accent-foreground"
                    : "text-primary-foreground hover:bg-primary-foreground/15 dark:text-foreground dark:hover:bg-accent",
                )}
              >
                {link.label}
              </Link>
            </li>
          )
        })}
      </ul>
      {children && (
        <ul className="mx-auto flex max-w-site gap-4 overflow-x-auto px-7 pb-2 sm:px-11">
          {children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                aria-current={within(child.href) ? "page" : undefined}
                className={cn(
                  "block rounded-sm paragraph-sm whitespace-nowrap underline-offset-8 outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  within(child.href) ? "font-semibold underline" : "opacity-80 hover:opacity-100",
                )}
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  )
}
