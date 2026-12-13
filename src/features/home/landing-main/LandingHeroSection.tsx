import { LandingEntryLink } from "../LandingEntryLink"

export function LandingHeroSection() {
  return (
    <section className="relative min-h-[calc(630px-var(--header-height))] overflow-hidden pb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 border-b border-border"
      >
        <div className="mx-[clamp(28px,10vw,120px)] h-full border-x border-border" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[70%] left-1/2 z-0 block aspect-square w-[520px] -translate-x-1/2 rounded-full bg-[#8b5cf6]/40 blur-[200px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[64px] left-[4vw] hidden aspect-square w-[32vw] rounded-full bg-background opacity-50 blur-[100px] md:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[7vw] bottom-[-50px] hidden aspect-square w-[30vw] rounded-full bg-background opacity-50 blur-[100px] md:block"
      />
      <div className="relative z-10 flex flex-col divide-y divide-border pt-[35px]">
        <div className="flex flex-col items-center justify-end">
          <div className="flex items-center gap-2 border border-b-0 border-border px-4 py-2">
            <p className="text-sm tracking-tight text-muted-foreground">
              Bán tại quầy và gọi món bằng mã QR
            </p>
          </div>
        </div>
        <div>
          <div className="mx-auto flex min-h-[288px] max-w-[80vw] shrink-0 flex-col items-center justify-center gap-2 px-2 py-4 sm:px-16 lg:px-24">
            <h1 className="max-w-5xl text-center text-[clamp(32px,7vw,64px)] leading-none font-medium tracking-[-1.44px] text-pretty text-foreground md:tracking-[-2.16px]">
              Quản lý nhiều nhà hàng với OmniDine
            </h1>
            <p className="max-w-2xl text-center text-pretty text-muted-foreground md:text-lg md:tracking-[-0.04em]">
              Dùng một tài khoản để mở từng nhà hàng, cập nhật thực đơn, nhận
              đơn và xem số tiền đã thu trong ngày.
            </p>
          </div>
        </div>
        <div className="flex items-start justify-center px-8 sm:px-24">
          <div className="flex w-full max-w-[80vw] flex-col items-center justify-start md:!max-w-[392px]">
            <LandingEntryLink className="inline-flex h-14 w-full items-center justify-center border-x border-border text-base backdrop-blur-xl transition-colors hover:bg-black/5 dark:hover:bg-white/5">
              Tạo tài khoản
            </LandingEntryLink>
            <a
              className="inline-flex h-14 w-full items-center justify-center bg-primary text-base text-primary-foreground hover:bg-(--primary-hover)"
              href="#features"
            >
              Khám phá tính năng
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
