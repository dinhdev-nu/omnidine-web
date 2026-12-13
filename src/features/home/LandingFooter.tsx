import { Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "@/components/theme-context"

const links = [
  { label: "Tính năng", href: "#features" },
  { label: "Cách bắt đầu", href: "#start" },
  { label: "Hỗ trợ", href: "#support" },
]

const themes = [
  { value: "light", icon: Sun, label: "Giao diện sáng" },
  { value: "system", icon: Monitor, label: "Giao diện theo hệ thống" },
  { value: "dark", icon: Moon, label: "Giao diện tối" },
] as const

export default function LandingFooter() {
  const { theme, setTheme } = useTheme()

  return (
    <footer className="border-t border-border py-16">
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-[1fr_auto] items-center gap-y-7 px-4 lg:grid-cols-[1fr_auto_1fr] lg:gap-x-3 lg:px-6">
        <a
          aria-label="Trang chủ OmniDine"
          href="/"
          className="inline-flex min-h-11 items-center justify-self-start rounded-full"
        >
          <img
            alt="OmniDine"
            className="h-auto w-full max-w-[145px] object-contain dark:invert"
            decoding="async"
            height={20}
            src="/assets/home/brand-logo.png"
            width={121}
          />
        </a>
        <nav
          aria-label="Cuối trang"
          className="col-span-2 row-start-2 flex flex-wrap items-center justify-center gap-x-2 self-center justify-self-center lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:gap-x-4"
        >
          {links.map(({ label, href }) => (
            <a
              key={href}
              className="inline-flex min-h-11 items-center rounded-full px-2 font-light tracking-tight text-muted-foreground hover:text-foreground"
              href={href}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="col-start-2 row-start-1 flex items-center gap-3 self-center justify-self-end lg:col-start-3">
          <p className="hidden text-muted-foreground sm:block">Giao diện</p>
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
        </div>
      </div>
    </footer>
  )
}
