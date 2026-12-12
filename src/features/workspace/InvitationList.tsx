import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { Invitation, InvitationAction } from "./workspace.types"

interface InvitationListProps {
  invitations: Invitation[]
  loading: boolean
  pending?: string
  seconds: number
  onRespond: (invitation: Invitation, action: InvitationAction) => void
}

export function InvitationList({
  invitations,
  loading,
  pending,
  seconds,
  onRespond,
}: InvitationListProps) {
  const disabled = loading || !!pending || !!seconds
  return (
    <div className="space-y-4">
      {!!seconds && (
        <p role="status" className="text-sm">
          Bạn có thể phản hồi lại sau {seconds} giây.
        </p>
      )}
      {invitations.map((invitation) => {
        const { membership, restaurant, inviter } = invitation
        return (
          <article
            key={membership.id}
            aria-label={restaurant.name}
            aria-busy={pending === membership.id}
          >
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1 basis-56 space-y-1 wrap-anywhere">
                  <h2 className="font-semibold">{restaurant.name}</h2>
                  <p className="text-muted-foreground">{restaurant.slug}</p>
                  <p>
                    {inviter.full_name} ({inviter.email}) mời bạn tham gia với
                    vai trò nhân viên.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => onRespond(invitation, "decline")}
                  >
                    Từ chối
                  </Button>
                  <Button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRespond(invitation, "accept")}
                  >
                    Chấp nhận
                  </Button>
                </div>
              </CardContent>
            </Card>
          </article>
        )
      })}
    </div>
  )
}
