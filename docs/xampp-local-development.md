# Chạy HENDY Store trên XAMPP + SQLite (Windows)

## Mô hình local

Bản local dùng cùng mã nguồn PHP hiện tại, nhưng chạy độc lập với production:

- Web server: Apache từ XAMPP.
- PHP: 8.4 trở lên, khuyến nghị PHP 8.4 để gần với Docker production.
- Database: file SQLite riêng tại `C:/xampp/var/HendyStore/database/hendy-store-local.sqlite`.
- Tệp upload: filesystem riêng tại `C:/xampp/var/HendyStore/objects`.
- Runtime storage: `C:/xampp/var/HendyStore/storage`.
- Neon/PostgreSQL, Neon Auth, Neon Data API, R2/S3 và VirusTotal production bị ngắt trong chế độ local isolation.

Thư mục dữ liệu mặc định nằm ngoài `htdocs`, không nằm trong Git và không được phục vụ trực tiếp bởi Apache. Nếu XAMPP cài ở ổ đĩa khác, sửa ba đường dẫn `SQLITE_PATH`, `STORAGE_PATH` và `LOCAL_OBJECT_STORAGE_PATH` trong `.env`.

## 1. Cài công cụ

Cần có:
- XAMPP trên Windows với PHP 8.4+.
- Composer 2.
- Node.js 22+ và npm.
- Git (nếu clone repository).

Trong XAMPP Control Panel, bật Apache. Không cần khởi động MySQL/MariaDB cho cấu hình SQLite.

## 2. Đặt mã nguồn

Clone hoặc giải nén repository vào:

```text
C:\xampp\htdocs\HendyStore
```

Mở XAMPP Control Panel, chọn Apache > Config > PHP (php.ini), kiểm tra các extension sau đang bật (bỏ dấu `; ` ở đầu dòng nếu có):

```ini
extension=pdo_sqlite
extension=sqlite3
extension=fileinfo
extension=mbstring
extension=curl
extension=openssl
```

PDO và OpenSSL thường đã được bật sẵn. Sau khi sửa `php.ini`, khởi động lại Apache. Kiểm tra bằng:

```bat
C:\xampp\php\php.exe -m
C:\xampp\php\php.exe -r "print_r(PDO::getAvailableDrivers());"
```

Danh sách PDO phải có `sqlite`.

## 3. Bật Apache rewrite

Trong `C:\xampp\apache\conf\httpd.conf`, bảo đảm dòng sau không bị comment:

```apache
LoadModule rewrite_module modules/mod_rewrite.so
```

Trong khối `<Directory "C:/xampp/htdocs">`, đặt:

```apache
AllowOverride All
Require all granted
```

Khởi động lại Apache. File `.htaccess` của dự án cần được Apache đọc để route trang chi tiết và `/healthz` hoạt động.

## 4. Tạo cấu hình riêng

Mở Command Prompt:

```bat
cd /d C:\xampp\htdocs\HendyStore
xampp\setup.bat
```

Lần đầu, script chỉ sao chép `.env.xampp.example` thành `.env` nếu chưa có, tạo thư mục dữ liệu ngoài web root và chạy preflight. Script không ghi đè file `.env` đã tồn tại.

Mở `.env` và:
1. Giữ `HENDY_LOCAL_ISOLATED_MODE=true`.
2. Giữ `APP_ENV=development`.
3. Đặt `HENDY_LOCAL_APP_URL=http://localhost/HendyStore` (đổi tên thư mục trong URL nếu khác).
4. Đặt `ADMIN_EMAIL` và một `ADMIN_PASSWORD` riêng cho máy local (ít nhất 12 ký tự, tối đa 72 bytes).
5. Giữ `DATABASE_URL=` và `DB_DSN=` để trống. Dù biến môi trường Windows vô tình có DATABASE_URL production, chế độ isolated vẫn ép kết nối SQLite.
6. Giữ `OBJECT_STORAGE_PROVIDER=local`. Không thêm khóa R2/Neon vào file này.

Có thể tạo APP_KEY ngẫu nhiên cục bộ trong Command Prompt rồi dán vào `.env`:

```bat
C:\xampp\php\php.exe -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
```

Không dùng lại APP_KEY, ADMIN_PASSWORD, DATABASE_URL hoặc secret từ Render.

## 5. Cài dependency và build frontend

Chạy từ thư mục gốc của repository:

```bat
composer install --no-interaction --prefer-dist
npm install
npm run build
```

Không dùng `npm ci` nếu checkout không có `package-lock.json`.

Chạy kiểm tra môi trường và khởi tạo SQLite:

```bat
C:\xampp\php\php.exe xampp\check.php
```

Sau khi đã điền email/mật khẩu Admin vào `.env`, tạo hoặc đồng bộ tài khoản local:

```bat
C:\xampp\php\php.exe bin\create-admin.php
```

Không chạy các lệnh này với `.env` production.

## 6. Mở website

- Storefront: http://localhost/HendyStore/
- Admin: http://localhost/HendyStore/admin/
- API health: http://localhost/HendyStore/api.php?action=health
- Process-only health: http://localhost/HendyStore/healthz

Health của API trong local mode phải báo `database=sqlite` và `storage=local-filesystem`. `/healthz` chỉ xác nhận PHP/Apache đang phản hồi, không kiểm tra SQLite hoặc file storage.

## Giới hạn có chủ đích trong local mode

- Tạo và sửa sản phẩm, danh mục, tài khoản trong SQLite local; dữ liệu này không xuất hiện trên website production.
- Upload ảnh và tệp qua luồng upload multipart của Admin được lưu trên filesystem local.
- Luồng Developer Console upload trực tiếp bằng presigned S3 URL không hoạt động trên local filesystem; cần một S3-compatible bucket dev riêng.
- Không bỏ qua VirusTotal hoặc bước duyệt. Vì khóa VirusTotal production bị chặn trong local isolation, gói mới không thể đạt trạng thái `clean` để publish trong local mode. Không giảm kiểm soát malware chỉ để làm demo.
- Neon Auth, Neon Data API, Realtime, Google OAuth và URL production bị vô hiệu hóa. Admin dùng PHP session local.
- File upload local không được đồng bộ sang R2. Để test upload/publish giống production, cần staging và bucket riêng, không dùng bucket production.

## Dữ liệu và sao lưu

SQLite local và object files hoàn toàn tách biệt. Không có lệnh import, export, migration hay dual-write tới Neon trong setup này. Không chép database production vào máy local trừ khi có bản sao được cho phép và đã ẩn danh dữ liệu.

Để sao lưu, dừng Apache trước rồi sao chép:
- `C:\xampp\var\HendyStore\database\hendy-store-local.sqlite`
- `C:\xampp\var\HendyStore\objects\`
- `C:\xampp\var\HendyStore\storage\`

Giữ file backup ở vị trí riêng tư, không đưa vào repository hoặc thư mục public.

## Khắc phục lỗi thường gặp

- **PDO SQLite unavailable**: bật `pdo_sqlite` và `sqlite3` trong đúng file `php.ini` XAMPP sử dụng, restart Apache, kiểm tra lại `php -m`.
- **Class/Package not found**: chạy `composer install`.
- **Bundle JavaScript missing**: chạy `npm install` và `npm run build`.
- **404 các trang con**: bật `mod_rewrite`, đặt `AllowOverride All`, restart Apache.
- **Admin không đăng nhập được**: kiểm tra email/password local trong `.env`, sau đó chạy lại `php bin/create-admin.php`.
- **Không ghi được SQLite hoặc object**: kiểm tra quyền ghi của tài khoản Windows đang chạy Apache đối với `C:\xampp\var\HendyStore`.
- **Local mode bị từ chối**: giữ `APP_ENV=development` cùng `HENDY_LOCAL_ISOLATED_MODE=true`. Không bật isolated mode trên production.
