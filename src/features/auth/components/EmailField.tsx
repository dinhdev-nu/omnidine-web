import { Mail } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function EmailField({
  defaultValue,
  username = false,
}: {
  defaultValue: string
  username?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="auth-email">Email</Label>
      <div className="relative">
        <Mail
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="auth-email"
          name="email"
          type="email"
          required
          maxLength={254}
          defaultValue={defaultValue}
          className="border-muted-foreground/80 pl-10 focus-visible:border-foreground"
          placeholder="Email"
          autoComplete={username ? "username" : "email"}
          spellCheck={false}
          autoCapitalize="none"
        />
      </div>
    </div>
  )
}
