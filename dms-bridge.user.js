// ==UserScript==
// @name         S42001 – Cầu nối trực tiếp DMS ↔ Quản trị XDV 3S (Chỉ đọc GET)
// @namespace    https://github.com/NguyenTaiDuc97/quan-tri-xdv-web
// @version      2.0.2
// @description  Cầu nối CHỈ ĐỌC (GET-only) giữa VinFast DMS và App Quản trị XDV 3S — hỗ trợ cả PC (Tampermonkey) và iPhone Safari (Stay). Tự đổ WC/WT, WO tồn W, Doanh thu, Phụ tùng VOR, Kho Xe Mới, Lịch hẹn & Đối soát Kế toán DMS.
// @author       XDV VinFast Huy Tiến Dũng Sa Đéc (S42001)
// @match        https://nguyentaiduc97.github.io/quan-tri-xdv-web/*
// @match        https://dealer-portal.vinfast.com/*
// @match        http://localhost/*
// @match        http://127.0.0.1/*
// @require      https://nguyentaiduc97.github.io/quan-tri-xdv-web/dms-engine.js?v=2.0.2
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM.setValue
// @grant        GM.getValue
// @grant        GM.deleteValue
// @grant        unsafeWindow
// @connect      dealer-portal-api.vinfast.com
// @connect      dealer-portal.vinfast.com
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const BRIDGE_VERSION = '2.0.2';
  const ALLOWED_PREFIX = 'https://dealer-portal-api.vinfast.com/';
  const KEY_PENDING = 's42001_relay_pending_v2';
  const KEY_PAYLOAD = 's42001_direct_payload_v2';
  const RELAY_TTL_MS = 10 * 60 * 1000; // 10 phút
  const TARGET_WIN = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  // ========================================================================
  // Cross-manager GM storage helpers (hỗ trợ cả Stay iOS async GM.* và Tampermonkey sync GM_*)
  // ========================================================================
  async function gmSet(key, value) {
    if (typeof GM !== 'undefined' && typeof GM.setValue === 'function') {
      return GM.setValue(key, value);
    }
    if (typeof GM_setValue === 'function') {
      GM_setValue(key, value);
      return;
    }
    throw new Error('Userscript chưa được cấp quyền GM_setValue / GM.setValue.');
  }

  async function gmGet(key, fallback = null) {
    if (typeof GM !== 'undefined' && typeof GM.getValue === 'function') {
      const v = await GM.getValue(key, fallback);
      return v === undefined ? fallback : v;
    }
    if (typeof GM_getValue === 'function') {
      const v = GM_getValue(key, fallback);
      return v === undefined ? fallback : v;
    }
    return fallback;
  }

  async function gmDel(key) {
    if (typeof GM !== 'undefined' && typeof GM.deleteValue === 'function') {
      return GM.deleteValue(key);
    }
    if (typeof GM_deleteValue === 'function') {
      GM_deleteValue(key);
    }
  }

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

      const headers = Object.assign(
        {
          Accept: 'application/json',
          Origin: 'https://dealer-portal.vinfast.com',
          Referer: 'https://dealer-portal.vinfast.com/',
        },
        opts.headers || {}
      );
      gmXhr({
        method: 'GET',
        url,
        headers,
        anonymous: false,
        withCredentials: true,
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

  // ========================================================================
  // CHẾ ĐỘ 1: CHẠY TRÊN TRANG VINFAST DMS (dealer-portal.vinfast.com)
  // Dùng trực tiếp window.fetch(credentials:'include') cùng cookie Safari thật!
  // ========================================================================
  function mountDmsRelayRunner() {
    let cancelled = false;
    let isRunning = false;
    let retryTimer = null;

    function getOverlay() {
      let box = document.getElementById('s42001-relay-banner');
      if (!box && document.body) {
        box = document.createElement('div');
        box.id = 's42001-relay-banner';
        box.style.cssText = [
          'position:fixed',
          'top:12px',
          'left:12px',
          'right:12px',
          'z-index:2147483647',
          'max-width:520px',
          'margin:0 auto',
          'background:#0b2c68',
          'color:#ffffff',
          'padding:14px 16px',
          'border-radius:16px',
          'box-shadow:0 16px 40px rgba(0,0,0,0.32)',
          'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif',
          'font-size:13px',
          'line-height:1.45',
        ].join(';');
        box.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px">
            <strong style="font-size:14px">⚡ Cầu nối DMS → Quản trị XDV 3S</strong>
            <button id="s42001-relay-cancel" style="background:rgba(255,255,255,0.18);color:#fff;border:none;border-radius:99px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer">✕ Hủy</button>
          </div>
          <div id="s42001-relay-status" style="font-size:12.5px;color:#e0edff">Đang chuẩn bị kết nối phiên DMS...</div>
          <div id="s42001-relay-actions" style="display:none;margin-top:10px;gap:8px;flex-wrap:wrap">
            <button id="s42001-relay-retry" style="background:#10b981;color:#fff;border:none;border-radius:99px;padding:7px 14px;font-size:12px;font-weight:700;cursor:pointer">⚡ Đã đăng nhập — Kéo dữ liệu ngay</button>
          </div>
        `;
        document.body.appendChild(box);
        const cancelBtn = box.querySelector('#s42001-relay-cancel');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', async () => {
            cancelled = true;
            if (retryTimer) clearTimeout(retryTimer);
            await gmDel(KEY_PENDING);
            box.remove();
          });
        }
      }
      return box;
    }

    function setBanner(msg, showRetryBtn = false) {
      const box = getOverlay();
      if (!box) return;
      const st = box.querySelector('#s42001-relay-status');
      if (st) st.textContent = msg;
      const act = box.querySelector('#s42001-relay-actions');
      if (act) act.style.display = showRetryBtn ? 'flex' : 'none';
    }

    async function runRelaySync(returnUrl, mode = 'all') {
      if (cancelled || isRunning) return;
      isRunning = true;
      const engine =
        (typeof S42001DmsEngine !== 'undefined' && S42001DmsEngine) ||
        (typeof globalThis !== 'undefined' && globalThis.S42001DmsEngine) ||
        (typeof window !== 'undefined' && window.S42001DmsEngine);

      if (!engine || typeof engine.syncAllFromDms !== 'function') {
        setBanner('❌ Không nạp được bộ quét dms-engine.js. Anh thử cập nhật lại Cầu nối trong Stay/Tampermonkey.', false);
        isRunning = false;
        return;
      }

      const isApptOnly = mode === 'appointments' && typeof engine.syncAppointmentsOnly === 'function';
      const isAccOnly = mode === 'accounting' && typeof engine.syncAccountingOnly === 'function';
      setBanner(
        isApptOnly
          ? '📅 Đang kéo trực tiếp Lịch hẹn dịch vụ từ VinFast DMS (chỉ đọc GET)...'
          : isAccOnly
            ? '💳 Đang kéo trực tiếp WO quyết toán, Bảng kê WCS & Đơn PT từ VinFast DMS cho Kế toán...'
            : '⚡ Đang đọc dữ liệu trực tiếp từ phiên VinFast DMS (chỉ đọc GET)...',
        false
      );
      try {
        if (isApptOnly) {
          const apptRes = await engine.syncAppointmentsOnly({
            useNativeFetch: true,
            onProgress: (m) => {
              if (!cancelled) setBanner('📅 ' + m, false);
            },
          });
          if (cancelled) return;
          await gmSet(
            KEY_PAYLOAD,
            JSON.stringify({
              syncedAt: new Date().toISOString(),
              mode: 'appointments',
              appointments: apptRes.items || [],
              endpoint: apptRes.endpoint || '',
            })
          );
          await gmDel(KEY_PENDING);
          setBanner(
            `✅ Đã kéo xong ${(apptRes.items || []).length} lịch hẹn từ DMS! Đang quay lại trang Lịch hẹn...`,
            false
          );
        } else if (isAccOnly) {
          const accRes = await engine.syncAccountingOnly({
            useNativeFetch: true,
            onProgress: (m) => {
              if (!cancelled) setBanner('💳 ' + m, false);
            },
          });
          if (cancelled) return;
          await gmSet(
            KEY_PAYLOAD,
            JSON.stringify({
              syncedAt: new Date().toISOString(),
              mode: 'accounting',
              accountingDms: accRes.accountingDms,
              dailyRevenue: accRes.dailyRevenue || null,
              stats: accRes.stats,
            })
          );
          await gmDel(KEY_PENDING);
          const st = accRes.stats || {};
          setBanner(
            `✅ Đã kéo xong dữ liệu Kế toán DMS: ${st.accountingWoCount || 0} WO quyết toán · ${st.accountingWcsCount || 0} bảng kê WCS · ${st.accountingPoCount || 0} đơn PO! Đang quay lại mục Kế toán...`,
            false
          );
        } else {
          const res = await engine.syncAllFromDms({
            useNativeFetch: true,
            onProgress: (m) => {
              if (!cancelled) setBanner('⚡ ' + m, false);
            },
          });
          if (cancelled) return;
          await gmSet(
            KEY_PAYLOAD,
            JSON.stringify({
              syncedAt: new Date().toISOString(),
              mode: 'all',
              payload: res.payload,
              stats: res.stats,
            })
          );
          await gmDel(KEY_PENDING);
          const st = res.stats || {};
          setBanner(
            `✅ Đã kéo xong: ${(st.wcCount || 0) + (st.wtCount || 0)} chờ duyệt · ${st.woMissingCount || 0} WO tồn W · ${st.accountingWoCount || 0} WO kế toán · ${st.appointmentsCount || 0} lịch hẹn · ${st.vehicleTotal || 0} xe mới! Đang quay lại App 3S...`,
            false
          );
        }
        const backUrl = new URL(returnUrl || 'https://nguyentaiduc97.github.io/quan-tri-xdv-web/');
        backUrl.searchParams.set('dms_synced', isApptOnly ? 'appointments' : isAccOnly ? 'accounting' : '1');
        setTimeout(() => {
          window.location.href = backUrl.toString();
        }, 500);
      } catch (err) {
        isRunning = false;
        if (cancelled) return;
        if (err && err.code === 'DMS_AUTH_REQUIRED') {
          setBanner(
            '🔑 Anh đăng nhập tài khoản VinFast DMS bên dưới — xong hệ thống sẽ TỰ ĐỘNG kéo dữ liệu và quay lại App Quản trị XDV 3S!',
            true
          );
          const retryBtn = document.getElementById('s42001-relay-retry');
          if (retryBtn) {
            retryBtn.onclick = () => {
              if (retryTimer) clearTimeout(retryTimer);
              runRelaySync(returnUrl, mode);
            };
          }
          retryTimer = setTimeout(() => {
            if (!cancelled) runRelaySync(returnUrl, mode);
          }, 4000);
        } else {
          setBanner('❌ Lỗi đọc DMS: ' + (err && err.message ? err.message : String(err)), true);
          const retryBtn = document.getElementById('s42001-relay-retry');
          if (retryBtn) {
            retryBtn.textContent = '🔄 Thử kéo lại';
            retryBtn.onclick = () => runRelaySync(returnUrl, mode);
          }
        }
      }
    }

    async function checkAndRun() {
      let returnUrl = '';
      let mode = 'all';
      try {
        const params = new URLSearchParams(window.location.search || '');
        const fromUrl = params.get('s42001_sync_return');
        const modeFromUrl = params.get('s42001_sync_mode') || 'all';
        if (fromUrl && /^https?:\/\//i.test(fromUrl)) {
          returnUrl = fromUrl;
          mode = modeFromUrl;
          await gmSet(KEY_PENDING, JSON.stringify({ returnUrl, mode, ts: Date.now() }));
        } else {
          const raw = await gmGet(KEY_PENDING, null);
          if (raw) {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (parsed && parsed.returnUrl && Date.now() - Number(parsed.ts || 0) <= RELAY_TTL_MS) {
              returnUrl = parsed.returnUrl;
              mode = parsed.mode || 'all';
            } else {
              await gmDel(KEY_PENDING);
            }
          }
        }
      } catch (_) {
        return;
      }
      if (!returnUrl) return;
      // Chờ ngắn để SPA DMS ổn định cookie sau chuyển trang
      setTimeout(() => runRelaySync(returnUrl, mode), 900);
    }

    checkAndRun();
  }

  // ========================================================================
  // CHẾ ĐỘ 2: CHẠY TRÊN APP QUẢN TRỊ XDV 3S (nguyentaiduc97.github.io)
  // ========================================================================
  function mountAppBridge() {
    async function consumePayload() {
      try {
        const raw = await gmGet(KEY_PAYLOAD, null);
        if (!raw) return null;
        await gmDel(KEY_PAYLOAD);
        return typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch (_) {
        return null;
      }
    }

    async function startRelay(returnUrl, mode = 'all') {
      const cleanReturn = String(returnUrl || window.location.href).split('#')[0];
      const u = new URL(cleanReturn);
      u.searchParams.delete('dms_synced');
      const finalReturn = u.toString();
      await gmSet(KEY_PENDING, JSON.stringify({ returnUrl: finalReturn, mode, ts: Date.now() }));
      const target =
        'https://dealer-portal.vinfast.com/?s42001_sync_return=' +
        encodeURIComponent(finalReturn) +
        (mode && mode !== 'all' ? '&s42001_sync_mode=' + encodeURIComponent(mode) : '');
      window.location.href = target;
      return { ok: true, target };
    }

    const bridgeApi = {
      version: BRIDGE_VERSION,
      readOnly: true,
      supportsRelay: true,
      allowedPrefix: ALLOWED_PREFIX,
      ping() {
        return { ok: true, version: BRIDGE_VERSION, readOnly: true, supportsRelay: true };
      },
      get(url, opts) {
        return gmGetJson(url, opts);
      },
      consumePayload,
      startRelay,
    };

    try {
      TARGET_WIN.__S42001_DMS_BRIDGE__ = bridgeApi;
    } catch (_) {
      // Fallback sang postMessage bên dưới nếu môi trường cô lập unsafeWindow
    }

    window.addEventListener('message', (ev) => {
      if (ev.source !== window || !ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === 'S42001_DMS_BRIDGE_PING') {
        window.postMessage(
          {
            type: 'S42001_DMS_BRIDGE_PONG',
            reqId: ev.data.reqId || null,
            version: BRIDGE_VERSION,
            readOnly: true,
            supportsRelay: true,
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
        return;
      }
      if (ev.data.type === 'S42001_DMS_BRIDGE_CONSUME_PAYLOAD') {
        const reqId = ev.data.reqId;
        consumePayload()
          .then((payload) => {
            window.postMessage({ type: 'S42001_DMS_BRIDGE_PAYLOAD_RES', reqId, payload }, '*');
          })
          .catch(() => {
            window.postMessage({ type: 'S42001_DMS_BRIDGE_PAYLOAD_RES', reqId, payload: null }, '*');
          });
        return;
      }
      if (ev.data.type === 'S42001_DMS_BRIDGE_START_RELAY') {
        startRelay(ev.data.returnUrl || window.location.href, ev.data.mode || 'all');
      }
    });

    try {
      TARGET_WIN.dispatchEvent(
        new CustomEvent('s42001-dms-bridge-ready', { detail: { version: BRIDGE_VERSION, supportsRelay: true } })
      );
    } catch (_) {
      // ignore
    }
  }

  const host = String(window.location.hostname || '').toLowerCase();
  if (host === 'dealer-portal.vinfast.com') {
    mountDmsRelayRunner();
  } else {
    mountAppBridge();
  }
})();
