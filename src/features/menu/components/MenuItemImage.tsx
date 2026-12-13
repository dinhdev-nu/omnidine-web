import { useState } from "react"
import { Utensils } from "lucide-react"
import type { CatalogItem } from "../menu.types"

interface Props {
  item: Pick<CatalogItem, "image_url" | "name">
  thumbnail?: boolean
}

export function MenuItemImage({ item, thumbnail }: Props) {
  const src = item.image_url
  const [failed, setFailed] = useState<string>()

  if (!src || src === failed)
    return (
      <Utensils
        aria-hidden="true"
        className={
          thumbnail
            ? "size-5 text-muted-foreground"
            : "size-8 text-muted-foreground [@media(max-height:500px)]:ml-3 [@media(max-height:500px)]:justify-self-start"
        }
      />
    )

  return (
    <img
      key={src}
      src={src}
      alt={thumbnail ? "" : item.name}
      width={thumbnail ? 48 : 360}
      height={thumbnail ? 48 : 144}
      loading="lazy"
      onError={() => setFailed(src)}
      className="size-full object-cover"
    />
  )
}
