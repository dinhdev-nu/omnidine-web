import { Component, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

export function RouteLoadError() {
  return (
    <main
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <h1 className="text-xl font-semibold">Không thể mở trang này</h1>
      <p className="text-muted-foreground">
        Kiểm tra đường dẫn hoặc tải lại trang để thử lại.
      </p>
      <div className="flex gap-3">
        <Button asChild variant="outline">
          <Link to="/">Về trang chủ</Link>
        </Button>
        <Button type="button" onClick={() => window.location.reload()}>
          Tải lại
        </Button>
      </div>
    </main>
  )
}

type Props = { children: ReactNode; resetKey: string; fallback: ReactNode }

export class RouteErrorBoundary extends Component<Props> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(previous: Props, previousState: { failed: boolean }) {
    if (previousState.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
