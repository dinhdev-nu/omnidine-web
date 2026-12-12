import type { ComponentProps } from "react"
import Icon from "@/components/AppIcon"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const sizes = {
  xs: "rounded-md px-2 text-xs",
  sm: "rounded-md px-3 text-sm",
  default: "px-4 text-sm",
  lg: "px-6 text-base",
  icon: "size-11 p-0",
}

const iconSizes = {
  xs: "size-3.5",
  sm: "size-4",
  default: "size-4.5",
  lg: "size-5",
  icon: "size-4.5",
}

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: NonNullable<ComponentProps<typeof Button>["variant"]>
  size?: keyof typeof sizes
  iconName?: string
  iconPosition?: "left" | "right"
  fullWidth?: boolean
}

export default function OrderingButton({
  variant = "default",
  size = "default",
  iconName,
  iconPosition = "left",
  fullWidth,
  children,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  const icon = iconName && (
    <Icon name={iconName} className={iconSizes[size]} aria-hidden="true" />
  )

  const buttonSize = icon && !children ? "icon" : size

  return (
    <Button
      data-preserve-icon-size=""
      type={type}
      variant={variant}
      size={buttonSize}
      className={cn(
        "whitespace-normal duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        sizes[buttonSize],
        icon ? "gap-2" : "gap-0",
        variant === "secondary" && "hover:bg-slate-600 hover:text-white",
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {iconPosition === "left" && icon}
      {children}
      {iconPosition === "right" && icon}
    </Button>
  )
}
