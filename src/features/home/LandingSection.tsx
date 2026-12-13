import { SectionHeading } from "./landing-main/SectionHeading"
import { LandingEntryLink } from "./LandingEntryLink"
import { landingLink } from "./landing-link"
import { CheckListItem } from "./landing-main/CheckListItem"

const steps = [
  {
    title: "Tạo tài khoản",
    items: [
      "Đăng ký bằng email.",
      "Nhập mã xác minh trong email.",
      "Đăng nhập và tạo nhà hàng.",
    ],
  },
  {
    title: "Thiết lập nhà hàng",
    items: [
      "Tạo danh mục và thêm món.",
      "Thêm bàn cho khách dùng tại chỗ.",
      "Bật nhận đơn khi đã sẵn sàng.",
    ],
  },
  {
    title: "Bắt đầu bán hàng",
    items: [
      "Mở màn hình bán hàng.",
      "Tạo đơn tại bàn hoặc mang đi.",
      "Phục vụ, thu tiền và xem biên nhận.",
    ],
  },
]

const faqs = [
  {
    question: "Tôi có thể quản lý nhiều nhà hàng không?",
    answer:
      "Có. Sau khi đăng nhập, bạn có thể tạo thêm nhà hàng hoặc chọn nhà hàng đã có để tiếp tục làm việc.",
  },
  {
    question: "Nhân viên cần có tài khoản trước khi được mời không?",
    answer:
      "Có. Nhân viên cần đăng ký, xác minh email và chấp nhận lời mời của chủ nhà hàng.",
  },
  {
    question: "Làm sao để khách gọi món qua mã QR?",
    answer:
      "Chủ nhà hàng công khai thực đơn và bật nhận đơn. Khách quét mã của bàn để gửi yêu cầu đầu tiên khi bàn còn trống.",
  },
  {
    question: "Khách muốn gọi thêm món thì làm thế nào?",
    answer:
      "Khách báo cho nhân viên. Nhân viên mở đơn của bàn và thêm món vào đơn đó.",
  },
  {
    question: "Có thể thanh toán bằng cách nào?",
    answer:
      "Khách trả bằng tiền mặt hoặc chuyển khoản. Sau khi kiểm tra đã nhận đủ tiền, người thu xác nhận thanh toán một lần cho toàn bộ đơn.",
  },
  {
    question: "Tôi tìm lại biên nhận ở đâu?",
    answer:
      "Chọn đúng nhà hàng, mở lịch sử thanh toán và chọn giao dịch cần xem lại.",
  },
]

export default function LandingSection() {
  return (
    <>
      <section
        className="relative mx-auto flex w-full max-w-[1400px] scroll-mt-20 flex-col items-center gap-10 px-6 py-14 md:py-[72px] xl:max-w-7xl"
        id="start"
        tabIndex={-1}
      >
        <SectionHeading
          badge="Cách bắt đầu"
          title="Mở bán tại nhà hàng đầu tiên"
          description="Nếu được mời làm nhân viên, bạn chỉ cần chấp nhận lời mời rồi chọn nhà hàng để vào bán hàng."
        />
        <ol className="flex flex-col gap-5 self-stretch lg:flex-row">
          {steps.map(({ title, items }, index) => (
            <li
              className="flex flex-1 flex-col gap-6 rounded-2xl border border-border p-6 lg:p-8"
              key={title}
            >
              <div className="flex flex-col gap-3 text-center">
                <p className="text-sm font-medium text-violet-700 dark:text-violet-400">
                  Bước {index + 1}
                </p>
                <h3 className="text-2xl font-medium">{title}</h3>
              </div>
              <ul className="flex flex-col gap-4">
                {items.map((item) => (
                  <CheckListItem key={item}>{item}</CheckListItem>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <LandingEntryLink className={landingLink({ size: "large" })}>
          Tạo tài khoản
        </LandingEntryLink>
      </section>

      <section
        id="support"
        tabIndex={-1}
        className="relative mx-auto flex w-full max-w-[1400px] scroll-mt-20 flex-col items-center gap-10 px-6 py-14 md:py-[72px]"
      >
        <SectionHeading
          badge="Câu hỏi thường gặp"
          title="Hướng dẫn sử dụng OmniDine"
          description="Tài khoản, gọi món và thanh toán tại nhà hàng."
        />
        <dl className="mx-auto grid w-full items-start gap-8 lg:grid-cols-3 lg:gap-14 lg:px-24">
          {faqs.map(({ question, answer }) => (
            <div key={question} className="flex flex-col gap-1.5">
              <dt className="leading-relaxed font-medium tracking-tighter sm:text-lg">
                {question}
              </dt>
              <dd className="text-sm leading-relaxed tracking-tight text-muted-foreground sm:text-base">
                {answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
