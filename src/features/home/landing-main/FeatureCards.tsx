import type { CommunicationFeature, IconFeature } from "./landing-main.data"
import { CheckListItem } from "./CheckListItem"

export function CommunicationFeatureCard({
  feature,
}: {
  feature: CommunicationFeature
}) {
  return (
    <article className="flex min-h-96 w-full max-w-[380px] flex-col rounded-lg border border-border bg-secondary p-px sm:max-w-full md:w-full md:flex-row md:odd:flex-row-reverse xl:gap-16">
      <figure className="p-2 md:h-auto md:w-[360px] lg:w-[480px] xl:w-[560px]">
        <img
          alt=""
          className="block aspect-video h-[200px] w-full rounded-lg border border-border object-cover md:h-full"
          decoding="async"
          height={374}
          loading="lazy"
          src={feature.imageSrc}
          width={560}
        />
      </figure>
      <div className="flex flex-col gap-8 p-5 pt-6 md:flex-1 md:p-10">
        <div className="flex flex-col items-start gap-2">
          <h3 className="text-2xl font-medium text-foreground md:text-3xl">
            {feature.title}
          </h3>
          <p className="font-normal text-secondary-foreground md:text-lg">
            {feature.description}
          </p>
        </div>
        <ul className="flex flex-col items-start gap-3 pl-2 md:text-lg">
          {feature.bullets.map((bullet) => (
            <CheckListItem key={bullet}>{bullet}</CheckListItem>
          ))}
        </ul>
      </div>
    </article>
  )
}

const styles = {
  management: {
    card: "flex flex-col gap-4 rounded-lg border border-border p-4 [box-shadow:_70px_-20px_130px_0px_rgba(255,255,255,0.05)_inset]",
    description: "text-pretty text-secondary-foreground",
  },
  collaboration: {
    card: "flex flex-col gap-4",
    description: "text-muted-foreground",
  },
  productivity: {
    card: "flex w-[280px] shrink-0 flex-col gap-4 rounded-lg border border-border bg-secondary p-4 lg:w-full lg:flex-row lg:p-5",
    description: "text-pretty text-muted-foreground",
  },
}
export function IconFeatureCard({
  feature,
  variant,
}: {
  feature: IconFeature
  variant: keyof typeof styles
}) {
  const { card, description } = styles[variant]
  const large = variant === "productivity"
  const size = large ? 24 : 18
  return (
    <article className={card}>
      <figure
        className={
          large
            ? "flex size-12 shrink-0 items-center justify-center rounded-full bg-muted p-3"
            : "flex size-9 items-center justify-center rounded-full border border-border bg-secondary p-2"
        }
      >
        <img
          alt=""
          className="dark:invert"
          decoding="async"
          height={size}
          loading="lazy"
          src={feature.iconSrc}
          width={size}
        />
      </figure>
      <div className="flex flex-col items-start gap-1">
        <h3 className="text-lg font-medium">{feature.title}</h3>
        <p className={description}>{feature.description}</p>
      </div>
    </article>
  )
}
