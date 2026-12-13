interface Props {
  badge: string
  title: string
  description: string
  align?: "left" | "center"
}

export function SectionHeading({
  badge,
  title,
  description,
  align = "center",
}: Props) {
  return (
    <div
      className={
        align === "center"
          ? "flex flex-col items-center gap-3 self-center text-center"
          : "flex flex-col items-start gap-3 self-start"
      }
    >
      <span className="flex min-h-7 items-center rounded-full bg-secondary px-3.5 pb-px text-sm font-medium text-muted-foreground md:text-base">
        {badge}
      </span>
      <h2 className="max-w-[800px] text-3xl font-medium text-pretty md:text-4xl">
        {title}
      </h2>
      <p className="max-w-3xl text-lg font-light text-pretty text-muted-foreground md:text-xl">
        {description}
      </p>
    </div>
  )
}
