const express = require('express');
const openapi = require('../docs/openapi');

const router = express.Router();

router.get('/openapi.json', (req, res) => {
  res.json(openapi);
});

router.get('/', (req, res) => {
  const rows = Object.entries(openapi.paths)
    .flatMap(([path, methods]) => Object.entries(methods).map(([method, info]) => ({ method, path, summary: info.summary })))
    .map((item) => `<tr><td><span class="method ${item.method}">${item.method.toUpperCase()}</span></td><td><code>/api${item.path}</code></td><td>${item.summary}</td></tr>`)
    .join('');

  res.type('html').send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tài liệu API TaskFlow</title>
  <style>
    body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;background:#f6f7fb;color:#111827}
    .wrap{max-width:1100px;margin:0 auto;padding:40px 20px}
    .hero{background:linear-gradient(135deg,#111827,#2563eb);color:white;border-radius:28px;padding:34px;box-shadow:0 24px 70px rgba(17,24,39,.18)}
    h1{margin:0;font-size:42px}.hero p{color:#dbeafe;max-width:680px;line-height:1.7}
    .card{margin-top:24px;background:white;border:1px solid #e5e7eb;border-radius:24px;box-shadow:0 18px 55px rgba(15,23,42,.08);overflow:hidden}
    table{width:100%;border-collapse:collapse}th,td{padding:16px;border-bottom:1px solid #eef2f7;text-align:left;vertical-align:top}th{background:#f8fafc;color:#475569;font-size:13px;text-transform:uppercase;letter-spacing:.04em}code{background:#f1f5f9;padding:4px 8px;border-radius:8px}
    .method{display:inline-flex;min-width:64px;justify-content:center;padding:6px 10px;border-radius:999px;color:white;font-weight:800;font-size:12px}.get{background:#059669}.post{background:#2563eb}.patch{background:#d97706}.delete{background:#dc2626}
    a{color:#2563eb;font-weight:800}
  </style>
</head>
<body><main class="wrap"><section class="hero"><h1>Tài liệu API TaskFlow</h1><p>RESTful API cho xác thực JWT, phân quyền, CRUD người dùng/dự án/công việc, bình luận, lịch sử hoạt động, thống kê tổng quan, tìm kiếm, lọc và phân trang.</p><p><a href="/api/docs/openapi.json" style="color:white">Xem OpenAPI JSON</a></p></section><section class="card"><table><thead><tr><th>Phương thức</th><th>Endpoint</th><th>Mô tả</th></tr></thead><tbody>${rows}</tbody></table></section></main></body></html>`);
});

module.exports = router;
