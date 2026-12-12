import { useState, type ComponentProps } from "react"
import { Eye, EyeOff } from "lucide-react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"

type PasswordFieldProps = Omit<ComponentProps<"input">, "type"> & {
  id: string
  label: string
  hint?: string
  error?: string
}

export function PasswordField({
  id,
  label,
  hint,
  error,
  "aria-describedby": describedBy,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const feedbackId = error || hint ? `${id}-feedback` : undefined

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <InputGroup className="border-muted-foreground/80 has-[[data-slot=input-group-control]:focus-visible]:border-foreground">
        <InputGroupInput
          id={id}
          type={visible ? "text" : "password"}
          placeholder={label}
          required
          aria-invalid={!!error}
          aria-describedby={
            [describedBy, feedbackId].filter(Boolean).join(" ") || undefined
          }
          {...props}
        />
        <InputGroupAddon align="inline-end" className="pr-0">
          <InputGroupButton
            type="button"
            size="icon-sm"
            onClick={() => setVisible(!visible)}
            disabled={props.disabled}
            className="text-muted-foreground hover:text-foreground"
            aria-label={
              visible
                ? `Ẩn ${label.toLowerCase()}`
                : `Hiển thị ${label.toLowerCase()}`
            }
            aria-controls={id}
          >
            {visible ? <EyeOff /> : <Eye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {error ? (
        <p id={feedbackId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={feedbackId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
