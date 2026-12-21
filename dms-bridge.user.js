// ==UserScript==
// @name         S42001 – Cầu nối trực tiếp DMS ↔ Quản trị XDV 3S (Chỉ đọc GET)
// @namespace    https://github.com/NguyenTaiDuc97/quan-tri-xdv-web
// @version      1.0.0
// @description  Cầu nối CHỈ ĐỌC (GET-only) giữa VinFast DMS và App Quản trị XDV 3S — bấm Cập nhật trên App để dữ liệu tự đổ thẳng từ DMS về, không cần copy hay Gist.
// @author       XDV VinFast Huy Tiến Dũng Sa Đéc (S42001)
// @match        https://nguyentaiduc97.github.io/quan-tri-xdv-web/*
// @match        http://localhost/*
// @match        http://127.0.0.1/*
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      dealer-portal-api.vinfast.com
// @connect      dealer-portal.vinfast.com
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  const BRIDGE_VERSION = '1.0.0';
  const ALLOWED_PREFIX = 'https://dealer-portal-api.vinfast.com/';
  const TARGET_WIN = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  function isAllowedUrl(url) {
    return typeof url === 'string' && url.startsWith(ALLOWED_PREFIX);
  }

  function parseResponseHeaders(raw) {
    const map = {};
    String(raw || '')
      .split(/\r?\n/)
      .forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) {
          const k = line.slice(0, idx).trim().toLowerCase();
          const v = line.slice(idx + 1).trim();
          if (k) map[k] = v;
        }
      });
    return map;
  }

  function gmGetJson(url, opts = {}) {
    return new Promise((resolve, reject) => {
      if (!isAllowedUrl(url)) {
        reject(new Error('CHỈ ĐỌC DMS: URL không thuộc dealer-portal-api.vinfast.com'));
        return;
      }
      const gmXhr =
        typeof GM_xmlhttpRequest === 'function'
          ? GM_xmlhttpRequest
          : typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
            ? GM.xmlHttpRequest
            : null;
      if (!gmXhr) {
        reject(new Error('Trình quản lý Userscript chưa cấp quyền GM_xmlhttpRequest.'));
        return;
      }

      const headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
      gmXhr({
        method: 'GET',
        url,
        headers,
        anonymous: false,
        timeout: Number(opts.timeoutMs) || 25000,
        onload(resp) {
          resolve({
            ok: resp.status >= 200 && resp.status < 300,
            status: Number(resp.status) || 0,
            headers: parseResponseHeaders(resp.responseHeaders),
            text: typeof resp.responseText === 'string' ? resp.responseText : '',
          });
        },
        onerror() {
          reject(new Error('Không kết nối được tới dealer-portal-api.vinfast.com (kiểm tra mạng hoặc quyền @connect).'));
        },
        ontimeout() {
          reject(new Error('Quá thời gian chờ phản hồi từ DMS (timeout).'));
        },
      });
    });
  }

  const bridgeApi = {
    version: BRIDGE_VERSION,
    readOnly: true,
    allowedPrefix: ALLOWED_PREFIX,
    ping() {
      return { ok: true, version: BRIDGE_VERSION, readOnly: true };
    },
    get(url, opts) {
      return gmGetJson(url, opts);
    },
  };

  try {
    TARGET_WIN.__S42001_DMS_BRIDGE__ = bridgeApi;
  } catch (_) {
    // Fallback sang postMessage bên dưới nếu môi trường cô lập unsafeWindow
  }

  // Kênh postMessage dự phòng (hoạt động tốt cả trên Firefox / Stay iOS khi unsafeWindow bị cô lập)
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || typeof ev.data !== 'object') return;
    if (ev.data.type === 'S42001_DMS_BRIDGE_PING') {
      window.postMessage(
        {
          type: 'S42001_DMS_BRIDGE_PONG',
          reqId: ev.data.reqId || null,
          version: BRIDGE_VERSION,
          readOnly: true,
        },
        '*'
      );
      return;
    }
    if (ev.data.type === 'S42001_DMS_BRIDGE_GET') {
      const reqId = ev.data.reqId;
      gmGetJson(ev.data.url, ev.data.opts || {})
        .then((res) => {
          window.postMessage({ type: 'S42001_DMS_BRIDGE_RES', reqId, ok: true, response: res }, '*');
        })
        .catch((err) => {
          window.postMessage(
            { type: 'S42001_DMS_BRIDGE_RES', reqId, ok: false, error: err && err.message ? err.message : String(err) },
            '*'
          );
        });
    }
  });

  // Thông báo ngay cho App 3S biết cầu nối đã sẵn sàng
  try {
    TARGET_WIN.dispatchEvent(new CustomEvent('s42001-dms-bridge-ready', { detail: { version: BRIDGE_VERSION } }));
  } catch (_) {
    // ignore
  }
})();
