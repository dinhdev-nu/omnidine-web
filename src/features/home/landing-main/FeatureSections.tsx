import { SectionHeading } from "./SectionHeading"
import { LandingEntryLink } from "../LandingEntryLink"
import { landingLink } from "../landing-link"
import {
  COLLABORATION_FEATURES,
  COMMUNICATION_FEATURES,
  MANAGEMENT_FEATURES,
  PRODUCTIVITY_FEATURES,
} from "./landing-main.data"
import { CommunicationFeatureCard, IconFeatureCard } from "./FeatureCards"

export function CommunicationFeaturesSection() {
  return (
    <section
      id="features"
      tabIndex={-1}
      className="relative mx-auto flex w-full max-w-[1400px] scroll-mt-20 flex-col items-center gap-10 px-6 py-14 md:py-[72px]"
    >
      <SectionHeading
        badge="Tính năng"
        title="Từ thực đơn đến báo cáo ngày"
        description="Quản lý riêng thực đơn, đơn hàng và các khoản đã thu của từng nhà hàng."
      />
      <div className="flex flex-col gap-6">
        {COMMUNICATION_FEATURES.map((feature) => (
          <CommunicationFeatureCard key={feature.title} feature={feature} />
        ))}
      </div>
    </section>
  )
}

export function ManagementFeaturesSection() {
  return (
    <section className="relative mx-auto flex w-full max-w-[1400px] flex-col items-center gap-10 px-6 py-14 md:py-[72px]">
      <SectionHeading
        badge="Quản lý"
        title="Công việc tại nhà hàng"
        description="Chủ nhà hàng chuẩn bị thực đơn và bàn. Nhân viên nhận đơn, phục vụ và thu tiền tại quầy."
      />
      <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
        {MANAGEMENT_FEATURES.map((feature) => (
          <IconFeatureCard
            variant="management"
            key={feature.title}
            feature={feature}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 md:order-3">
        <LandingEntryLink className={landingLink({ size: "large" })}>
          Tạo tài khoản
        </LandingEntryLink>
        <a
          className={landingLink({ variant: "secondary", size: "large" })}
          href="#start"
        >
          Cách bắt đầu
        </a>
      </div>
    </section>
  )
}

export function PerformanceCalloutSection() {
  return (
    <section className="relative mx-auto flex w-full max-w-[1400px] flex-col items-center gap-10 px-6 py-14 md:py-[72px]">
      <article className="flex flex-col justify-center gap-9 self-stretch rounded-xl bg-secondary p-6 lg:flex-row lg:justify-between lg:p-10">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-medium text-foreground lg:text-4xl">
            Thêm nhà hàng vào tài khoản
          </h2>
          <p className="text-lg text-secondary-foreground lg:text-xl">
            Bạn có thể quay lại để tiếp tục thiết lập thực đơn và bàn sau.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 lg:flex-col">
          <LandingEntryLink className={landingLink()}>Đăng ký</LandingEntryLink>
          <a className={landingLink({ variant: "secondary" })} href="#support">
            Hỗ trợ
          </a>
        </div>
      </article>
    </section>
  )
}

export function CollaborationSection() {
  return (
    <section className="relative mx-auto flex w-full max-w-[1400px] flex-col items-center gap-10 px-6 py-14 md:py-[72px]">
      <img
        alt=""
        className="block rounded-xl border border-border md:order-3 md:w-full"
        decoding="async"
        height={600}
        loading="lazy"
        src="/assets/home/landing-banner.webp"
        width={1216}
      />
      <SectionHeading
        badge="Nhân viên"
        title="Mời nhân viên vào nhà hàng"
        description="Một nhân viên có thể làm việc tại nhiều nhà hàng bằng cùng một tài khoản."
      />
      <div className="flex w-full flex-col items-start gap-4 md:order-2 md:grid md:grid-cols-3 md:gap-16">
        {COLLABORATION_FEATURES.map((feature) => (
          <IconFeatureCard
            variant="collaboration"
            key={feature.title}
            feature={feature}
          />
        ))}
      </div>
    </section>
  )
}

export function ProductivitySection() {
  return (
    <section className="relative flex flex-col items-center gap-10 py-14 md:py-[72px] lg:mx-auto lg:w-full lg:max-w-[1400px] lg:!flex-row lg:gap-0 lg:p-28">
      <div className="relative top-0 mx-auto w-full max-w-[1400px] shrink self-stretch px-6 lg:w-1/2 lg:pr-12 lg:pl-0 xl:pr-20">
        <div className="sticky top-[calc(var(--header-height)+40px)] bottom-0 flex flex-col gap-10">
          <SectionHeading
            align="left"
            badge="Bán hàng"
            title="Từ lúc nhận đơn đến khi thu tiền"
            description="Khi khách gọi thêm, nhân viên có thể bổ sung món vào đơn đang mở của bàn."
          />
          <div className="flex flex-wrap items-center gap-3 md:order-3">
            <LandingEntryLink className={landingLink({ size: "large" })}>
              Tạo tài khoản
            </LandingEntryLink>
            <a
              className={landingLink({ variant: "secondary", size: "large" })}
              href="#start"
            >
              Chi tiết
            </a>
          </div>
        </div>
      </div>
      <div className="w-full flex-1 shrink-0 lg:w-1/2 lg:flex-1">
        <div className="scrollbar-hide flex gap-10 overflow-auto px-6 lg:flex-col lg:px-0">
          {PRODUCTIVITY_FEATURES.map((feature) => (
            <IconFeatureCard
              variant="productivity"
              key={feature.title}
              feature={feature}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export function FinalCalloutSection() {
  return (
    <section className="relative mx-auto flex w-full max-w-[1400px] flex-col items-center gap-10 px-6 py-14 md:py-[72px]">
      <article className="relative flex flex-col items-center justify-center gap-9 self-stretch overflow-hidden rounded-xl border border-border bg-secondary p-6">
        <div className="callout-line absolute top-10 left-0 h-px w-full bg-linear-to-l from-black/40 to-transparent dark:from-white/40 dark:to-transparent"></div>
        <div className="callout-line absolute bottom-[72px] left-0 h-px w-full bg-linear-to-l from-black/40 to-transparent dark:from-white/40 dark:to-transparent"></div>
        <div className="callout-line absolute bottom-7 left-0 h-px w-full bg-linear-to-l from-black/40 to-transparent dark:from-white/40 dark:to-transparent"></div>
        <div className="absolute top-0 left-0 z-10 h-full w-full bg-secondary blur-3xl filter"></div>
        <div className="relative z-20 flex flex-col items-center gap-2 text-center">
          <h2 className="text-center text-3xl font-medium tracking-tighter text-foreground sm:max-w-full sm:px-0 md:text-4xl">
            Chuẩn bị đón khách tại bàn
          </h2>
          <p className="text-lg text-secondary-foreground md:text-xl">
            Tạo thực đơn, thêm bàn và kiểm tra mã QR trước khi nhận đơn đầu
            tiên.
          </p>
        </div>
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
          <LandingEntryLink className={landingLink()}>Đăng ký</LandingEntryLink>
          <a className={landingLink({ variant: "secondary" })} href="#start">
            Tìm hiểu thêm
          </a>
        </div>
      </article>
    </section>
  )
}
