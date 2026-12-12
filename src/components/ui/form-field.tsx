import { useId, type ComponentProps, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

type FieldProps = {
  label?: ReactNode
  description?: ReactNode
  error?: ReactNode
  wrapperClassName?: string
}

type TextFieldProps = ComponentProps<"input"> & FieldProps
type NativeSelectProps = ComponentProps<"select"> &
  FieldProps & {
    options?: ReadonlyArray<{ value: string; label: string }>
    placeholder?: string
  }

function useField<T extends TextFieldProps | NativeSelectProps>(
  props: T,
  controlClassName: string
) {
  const generatedId = useId()
  const {
    id = generatedId,
    label,
    description,
    error,
    wrapperClassName,
    className,
    "aria-describedby": describedBy,
    ...rest
  } = props
  const feedbackId = error
    ? `${id}-error`
    : description
      ? `${id}-description`
      : undefined

  return {
    field: {
      id,
      label,
      description,
      error,
      wrapperClassName,
      feedbackId,
      required: props.required,
    },
    control: {
      id,
      "aria-invalid": Boolean(error),
      "aria-describedby":
        [describedBy, feedbackId].filter(Boolean).join(" ") || undefined,
      className: cn(
        "h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
        controlClassName,
        error &&
          "border-destructive focus:border-destructive focus:ring-destructive/20",
        className
      ),
      ...rest,
    },
  }
}

function Field({
  id,
  label,
  required,
  error,
  description,
  feedbackId,
  wrapperClassName,
  children,
}: FieldProps & {
  id: string
  required?: boolean
  feedbackId?: string
  children: ReactNode
}) {
  if (!label && !feedbackId) return children

  return (
    <div className={cn("space-y-2", wrapperClassName)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-destructive">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {feedbackId && (
        <p
          id={feedbackId}
          role={error ? "alert" : undefined}
          className={cn(
            "text-sm",
            error ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {error || description}
        </p>
      )}
    </div>
  )
}

export function TextField(props: TextFieldProps) {
  const { field, control } = useField(
    props,
    "placeholder:text-muted-foreground"
  )

  return (
    <Field {...field}>
      <input {...control} />
    </Field>
  )
}

export function NativeSelect({
  options,
  placeholder,
  children,
  ...props
}: NativeSelectProps) {
  const { field, control } = useField(props, "appearance-none pr-10")

  return (
    <Field {...field}>
      <div className="relative">
        <select {...control}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options?.length
            ? options.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    </Field>
  )
}
