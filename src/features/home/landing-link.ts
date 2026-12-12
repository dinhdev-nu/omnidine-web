import { cva } from "class-variance-authority"

export const landingLink = cva(
  "inline-flex h-11 shrink-0 items-center justify-center rounded-full text-sm font-normal",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-(--primary-hover)",
        secondary:
          "border border-border bg-secondary text-foreground hover:bg-muted",
      },
      size: {
        default: "px-3.5 md:px-5",
        large: "px-5 md:text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  }
)
