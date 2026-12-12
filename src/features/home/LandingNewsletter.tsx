import { toast } from "sonner"

export default function LandingNewsletter() {
  return (
    <>
      <section className="relative flex flex-col items-center gap-10 bg-secondary py-10">
        <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 px-6 lg:flex-row lg:justify-between">
          <div className="flex flex-1 flex-col items-start gap-1">
            <h5 className="text-xl font-medium lg:text-2xl">
              Nâng Tầm Quản Lý Với OmniDine
            </h5>
            <p className="text-muted-foreground lg:text-lg">
              Tham gia bản tin của chúng tôi để nhận những tin tức đặc quyền và
              thông báo quan trọng nhất.
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              toast.info(
                "Đăng ký bản tin hiện chưa khả dụng. Vui lòng thử lại sau."
              )
            }}
          >
            <div className="relative">
              <input
                className="h-11 w-full rounded-full border border-border py-2 pr-24 pl-4 text-sm text-foreground placeholder:text-sm placeholder:text-muted-foreground disabled:opacity-50"
                aria-label="Email"
                name="email"
                autoComplete="email"
                placeholder="john@gmail.com"
                required
                type="email"
                defaultValue=""
              />
              <button
                className="absolute top-0 right-0 inline-flex h-11 shrink-0 items-center justify-center gap-1 rounded-full bg-foreground px-4 text-sm font-normal text-background transition-colors hover:bg-foreground/85 motion-reduce:transition-none"
                type="submit"
                title="Đăng ký bản tin hiện chưa khả dụng"
              >
                Gửi
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  )
}
