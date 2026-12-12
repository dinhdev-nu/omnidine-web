import { Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "@/components/theme-context"

type FooterNavLink = {
  label: string
  href: string
  target: "_blank" | "_self"
}

type SocialLink = {
  alt: string
  href: string
  src: string
}

const FOOTER_LINKS: FooterNavLink[] = [
  { label: "Tài liệu", href: "/#features", target: "_self" },
  { label: "Hỗ trợ", href: "/#support", target: "_self" },
  {
    label: "Chính sách bảo mật",
    href: "/#support",
    target: "_self",
  },
  {
    label: "Điều Khoản",
    href: "/#support",
    target: "_self",
  },
]

const SOCIAL_LINKS: SocialLink[] = [
  {
    alt: "GitHub",
    href: "/#github",
    src: "/assets/home/landing-icon-01.svg",
  },
  {
    alt: "X",
    href: "/#x",
    src: "/assets/home/landing-icon-02.svg",
  },
  {
    alt: "Discord",
    href: "/#discord",
    src: "/assets/home/landing-icon-03.svg",
  },
  {
    alt: "Linkedin",
    href: "/#linkedin",
    src: "/assets/home/landing-icon-04.svg",
  },
]

function FooterTextLink({ link }: { link: FooterNavLink }) {
  return (
    <a
      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2 font-light tracking-tight text-muted-foreground hover:text-foreground"
      href={link.href}
      target={link.target}
    >
      {link.label}
    </a>
  )
}

function SocialIconLink({ link }: { link: SocialLink }) {
  return (
    <li className="shrink-0 sm:first:ml-auto">
      <a
        aria-label={link.alt}
        className="flex size-11 shrink-0 items-center justify-center rounded-full font-normal hover:brightness-75 dark:brightness-50 dark:hover:brightness-75"
        href={link.href}
        target="_blank"
      >
        <img
          alt={link.alt}
          decoding="async"
          height={24}
          loading="lazy"
          src={link.src}
          style={{ color: "transparent" }}
          width={24}
        />
      </a>
    </li>
  )
}

const themes = [
  { value: "light", icon: Sun, label: "Giao diện sáng" },
  { value: "system", icon: Monitor, label: "Giao diện theo hệ thống" },
  { value: "dark", icon: Moon, label: "Giao diện tối" },
] as const

export default function LandingFooter() {
  const { theme, setTheme } = useTheme()

  return (
    <>
      <footer className="border-t border-border py-16">
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-2 grid-rows-[auto_auto_auto] place-items-start items-center gap-y-7 px-6 sm:grid-cols-[1fr_auto_1fr] sm:grid-rows-2 sm:gap-x-3 sm:gap-y-16">
          <a
            aria-label="Trang chủ OmniDine"
            href="/"
            className="inline-flex min-h-11 items-center rounded-full"
          >
            <img
              alt="OmniDine"
              className="h-6 w-auto max-w-[200px] object-contain dark:invert"
              decoding="async"
              height={20}
              src="/assets/home/brand-logo.png"
              width={121}
            />
          </a>
          <nav className="col-start-1 row-start-2 flex flex-col gap-x-2 gap-y-3 self-center sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:flex-row sm:items-center sm:place-self-center md:gap-x-4 lg:gap-x-8">
            {FOOTER_LINKS.map((link) => (
              <FooterTextLink key={link.label} link={link} />
            ))}
          </nav>
          <div className="col-start-2 row-start-1 flex items-center gap-3 self-center justify-self-end sm:col-span-1 sm:col-start-3 sm:row-start-1">
            <p className="hidden text-muted-foreground sm:block">Giao Diện</p>
            <div className="flex gap-0.5 rounded-full border border-border bg-background p-1 text-center">
              {themes.map(({ value, icon: Icon, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-label={label}
                  aria-pressed={theme === value}
                  onClick={() => setTheme(value)}
                  className="flex size-11 items-center justify-center rounded-full text-secondary-foreground hover:bg-secondary hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              ))}
            </div>
            <p />
          </div>
          <p className="col-span-2 text-sm text-pretty text-muted-foreground sm:col-span-1">
            @ 2025 OmniDine Corp. All rights reserved.
          </p>
          <ul className="col-span-2 col-start-1 row-start-3 flex w-full items-center gap-x-3.5 gap-y-4 sm:col-span-1 sm:col-start-3 sm:row-start-2 sm:w-auto sm:flex-wrap sm:justify-self-end">
            {SOCIAL_LINKS.map((link) => (
              <SocialIconLink key={link.alt} link={link} />
            ))}
          </ul>
          <p />
        </div>
      </footer>
    </>
  )
}
