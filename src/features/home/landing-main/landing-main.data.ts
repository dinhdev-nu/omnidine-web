export type CommunicationFeature = {
  imageSrc: string
  title: string
  description: string
  bullets: string[]
}

export type IconFeature = {
  iconSrc: string
  title: string
  description: string
}

export const COMMUNICATION_FEATURES: CommunicationFeature[] = [
  {
    imageSrc: "/assets/home/landing-photo-1.jpg",
    title: "Mỗi nhà hàng có thực đơn riêng",
    description:
      "Chọn nhà hàng cần quản lý để cập nhật thực đơn và giá bán tại đó.",
    bullets: [
      "Sắp xếp danh mục và món ăn",
      "Thêm ảnh cho từng món",
      "Đánh dấu món đã hết",
    ],
  },
  {
    imageSrc: "/assets/home/landing-photo-2.jpg",
    title: "Khách quét mã QR tại bàn",
    description:
      "Khách xem thực đơn và gửi yêu cầu gọi món đầu tiên. Nhân viên kiểm tra yêu cầu trước khi nhận đơn.",
    bullets: [
      "Mỗi bàn có mã QR riêng",
      "Khách xem thực đơn không cần tài khoản",
      "Nhân viên ghi nhận các món gọi thêm",
    ],
  },
  {
    imageSrc: "/assets/home/landing-photo-3.jpg",
    title: "Kiểm tra tiền thu trong ngày",
    description:
      "Chủ nhà hàng chọn ngày để đối chiếu các khoản đã thu với lịch sử thanh toán của nhà hàng.",
    bullets: [
      "Tách riêng tiền mặt và chuyển khoản",
      "Xem tổng giảm giá và số đơn hủy",
      "Tra cứu biên nhận của từng giao dịch",
    ],
  },
]

export const MANAGEMENT_FEATURES: IconFeature[] = [
  {
    iconSrc: "/assets/home/landing-icon-11.svg",
    title: "Thực đơn",
    description:
      "Cập nhật tên, ảnh, giá và tình trạng còn món của từng nhà hàng.",
  },
  {
    iconSrc: "/assets/home/landing-icon-12.svg",
    title: "Bàn ăn",
    description: "Xem bàn trống, bàn có đơn và mã QR của từng bàn.",
  },
  {
    iconSrc: "/assets/home/landing-icon-13.svg",
    title: "Nhân viên",
    description:
      "Mời nhân viên bằng email đã xác minh, tạm ngừng hoặc khôi phục quyền làm việc.",
  },
  {
    iconSrc: "/assets/home/landing-icon-14.svg",
    title: "Bán tại quầy",
    description: "Tạo đơn dùng tại bàn hoặc mang đi và ghi chú cho từng món.",
  },
  {
    iconSrc: "/assets/home/landing-icon-15.svg",
    title: "Đơn hàng",
    description: "Theo dõi các món đang chờ, đang chế biến và đã phục vụ.",
  },
  {
    iconSrc: "/assets/home/landing-icon-16.svg",
    title: "Báo cáo ngày",
    description:
      "Xem số đơn đã thu, đơn hủy, tổng giảm giá và số tiền thực thu.",
  },
]

export const COLLABORATION_FEATURES: IconFeature[] = [
  {
    iconSrc: "/assets/home/landing-icon-11.svg",
    title: "Gửi lời mời",
    description:
      "Chủ nhà hàng mời nhân viên bằng địa chỉ email đã đăng ký và xác minh.",
  },
  {
    iconSrc: "/assets/home/landing-icon-12.svg",
    title: "Nhận lời mời",
    description:
      "Nhân viên đăng nhập để xem và chấp nhận lời mời của từng nhà hàng.",
  },
  {
    iconSrc: "/assets/home/landing-icon-13.svg",
    title: "Chọn nơi làm việc",
    description:
      "Nhân viên chọn nhà hàng rồi mở màn hình bán hàng để bắt đầu nhận đơn.",
  },
]

export const PRODUCTIVITY_FEATURES: IconFeature[] = [
  {
    iconSrc: "/assets/home/landing-icon-17.svg",
    title: "Nhận yêu cầu",
    description:
      "Xem các món khách chọn qua QR trước khi nhận hoặc từ chối yêu cầu.",
  },
  {
    iconSrc: "/assets/home/landing-icon-18.svg",
    title: "Gọi thêm món",
    description: "Nhân viên thêm món vào đơn của bàn khi khách gọi thêm.",
  },
  {
    iconSrc: "/assets/home/landing-icon-19.svg",
    title: "Phục vụ",
    description:
      "Cập nhật trạng thái món khi bắt đầu chế biến và khi mang món ra bàn.",
  },
  {
    iconSrc: "/assets/home/landing-icon-20.svg",
    title: "Giảm giá",
    description:
      "Chủ nhà hàng có thể giảm theo phần trăm hoặc theo số tiền cụ thể.",
  },
  {
    iconSrc: "/assets/home/landing-icon-21.svg",
    title: "Thu tiền",
    description:
      "Kiểm tra số tiền mặt hoặc tiền chuyển khoản rồi xác nhận đã thu đủ.",
  },
  {
    iconSrc: "/assets/home/landing-icon-22.svg",
    title: "Xem biên nhận",
    description:
      "Tra cứu lại các món, số tiền đã thu và người thu trong lịch sử thanh toán.",
  },
]
