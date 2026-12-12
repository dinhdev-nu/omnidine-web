export interface SelectOption {
  code: number
  name: string
}

export const cuisineTypes = [
  "Việt Nam",
  "Nhật Bản",
  "Hàn Quốc",
  "Trung Hoa",
  "Ý",
  "Pháp",
  "Thái Lan",
  "Ấn Độ",
  "Hải sản",
  "Lẩu",
  "BBQ",
  "Chay",
  "Pizza",
  "Sandwich",
  "Cà phê",
  "Tráng miệng",
  "Fastfood",
]

export const PRICE_RANGES = [1, 2, 3, 4] as const

export const MOCK_PROVINCES: SelectOption[] = [
  { code: 1, name: "Hà Nội" },
  { code: 79, name: "TP. Hồ Chí Minh" },
  { code: 48, name: "Đà Nẵng" },
  { code: 92, name: "Cần Thơ" },
]

export const MOCK_DISTRICTS: Record<number, SelectOption[]> = {
  1: [
    { code: 1, name: "Hoàn Kiếm" },
    { code: 2, name: "Ba Đình" },
    { code: 3, name: "Đống Đa" },
  ],
  79: [
    { code: 1, name: "Quận 1" },
    { code: 3, name: "Quận 3" },
    { code: 10, name: "Quận 10" },
  ],
  48: [
    { code: 1, name: "Hải Châu" },
    { code: 2, name: "Thanh Khê" },
  ],
  92: [
    { code: 1, name: "Ninh Kiều" },
    { code: 2, name: "Bình Thuỷ" },
  ],
}
