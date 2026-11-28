<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/config/bootstrap.php';
header('Cache-Control: no-store, private');
try {
    $db = store_db();
    store_session();
    $user = current_user($db);
} catch (Throwable $error) {
    header('Location: /admin/');
    exit;
}
if (!$user || ($user['role'] ?? '') !== 'admin') {
    header('Location: /admin/');
    exit;
}
?><!doctype html>
<html lang="vi"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Thiết kế bố cục — Hendy Store</title>
<link rel="stylesheet" href="../g/fonts.css"><link rel="stylesheet" href="../css/custom.261126163517.css"><link rel="stylesheet" href="../features/material3.css">
<script src="../assets-config.js.php" defer></script><script src="layout.js" defer></script>
</head><body data-page="layout-editor">
<header class="site-header">
<a class="brand" href="../"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-name">Hendy <b>Store</b></span></a>
<nav class="main-nav"><a class="nav-link" href="../admin/">Quản trị</a><a class="nav-link active" href="./">Thiết kế bố cục</a></nav>
<div class="header-actions"><a class="account-button" href="../" target="_blank" rel="noopener">Xem website ↗</a><a class="account-button" href="../admin/">← Admin</a></div>
</header>
<main class="admin-shell">
<div class="admin-top"><div><span class="section-kicker">SITE EXPERIENCE · LAYOUT DESIGN</span><h1>Thiết kế trang chủ</h1><p>Thay đổi tiêu đề, mô tả và ảnh banner mà không cần sửa mã nguồn giao diện.</p></div><span class="detail-tag">ADMIN ONLY</span></div>
<section class="admin-card">
<div class="section-heading"><div><span class="section-kicker">HERO SECTION</span><h2>Khu vực giới thiệu chính</h2></div></div>
<form id="layoutForm">
<label class="form-field">Nhãn nhỏ<input class="admin-input" name="heroEyebrow" maxlength="80"></label>
<label class="form-field">Tiêu đề chính<input class="admin-input" name="heroTitle" maxlength="180" required></label>
<label class="form-field">Mô tả<textarea class="admin-textarea" name="heroDescription" maxlength="500" required></textarea></label>
<label class="form-field">Nhãn nút chính<input class="admin-input" name="heroCtaLabel" maxlength="60"></label>
<label class="form-field">Ảnh hero (URL HTTPS, images/... hoặc media: token)<input class="admin-input" name="heroImage" placeholder="Để trống để dùng ảnh minh họa mặc định"></label>
<label class="upload-field">Tải ảnh hero<input class="admin-input" id="heroImageFile" type="file" accept="image/jpeg,image/png,image/webp"></label>
<label class="admin-check"><input type="checkbox" name="showFeatured" checked> Hiển thị ứng dụng nổi bật</label>
<hr>
<div class="section-heading"><div><span class="section-kicker">BOTTOM BANNER</span><h2>Banner cuối trang</h2></div></div>
<label class="form-field">Tiêu đề banner<input class="admin-input" name="bannerTitle" maxlength="180" required></label>
<label class="form-field">Mô tả banner<textarea class="admin-textarea" name="bannerDescription" maxlength="400"></textarea></label>
<label class="form-field">Ảnh banner (URL HTTPS, images/... hoặc media: token)<input class="admin-input" name="bannerImage"></label>
<label class="upload-field">Tải ảnh banner<input class="admin-input" id="bannerImageFile" type="file" accept="image/jpeg,image/png,image/webp"></label>
<label class="admin-check"><input type="checkbox" name="showBanner" checked> Hiển thị banner cuối trang</label>
<div class="admin-actions"><button class="button button-primary" type="submit" id="saveLayout">Lưu bố cục</button><button class="button button-soft" type="button" id="reloadLayout">Tải lại cấu hình</button></div>
<p class="admin-status" id="layoutStatus" role="status"></p>
</form></section></main><div class="toast" id="toast" role="status"></div></body></html>
