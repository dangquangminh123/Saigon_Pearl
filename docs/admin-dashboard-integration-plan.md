# Saigon Purrs — Kế hoạch tích hợp Admin Dashboard & Runbook Triển khai

**Repository:** `https://github.com/dangquangminh123/Saigon_Pearl`  
**Nhánh phát triển:** `feature/admin-nestjs` (tách từ `main` tại `5bbc787a2147768cd0ed141d554f895b155a4452`)  
**Production Frontend:** `https://saigon-pearl-purrs.vercel.app`

---

## 1. Kiến trúc tổng thể

- **Frontend (`./` — Vercel)**: Next.js 16 + React 19 + TypeScript. Giữ nguyên 100% giao diện công khai (`/vi`, `/en`, `/about`, `/adopt`, `/cats`, `/get-involved`, `/news`, `/contact`, `/transparency`, `/api/verified-donation`), CSP nonce động, hiệu ứng Motion và SVG.
- **Admin UI (`src/app/admin` — cùng app Next.js)**:
  - Root layout độc lập (`src/app/admin/layout.tsx`) không dùng Header/Footer công khai, gắn `noindex, nofollow`.
  - Gọi API qua reverse proxy cùng origin `/backend/*` -> `${BACKEND_ORIGIN}/api/v1/*` (`beforeFiles` rewrite trong `next.config.ts`).
- **Backend (`backend/` — Render)**: NestJS độc lập, PostgreSQL (Supabase) qua Prisma 6, lưu trữ ảnh WebP qua Supabase Storage bucket `site-media` (kèm `LocalDevDiskStorageAdapter` tự động tại `backend/.local-storage` khi chạy local dev chưa cấu hình Supabase), xác thực bằng **Access Token ngắn hạn 15 phút + Refresh Token xoay vòng 7 ngày** trong cookie `HttpOnly` (`__Host-sp_session` / `__Host-sp_refresh` trên HTTPS production, `sp_session_dev` / `sp_refresh_dev` ở local HTTP) + Argon2id + ràng buộc dấu vân tay `User-Agent` + phát hiện dùng lại Refresh Token cũ (`TOKEN_REUSE_DETECTED`) + kiểm tra `Origin` & `x-csrf-token`.

---

## 2. Phạm vi chức năng Admin đã chốt

1. **Tin Facebook (`/admin/news`)**:
   - Đúng 2 trường: `title` (1–200 ký tự) và `facebookUrl` (HTTPS thuộc allowlist `facebook.com`, chuẩn hóa URL và chặn trùng bằng `UNIQUE(normalized_url)`).
   - Hiển thị công khai tại mục **"Bài viết chăm sóc & yêu thương"** ở cuối trang `/[locale]/news` (ngay sau khối *"Mỗi bé mèo đều xứng đáng có cơ hội tìm được mái ấm."*), kèm nút đọc dẫn sang Facebook (`target="_blank" rel="noopener noreferrer"`), không lộ URL thô.
2. **Kho ảnh (`/admin/media`)**:
   - Upload JPG/PNG/WebP tối đa 3 MiB -> kiểm tra magic bytes bằng `sharp`, gỡ sạch EXIF/GPS (bảo vệ vị trí nhạy cảm của các bé mèo), tự xoay chiều chuẩn và nén sang WebP `images/YYYY/MM/<uuid>.webp` trên Supabase Storage.
   - Chặn xóa (`409 MEDIA_IN_USE`) nếu ảnh đang gắn vào bất kỳ vị trí nào trên Trang chủ.
3. **Quản lý hình ảnh Trang chủ (`/admin/content`)**:
   - Chỉnh sửa trực quan các ô hình ảnh của `page_key = 'home'` theo 4 khu vực:
     - `hero`: `banner` (mặc định `/images/hero-banner.jpg`)
     - `featured_cats`: `cat_mochi`, `cat_sunny`, `cat_luna`, `cat_oreo`
     - `story`: `story_photo` (mặc định `/images/story.webp`)
     - `actions`: `action_adopt`, `action_join`, `action_news`
   - Hỗ trợ kiểm soát xung đột phiên bản (`version` CAS -> `409 VERSION_CONFLICT`), tải ảnh mới trực tiếp hoặc chọn từ Kho ảnh, hoặc khôi phục ảnh mặc định bất cứ lúc nào.

---

## 3. Quy trình Chạy Local Development

```bash
# 1. Cài đặt & cấu hình Backend (Terminal 1)
cd backend
cp .env.example .env
# Điền DATABASE_URL, DIRECT_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY vào backend/.env
npm ci
npx prisma generate
npx prisma migrate dev
npm run admin:bootstrap   # Tạo tài khoản admin đầu tiên bằng Argon2id
npm run start:dev         # Chạy tại http://localhost:4000/api/v1/health

# 2. Chạy Frontend Next.js (Terminal 2 - từ thư mục gốc)
# Thêm BACKEND_ORIGIN=http://localhost:4000 vào .env.local
npm ci
npm run dev               # Public: http://localhost:3000/vi | Admin: http://localhost:3000/admin
```

---

## 4. Thứ tự Deploy Production & Rollback Runbook

### Deploy lần đầu / cập nhật
1. **Supabase**:
   - Tạo project PostgreSQL + bucket public-read `site-media` (không mở quyền ghi/xóa cho `anon`).
   - Từ máy quản trị bảo mật, chạy `cd backend && npx prisma migrate deploy` và `npm run admin:bootstrap`.
2. **Render (Deploy trước)**:
   - Tạo Web Service trỏ repo `Saigon_Pearl`, **Root Directory**: `backend`.
   - **Build Command**: `npm ci && npx prisma generate && npm run build`
   - **Start Command**: `npm run start:prod`
   - **Health Check Path**: `/api/v1/health`
   - Khai báo biến môi trường theo `backend/.env.example` (`FRONTEND_ORIGIN=https://saigon-pearl-purrs.vercel.app`).
   - Kiểm tra `curl -i https://<render-service>.onrender.com/api/v1/health` trả `200` trước khi nối Vercel.
3. **Vercel (Giữ nguyên domain hiện tại)**:
   - Giữ **Root Directory**: `./`.
   - Thêm `BACKEND_ORIGIN=https://<render-service>.onrender.com` và `SUPABASE_PUBLIC_URL=https://<project-ref>.supabase.co`.
   - Kiểm tra trên Preview deployment trước khi merge PR `feature/admin-nestjs` vào `main`.

### Rollback an toàn
- **Sự cố giao diện / Vercel**: Rollback ngay về bản Vercel deployment liền trước trên Dashboard (hoặc bỏ biến `BACKEND_ORIGIN` và redeploy — toàn bộ trang công khai tự động quay về bộ ảnh tĩnh mặc định mà không sập trang).
- **Sự cố Backend / Render**: Rollback Render về bản image trước tương thích schema DB. Không bao giờ chạy `prisma migrate reset` trên DB production; luôn backup snapshot Supabase trước mỗi đợt migration.
- **Dọn dẹp file treo Storage**: Chạy `cd backend && npm run media:reconcile` để dọn an toàn các bản ghi `FAILED`/`DELETING` hoặc `PENDING` quá hạn.
