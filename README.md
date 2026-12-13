<div align="center">
  <p align="center">
    <img src="./.github/assets/banner.png" alt="OmniDine Banner" />
  </p>
  <h1 align="center">OmniDine</h1>
  <p align="center">
    <strong>Quản lý nhiều nhà hàng, bán hàng tại quầy và nhận đơn qua QR</strong>
  </p>


  <p align="center">
    <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
    <img src="https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=React&logoColor=white" alt="Zustand" />
  </p>

</div>

## Table of Contents
- [About / Overview](#about--overview)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running](#running)
  - [Browser tests](#browser-tests)
  - [Demo](#demo)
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
| **State Management** | [Zustand](https://zustand-demo.pmnd.rs/) | Quản lý phiên đăng nhập |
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

Dùng [bản API đã ghim trong CI](https://github.com/dinhdev-nu/omnidine-api/tree/51c057089442fe1ae1e90721a59f537c2e2c63f9), Docker Compose và Chromium. Tại FE, chạy `pnpm exec playwright install --only-shell chromium` một lần. Để trống cổng 4028. Mỗi bộ chạy với một project Compose test mới, cùng cấu hình, tách biệt dữ liệu và hạn mức đăng nhập. Không chạy hai bộ song song trên cùng máy nếu dùng cùng cổng.

1. Tại BE, chạy các lệnh dưới đây. Trước bước seed, đặt hai biến môi trường `OMNIDINE_ADMIN_PASSWORD` và `OMNIDINE_SEED_PASSWORD` theo [hướng dẫn BE](https://github.com/dinhdev-nu/omnidine-api/blob/51c057089442fe1ae1e90721a59f537c2e2c63f9/README.md). Dùng hai mật khẩu tạm khác nhau và giữ email mẫu mặc định.

```bash
export COMPOSE_PROJECT_NAME=omnidine-web-e2e
pnpm install --frozen-lockfile
pnpm build
pnpm env:setup
pnpm env:test:up
pnpm env:check --test
pnpm env:seed --test
NODE_ENV=test node dist/main.js
```

Với PowerShell, đặt `$env:COMPOSE_PROJECT_NAME = "omnidine-web-e2e"` thay cho lệnh export và chạy `$env:NODE_ENV = "test"` trước `node dist/main.js`. Lệnh `env:test:up` khởi tạo MongoDB replica set cùng index, Redis và Mailpit.

2. Khi [API test sẵn sàng](http://127.0.0.1:3002/health/ready), mở terminal khác tại FE. Đặt `E2E_ADMIN_PASSWORD` và `E2E_SEED_PASSWORD` trùng với hai mật khẩu tương ứng ở trên. Không lưu mật khẩu vào repo hoặc biến `VITE_*`.
3. Chạy **một** trong hai lệnh. Playwright tự mở FE, gọi API trên cổng 3002 và đọc OTP qua Mailpit trên cổng 18026.

| Lệnh | Phạm vi |
| --- | --- |
| `pnpm test:e2e` | Hồi quy desktop và mobile qua Vite dev. Thiếu mật khẩu Admin thì bỏ qua ca quản trị. |
| `pnpm test:acceptance` | Build riêng vào `.codex/acceptance` và chạy Vite preview. Kiểm tra Owner, Staff, QR, tranh chấp, khôi phục phiên, Admin, lịch sử, thực đơn lớn và polling. Cần cả hai mật khẩu. |

4. Dừng API bằng Ctrl+C và chạy `pnpm env:test:stop` tại BE với cùng `COMPOSE_PROJECT_NAME`. Lặp lại từ bước 1 với tên mới, ví dụ `omnidine-web-acceptance`. Không seed chồng lên dữ liệu cũ. CI dùng hai máy riêng.

Chạy đủ hai bộ để nghiệm thu. Phần mất phản hồi sau khi tạo đơn hoặc thu tiền, gửi lại cùng khóa, đổi QR và bảo vệ lượt bàn mới của E2E-04 nằm trong `tables-orders.spec.ts`. Chạy riêng bằng `pnpm test:e2e tables-orders.spec.ts --project=desktop`. Lỗi mạng và lỗi proxy được tạo ở trình duyệt. Nghiệp vụ đơn, thanh toán và đối soát dùng API thật.

### Demo

Đăng ký hai tài khoản và lấy mã xác minh từ hộp thư test. Chủ nhà hàng tạo nhà hàng, thêm danh mục và món, bật nhận đơn rồi bán mang đi khi chưa công khai. Mời tài khoản thứ hai làm nhân viên. Sau khi chấp nhận lời mời, nhân viên có thể mở POS của nhà hàng đó.

Để thử luồng QR, mở nhận đơn tại nhà hàng đã công khai và có món đang bán. Mở liên kết QR của bàn trống trong cửa sổ riêng, gửi món rồi vào **Đơn hàng** trên POS để xác nhận hoặc từ chối. Khách chỉ nhận xác nhận gửi đơn. Nhân viên xử lý món tiếp theo trên POS. Khi đã phục vụ hoặc giao đủ món, chọn **Thanh toán** trên đơn. Nhập số tiền khách đưa hoặc nhập mã chuyển khoản và xác nhận đã nhận đủ tiền.

Nếu mất phản hồi khi thu tiền, chọn **Kiểm tra giao dịch** để đối soát hoặc **Gửi lại yêu cầu** để dùng lại đúng thông tin đã lưu. Không thu thêm tiền khi kết quả chưa rõ. Mở **Giao dịch** để lọc theo ngày và phương thức, hoặc **Xem biên nhận** từ đơn đã thanh toán.

Từ **Nhà hàng của bạn**, Owner chọn **Quản lý** để xem báo cáo ngày theo giờ Việt Nam, đơn hàng và biên nhận. Với nhà hàng đã lưu trữ, lọc **Đã lưu trữ** rồi chọn **Xem chi tiết**. Lịch sử chỉ đọc và mở trực tiếp trong bảng điều khiển.

Owner có thể chọn ảnh JPEG, PNG hoặc WebP tối đa 5 MiB khi sửa hồ sơ hoặc món đã tạo. Bấm **Tải ảnh lên** để lưu ảnh riêng với các trường khác. Dịch vụ ảnh do BE cấu hình. Kiểm thử trình duyệt mô phỏng phản hồi tải ảnh để tránh gửi tệp ra ngoài.

Admin mở **Quản trị nền tảng** từ menu tài khoản. Khóa hoặc mở khóa tài khoản và tạm ngưng hoặc khôi phục nhà hàng đều cần lý do. Quyền vào POS phụ thuộc vào vai trò tại từng nhà hàng.

Chọn **Thêm** để tạo dòng riêng cho cùng một món có ghi chú khác. Dùng **+** hoặc **−** để đổi số lượng trên một dòng. Nếu mất phản hồi, kiểm tra hoặc thử lại yêu cầu cũ. Khi có cảnh báo trùng mã, xác minh đơn với khách và nhân viên trước khi xóa bản lưu trên máy.

---

## Project Structure

Mã nghiệp vụ nằm trong [src/features](src/features), chia theo tính năng. [Routes](src/routes), [pages](src/pages) và [layouts](src/layouts) ghép các màn hình. UI dùng chung nằm trong [components](src/components). [services/core](src/services/core) xử lý HTTP và [session-store](src/stores/session-store.ts) quản lý phiên. Xem [tài liệu FE](docs/README.md) để tra quy ước trong workspace dùng chung.

## Scripts

| Lệnh | Mô tả |
| :--- | :--- |
| `pnpm run dev` | Khởi động server ở chế độ phát triển (Hot-Module Replacement) |
| `pnpm run build` | Biên dịch TypeScript và đóng gói ứng dụng cho Production |
| `pnpm run preview` | Chạy thử bản build production ở local để kiểm tra |
| `pnpm run lint` | Chạy ESLint để phân tích, tìm lỗi code và đảm bảo code style |
| `pnpm run format` | Dùng Prettier để tự động định dạng chuẩn cho toàn bộ code |
| `pnpm run typecheck` | Kiểm tra lỗi kiểu tĩnh (TypeScript) mà không build ra file |
| `pnpm test:e2e` | Kiểm thử tài khoản, nhà hàng, lời mời, bàn, POS, đặt món qua QR, thanh toán, báo cáo, ảnh và quản trị trên desktop và mobile |
| `pnpm test:acceptance` | Chạy các kịch bản nghiệm thu trên bản build với API test đã seed |
