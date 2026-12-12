import { AUTH_ROUTE_PATHS, GUEST_RESTAURANTS_ROUTE_PATH } from "@/routes/paths"
import { COMPANY_LOGOS, HERO_AVATAR_SRCS } from "./landing-main.data"

export function LandingHeroSection() {
  return (
    <section className="relative min-h-[calc(630px-var(--header-height))] overflow-hidden pb-10">
      <div className="absolute top-0 left-0 z-0 grid h-full w-full grid-cols-[clamp(28px,10vw,120px)_auto_clamp(28px,10vw,120px)] border-b border-border">
        <div className="col-span-1 flex h-full items-center justify-center"></div>
        <div className="col-span-1 flex h-full items-center justify-center border-x border-border"></div>
        <div className="col-span-1 flex h-full items-center justify-center"></div>
      </div>
      <figure className="pointer-events-none absolute -bottom-[70%] left-1/2 z-0 block aspect-square w-[520px] -translate-x-1/2 rounded-full bg-[#8b5cf6]/40 blur-[200px]"></figure>
      <figure className="pointer-events-none absolute top-[64px] left-[4vw] hidden aspect-square w-[32vw] rounded-full bg-background opacity-50 blur-[100px] md:block"></figure>
      <figure className="pointer-events-none absolute right-[7vw] bottom-[-50px] hidden aspect-square w-[30vw] rounded-full bg-background opacity-50 blur-[100px] md:block"></figure>
      <div className="relative z-10 flex flex-col divide-y divide-border pt-[35px]">
        <div className="flex flex-col items-center justify-end">
          <div className="flex items-center gap-2 border border-b-0 border-border px-4 py-2">
            <div className="flex -space-x-2 rtl:space-x-reverse">
              {HERO_AVATAR_SRCS.map((src) => (
                <img
                  key={src}
                  alt="Avatar"
                  className="size-7 shrink-0 rounded-full border-2 border-background object-cover"
                  decoding="async"
                  height={28}
                  src={src}
                  style={{ color: "transparent" }}
                  width={28}
                />
              ))}
            </div>
            <p className="text-sm tracking-tight text-muted-foreground">
              1,254 đối tác tin dùng
            </p>
          </div>
        </div>
        <div>
          <div className="mx-auto flex min-h-[288px] max-w-[80vw] shrink-0 flex-col items-center justify-center gap-2 px-2 py-4 sm:px-16 lg:px-24">
            <h1 className="max-w-5xl text-center text-[clamp(32px,7vw,64px)] leading-none font-medium tracking-[-1.44px] text-pretty text-foreground md:tracking-[-2.16px]">
              Quản Lý Chuỗi Nhà Hàng Đa Chi Nhánh
            </h1>
            <h2 className="max-w-2xl text-center text-pretty text-muted-foreground md:text-lg md:tracking-[-0.04em]">
              OmniDine là hệ thống quản lý chuyên nghiệp giúp bạn tự động hoá
              việc đặt món của khách hàng, chuẩn hoá quy trình phục vụ và nắm
              bắt báo cáo ngay tại thời gian thực.
            </h2>
          </div>
        </div>
        <div className="flex items-start justify-center px-8 sm:px-24">
          <div className="flex w-full max-w-[80vw] flex-col items-center justify-start md:!max-w-[392px]">
            <a
              className="inline-flex h-14 w-full items-center justify-center border-x border-border text-base backdrop-blur-xl transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              href={AUTH_ROUTE_PATHS.register}
            >
              Dùng Thử Ngay
            </a>
            <a
              className="inline-flex h-14 w-full items-center justify-center bg-primary text-base text-primary-foreground hover:bg-(--primary-hover)"
              href={GUEST_RESTAURANTS_ROUTE_PATH}
            >
              Trải Nghiệm Hệ Thống
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export function CompanyLogosSection() {
  return (
    <section className="relative flex flex-col items-center gap-10 py-14 md:py-[72px]">
      <h2 className="text-center tracking-tight text-muted-foreground">
        Các chuỗi nhà hàng đang dùng hệ thống
      </h2>
      <div className="scrollbar-hide flex max-w-full justify-center overflow-auto">
        <div className="pointer-events-none absolute top-0 left-0 h-full w-[30vw] bg-transparent bg-linear-to-r from-background xl:hidden"></div>
        <div className="pointer-events-none absolute top-0 right-0 h-full w-[30vw] bg-transparent bg-linear-to-l from-background xl:hidden"></div>
        <div className="flex shrink-0 items-center gap-4 px-6 lg:gap-6 lg:px-12">
          {COMPANY_LOGOS.map((logo) => (
            <figure
              key={logo.alt}
              className="flex h-16 items-center px-2 py-3 lg:p-4"
            >
              <img
                alt={logo.alt}
                className="w-24 lg:w-32"
                decoding="async"
                height={20}
                loading="lazy"
                src={logo.src}
                style={{ color: "transparent" }}
                width={32}
              />
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
