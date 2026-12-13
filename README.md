<div align="center">
  <p align="center">
    <img src="./public/banner.png" alt="OmniDine Banner" />
  </p>
  <h1 align="center">OmniDine</h1>
  <p align="center">
    <strong>Hệ thống quản lý chuỗi nhà hàng toàn diện (Multi-Restaurant Management)</strong>
  </p>


  <p align="center">
    <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
    <img src="https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=React&logoColor=white" alt="Zustand" />
  </p>

  <p align="center">
    <a href="#">
      <img src="https://img.shields.io/badge/version-1.0.0-blue?style=for-the-badge" alt="Version" />
    </a>
  </p>

  <p align="center">
    <a href="#">Live Demo</a> •
    <a href="#">Báo lỗi (Issues)</a>
  </p>
</div>

<br />

## Preview
<div align="center">
  <img src="./public/landing.png" alt="OmniDine Landing" width="100%" />
  <br><br>
  <table>
    <tr>
      <td><img src="./public/auth.png" alt="OmniDine Dashboard" /></td>
      <td><img src="./public/settings.png" alt="OmniDine POS" /></td>
    </tr>
    <tr>
      <td><img src="./public/point-of-sale.png" alt="OmniDine POS" /></td>
      <td><img src="./public/public-restaurants.png" alt="OmniDine Dashboard" /></td>
    </tr>
  </table>
</div>

---

## Table of Contents
- [About / Overview](#about--overview)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running](#running)
  - [Browser tests](#browser-tests)
- [Project Structure](#project-structure)
- [Scripts](#scripts)

---

## About / Overview

**OmniDine** là frontend React/Vite cho SaaS quản lý nhà hàng. Mỗi chủ có thể quản lý nhiều nhà hàng. Nhân viên làm việc theo quyền tại từng nhà hàng.

### Key Features

[Phạm vi MVP](docs/README.md) gồm các luồng sau.

- Owner tạo và cấu hình nhà hàng, quản lý thực đơn, bàn, nhân viên và xem báo cáo ngày.
- Owner và Staff dùng POS để phục vụ tại bàn hoặc bán mang đi, nhận yêu cầu QR và thu tiền.
- Khách xem thực đơn công khai và gửi yêu cầu đầu tiên tại bàn qua QR.
- Admin quản lý trạng thái tài khoản và nhà hàng trên nền tảng.

---

## Tech Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Framework** | [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) | Xây dựng UI linh hoạt, an toàn và dễ bảo trì |
| **Build Tool** | [Vite](https://vitejs.dev/) | Bundler tốc độ cao, hỗ trợ HMR siêu nhanh |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) | Utility-first CSS và thư viện component tùy biến |
| **State Management** | [Zustand](https://zustand-demo.pmnd.rs/) | Quản lý global state (Auth, POS, User) nhỏ gọn |
| **Routing** | [React Router DOM](https://reactrouter.com/) | Xử lý điều hướng đa tầng (Nested routing) |
| **Networking** | [Axios](https://axios-http.com/) | HTTP Client với cơ chế Interceptors (Auth) |
| **Icons** | [Lucide](https://lucide.dev/) | Biểu tượng giao diện |

---

## Getting Started

### Prerequisites

Dùng Node.js 22.20.0 và pnpm 10.10.0 để đồng bộ với BE. Khi chạy tích hợp, khởi động API local và kiểm tra [readiness](http://localhost:3000/health/ready).

### Installation

Nếu chưa có repo, chạy các lệnh sau.

```bash
git clone https://github.com/dinhdev-nu/omnidine-web.git OmniDine-UI-Vite
cd OmniDine-UI-Vite
```

Từ thư mục gốc FE, chạy `pnpm install --frozen-lockfile`. Nếu chưa có `.env`, sao chép từ `.env.example`. Khi gọi trực tiếp BE local, dùng cấu hình sau.

```env
VITE_API_URL=http://localhost:3000
```

Chỉ dùng tiền tố `/api` khi đã cấu hình reverse proxy tương ứng. Các biến `VITE_*` được đưa vào ứng dụng trình duyệt, chỉ dùng cho cấu hình công khai.

### Running

```bash
pnpm dev
```

Mở `http://localhost:4028`. Nếu Vite chọn cổng khác, kiểm tra origin được BE cho phép trước khi thử đăng nhập.

### Browser tests

Dùng Docker Compose và [bản API đã ghim trong CI](https://github.com/dinhdev-nu/omnidine-api/tree/51c057089442fe1ae1e90721a59f537c2e2c63f9). Trong thư mục BE, khởi động môi trường test riêng cho MongoDB, Redis và Mailpit.

```bash
pnpm install --frozen-lockfile
pnpm env:setup
pnpm env:test:up
NODE_ENV=test pnpm env:start
```

Với PowerShell, thay dòng cuối bằng hai lệnh `$env:NODE_ENV = "test"` và `pnpm env:start`. Khi [API test](http://127.0.0.1:3002/health/ready) đã sẵn sàng, mở terminal khác tại FE và để trống cổng 4028.

```bash
pnpm exec playwright install --only-shell chromium
pnpm test:e2e
```

Để chạy cả kiểm thử Admin như CI, dùng DB test riêng mới tạo. Trước khi khởi động API, đặt hai mật khẩu tạm khác nhau theo [hướng dẫn seed BE](https://github.com/dinhdev-nu/omnidine-api/blob/51c057089442fe1ae1e90721a59f537c2e2c63f9/README.md), rồi chạy `pnpm env:seed --test`. Trong terminal FE, đặt `E2E_ADMIN_PASSWORD` bằng mật khẩu Admin của bộ mẫu. Nếu thiếu biến này, Playwright bỏ qua riêng ca Admin. Không dùng thông tin đăng nhập thật.

Playwright tự chạy Vite, tạo tài khoản test và đọc OTP từ Mailpit trên cổng 18026. Khi xong, dừng API bằng Ctrl+C rồi chạy `pnpm env:test:stop` trong thư mục BE.

Để thử luồng QR, mở nhận đơn tại nhà hàng đã công khai và có món đang bán. Mở liên kết QR của bàn trống trong cửa sổ riêng, gửi món rồi vào **Đơn hàng** trên POS để xác nhận hoặc từ chối. Khách chỉ nhận xác nhận gửi đơn. Nhân viên xử lý món tiếp theo trên POS. Khi đã phục vụ hoặc giao đủ món, chọn **Thanh toán** trên đơn. Nhập số tiền khách đưa hoặc nhập mã chuyển khoản và xác nhận đã nhận đủ tiền.

Nếu mất phản hồi khi thu tiền, chọn **Kiểm tra giao dịch** để đối soát hoặc **Gửi lại yêu cầu** để dùng lại đúng thông tin đã lưu. Không thu thêm tiền khi kết quả chưa rõ. Mở **Giao dịch** để lọc theo ngày và phương thức, hoặc **Xem biên nhận** từ đơn đã thanh toán.

Từ **Nhà hàng của bạn**, Owner chọn **Quản lý** để xem báo cáo ngày theo giờ Việt Nam, đơn hàng và biên nhận. Với nhà hàng đã lưu trữ, lọc **Đã lưu trữ** rồi chọn **Xem chi tiết**. Lịch sử chỉ đọc và mở trực tiếp trong bảng điều khiển.

Owner có thể chọn ảnh JPEG, PNG hoặc WebP tối đa 5 MiB khi sửa hồ sơ hoặc món đã tạo. Bấm **Tải ảnh lên** để lưu ảnh riêng với các trường khác. Dịch vụ ảnh do BE cấu hình. Kiểm thử trình duyệt mô phỏng phản hồi tải ảnh để tránh gửi tệp ra ngoài.

Admin mở **Quản trị nền tảng** từ menu tài khoản. Khóa hoặc mở khóa tài khoản và tạm ngưng hoặc khôi phục nhà hàng đều cần lý do. Quyền vào POS phụ thuộc vào vai trò tại từng nhà hàng.

Chọn **Thêm** để tạo dòng riêng cho cùng một món có ghi chú khác. Dùng **+** hoặc **−** để đổi số lượng trên một dòng. Nếu mất phản hồi, kiểm tra hoặc thử lại yêu cầu cũ. Khi có cảnh báo trùng mã, xác minh đơn với khách và nhân viên trước khi xóa bản lưu trên máy.

Chạy riêng nhóm bàn, POS, QR và thanh toán bằng `pnpm test:e2e tables-orders.spec.ts --project=desktop`. Nhóm này mở cả màn hình máy tính và điện thoại.

---

## Project Structure

Cấu trúc đích theo feature và quy ước khi phát triển được dẫn trong [tài liệu FE](docs/README.md).

<p align="center">
    <img src="./public/project-structure.png" alt="OmniDine Banner" />
  </p>
---

## Scripts

Dưới đây là các lệnh tiện ích được định nghĩa trong `package.json` sử dụng thường xuyên trong quá trình phát triển:

| Lệnh | Mô tả |
| :--- | :--- |
| `pnpm run dev` | Khởi động server ở chế độ phát triển (Hot-Module Replacement) |
| `pnpm run build` | Biên dịch TypeScript và đóng gói ứng dụng cho Production |
| `pnpm run preview` | Chạy thử bản build production ở local để kiểm tra |
| `pnpm run lint` | Chạy ESLint để phân tích, tìm lỗi code và đảm bảo code style |
| `pnpm run format` | Dùng Prettier để tự động định dạng chuẩn cho toàn bộ code |
| `pnpm run typecheck` | Kiểm tra lỗi kiểu tĩnh (TypeScript) mà không build ra file |
| `pnpm test:e2e` | Kiểm thử tài khoản, nhà hàng, lời mời, bàn, POS, đặt món qua QR, thanh toán, báo cáo, ảnh và quản trị trên desktop và mobile |
