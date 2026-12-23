/* ==========================================================================
   KẾ TOÁN XƯỞNG DỊCH VỤ VINFAST 3S (S42001) — Accounting Kernel Module
   Chọn lọc từ kiến trúc open-ketoan (Thông tư 99/2025-TT-BTC):
   1. Không chứng từ hợp lệ → không có bút toán (truy vết nguồn 100%)
   2. Cân đối cứng Σ Nợ === Σ Có cho mọi chứng từ
   3. Sổ cái chỉ thêm (Append-only) — hủy/sửa bằng bút toán ghi âm (Storno)
   4. Khóa kỳ kế toán (Period Lock) + Tự kiểm toán (SelfCheck) + ACC41
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 's42001_ketoan_xdv_v1';

  // ============================================================
  // HỆ THỐNG TÀI KHOẢN CHUẨN THÔNG TƯ 99/2025-TT-BTC CHO XDV 3S
  // ============================================================
  const CHART_OF_ACCOUNTS = [
    { code: '111', name: 'Tiền mặt (Quỹ XDV)', group: 'TS', side: 'N' },
    { code: '112', name: 'Tiền gửi không kỳ hạn (TT99)', group: 'TS', side: 'N' },
    { code: '113', name: 'Tiền đang chuyển (QR / Thẻ)', group: 'TS', side: 'N' },
    { code: '1311', name: 'Phải thu VinFast – Bảo hành (WCS)', group: 'TS', side: 'N' },
    { code: '1312', name: 'Phải thu Hãng Bảo hiểm Đồng sơn', group: 'TS', side: 'N' },
    { code: '1313', name: 'Phải thu VinFast – Cứu hộ (CPCH)', group: 'TS', side: 'N' },
    { code: '1319', name: 'Phải thu Khách hàng dịch vụ', group: 'TS', side: 'N' },
    { code: '1331', name: 'Thuế GTGT được khấu trừ (Đầu vào)', group: 'TS', side: 'N' },
    { code: '152', name: 'Vật tư sơn / nhám / hóa chất', group: 'TS', side: 'N' },
    { code: '156', name: 'Phụ tùng / Hàng hóa', group: 'TS', side: 'N' },
    { code: '242', name: 'Chi phí chờ phân bổ (TT99)', group: 'TS', side: 'N' },
    { code: '3311', name: 'Phải trả NCC Vật tư mua ngoài', group: 'NV', side: 'C' },
    { code: '3312', name: 'Phải trả Gia công thuê ngoài', group: 'NV', side: 'C' },
    { code: '3313', name: 'Phải trả ĐVCH kéo / cẩu cứu hộ', group: 'NV', side: 'C' },
    { code: '3331', name: 'Thuế GTGT phải nộp (Đầu ra)', group: 'NV', side: 'C' },
    { code: '334', name: 'Phải trả người lao động (KTV / CVDV)', group: 'NV', side: 'C' },
    { code: '3387', name: 'Doanh thu chờ phân bổ (TT99)', group: 'NV', side: 'C' },
    { code: '5111', name: 'Doanh thu Phụ kiện / Khác', group: 'DT', side: 'C' },
    { code: '51131', name: 'Doanh thu Bảo hành VinFast (WC)', group: 'DT', side: 'C' },
    { code: '51132', name: 'Doanh thu Sửa chữa & Bảo dưỡng', group: 'DT', side: 'C' },
    { code: '51133', name: 'Doanh thu Đồng sơn & Bảo hiểm', group: 'DT', side: 'C' },
    { code: '51134', name: 'Doanh thu Cứu hộ RSA (WT)', group: 'DT', side: 'C' },
    { code: '6321', name: 'Giá vốn Phụ tùng & Vật tư XDV', group: 'CP', side: 'N' },
    { code: '6322', name: 'Giá vốn Gia công thuê ngoài', group: 'CP', side: 'N' },
    { code: '6323', name: 'Chi phí ĐVCH cứu hộ', group: 'CP', side: 'N' },
    { code: '641', name: 'Chi phí bán hàng & Hỗ trợ CKTGSC', group: 'CP', side: 'N' },
    { code: '642', name: 'Chi phí quản lý & Vận hành xưởng', group: 'CP', side: 'N' },
  ];
  const COA_MAP = Object.fromEntries(CHART_OF_ACCOUNTS.map((a) => [a.code, a]));

  // ============================================================
  // LÝ DO NGHIỆP VỤ XDV (ACC41 — chọn lý do → tự định khoản)
  // ============================================================
  const DEFAULT_REASONS = [
    { code: 'THU_DV_KH', label: 'Thu tiền KH Sửa chữa / Bảo dưỡng', flow: 'IN', docDefault: 'PT', debit: '111', credit: '51132', vatAcct: '3331', vatDir: 'OUT', defaultVat: 8 },
    { code: 'THU_DS_KH', label: 'Thu tiền KH Đồng sơn / Miễn thường BH', flow: 'IN', docDefault: 'BC', debit: '112', credit: '51133', vatAcct: '3331', vatDir: 'OUT', defaultVat: 8 },
    { code: 'THU_VF_BH', label: 'Thu tiền VinFast TT Bảo hành (WCS)', flow: 'IN', docDefault: 'BC', debit: '112', credit: '1311', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'THU_HANG_BH', label: 'Thu tiền Hãng Bảo hiểm Đồng sơn', flow: 'IN', docDefault: 'BC', debit: '112', credit: '1312', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'THU_VF_RSA', label: 'Thu tiền VinFast hoàn CPCH Cứu hộ', flow: 'IN', docDefault: 'BC', debit: '112', credit: '1313', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'THU_PK_KHAC', label: 'Thu bán Phụ kiện / Thu nhập khác', flow: 'IN', docDefault: 'PT', debit: '111', credit: '5111', vatAcct: '3331', vatDir: 'OUT', defaultVat: 10 },
    { code: 'CHI_NCC_VT', label: 'Chi thanh toán NCC Vật tư (Sơn/Nhám)', flow: 'OUT', docDefault: 'BN', debit: '3311', credit: '112', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'CHI_THUE_NGOAI', label: 'Chi thanh toán Gia công thuê ngoài', flow: 'OUT', docDefault: 'BN', debit: '3312', credit: '112', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'CHI_DVCH_RSA', label: 'Chi trả ĐVCH kéo / cẩu cứu hộ', flow: 'OUT', docDefault: 'PC', debit: '6323', credit: '111', vatAcct: '1331', vatDir: 'IN', defaultVat: 8 },
    { code: 'CHI_CKTGSC', label: 'Chi hỗ trợ khách hàng CKTGSC', flow: 'OUT', docDefault: 'PC', debit: '641', credit: '111', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'CHI_LUONG_XDV', label: 'Chi lương / thưởng KTV & CVDV', flow: 'OUT', docDefault: 'BN', debit: '334', credit: '112', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'CHI_VAN_HANH', label: 'Chi phí vận hành xưởng (Điện/Nước/MB/VPP)', flow: 'OUT', docDefault: 'PC', debit: '642', credit: '111', vatAcct: '1331', vatDir: 'IN', defaultVat: 8 },
    { code: 'CHI_NOP_VAT', label: 'Nộp thuế GTGT vào NSNN', flow: 'OUT', docDefault: 'BN', debit: '3331', credit: '112', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'CHUYEN_QUY_NH', label: 'Nộp tiền mặt vào Ngân hàng (111 → 112)', flow: 'BOTH', docDefault: 'PKT', debit: '112', credit: '111', vatAcct: '', vatDir: '', defaultVat: 0 },
    { code: 'RUT_NH_QUY', label: 'Rút tiền Ngân hàng nhập Quỹ TM (112 → 111)', flow: 'BOTH', docDefault: 'PKT', debit: '111', credit: '112', vatAcct: '', vatDir: '', defaultVat: 0 },
  ];

  // ============================================================
  // STATE & PERSISTENCE
  // ============================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) || {};
    } catch (_) {
      return {};
    }
  }

  const saved = loadState();
  const KT3S = {
    entries: Array.isArray(saved.entries) ? saved.entries : [], // Append-only ledger documents
    lockedPeriods: Array.isArray(saved.lockedPeriods) ? saved.lockedPeriods : [], // ['2026-11', ...]
    lockHistory: Array.isArray(saved.lockHistory) ? saved.lockHistory : [],
    acc41Overrides: saved.acc41Overrides && typeof saved.acc41Overrides === 'object' ? saved.acc41Overrides : {},
    // UI state
    quyFilter: 'ALL', // ALL | 111 | 112 | IN | OUT
    quySearch: '',
    socaiSubTab: 'journal', // journal | trial | vat | acc41
    congnoSubTab: 'all', // all | ar | ap
    arApSearch: '',
    dmsSubTab: 'wo', // wo | wcs | po | ar
    dmsWoCat: 'ALL', // ALL | WARRANTY | REPAIR | BODY_PAINT | INTERNAL
    dmsWoStatus: 'ALL', // ALL | UNPOSTED | POSTED
    dmsSearch: '',
  };

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          entries: KT3S.entries,
          lockedPeriods: KT3S.lockedPeriods,
          lockHistory: KT3S.lockHistory,
          acc41Overrides: KT3S.acc41Overrides,
        })
      );
    } catch (_) {
      // ignore storage quota errors
    }
  }

  // ============================================================
  // HELPERS
  // ============================================================
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function vnd(n) {
    const v = Number(n) || 0;
    if (!Number.isFinite(v)) return '0đ';
    return Math.round(v).toLocaleString('vi-VN') + 'đ';
  }

  function fmtDate(d) {
    if (!d) return '—';
    const s = String(d).slice(0, 10);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function currentPeriod() {
    const mf = document.getElementById('month-filter')?.value || '';
    return /^\d{4}-\d{2}$/.test(mf) ? mf : todayStr().slice(0, 7);
  }

  function activeFilterMonth() {
    const mf = document.getElementById('month-filter')?.value || '';
    return /^\d{4}-\d{2}$/.test(mf) ? mf : '';
  }

  function matchesMonth(dateStr, filterYm) {
    if (!filterYm) return true;
    return String(dateStr || '').slice(0, 7) === filterYm;
  }

  function diffDays(fromStr, toStr) {
    if (!fromStr) return 0;
    const a = new Date(String(fromStr).slice(0, 10));
    const b = new Date(String(toStr || todayStr()).slice(0, 10));
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
    return Math.floor((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
  }

  function notify(msg, type) {
    if (typeof window.toast === 'function') window.toast(msg, type || 'ok');
    else alert(msg);
  }

  function getAppDb() {
    return typeof window.DB === 'object' && window.DB ? window.DB : {};
  }

  function getActorName() {
    try {
      const pill = document.querySelector('#user-pill .u-name');
      if (pill && pill.textContent) return pill.textContent.trim();
    } catch (_) {}
    return 'Kế toán / Admin';
  }

  function canWriteKt() {
    if (typeof window.canEdit === 'function') return window.canEdit('kt');
    return true;
  }

  function getReasons() {
    return DEFAULT_REASONS.map((r) => {
      const ov = KT3S.acc41Overrides[r.code] || {};
      return Object.assign({}, r, ov);
    });
  }

  function getReason(code) {
    return getReasons().find((r) => r.code === code) || null;
  }

  function isPeriodLocked(dateOrYm) {
    const ym = String(dateOrYm || '').slice(0, 7);
    return Boolean(ym && KT3S.lockedPeriods.includes(ym));
  }

  function nextDocNo(docType, dateStr) {
    const ym = String(dateStr || todayStr()).slice(2, 7).replace('-', ''); // YYMM
    const prefix = `${docType}-${ym}-`;
    let maxSeq = 0;
    KT3S.entries.forEach((e) => {
      if (String(e.docNo || '').startsWith(prefix)) {
        const n = parseInt(String(e.docNo).slice(prefix.length), 10);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    });
    return prefix + String(maxSeq + 1).padStart(3, '0');
  }

  // ============================================================
  // ACCOUNTING KERNEL — 4 BẤT BIẾN (theo open-ketoan)
  // ============================================================
  function buildJournalLines({ docType, reasonCode, totalAmount, vatRate, payAccount }) {
    const reason = getReason(reasonCode);
    if (!reason) throw new Error('Chưa chọn lý do nghiệp vụ hợp lệ.');
    const gross = Math.round(Number(totalAmount) || 0);
    if (gross === 0) throw new Error('Số tiền phải khác 0.');
    const rate = Math.max(0, Number(vatRate) || 0);

    // Xác định tài khoản tiền theo loại chứng từ (PT/PC -> 111, BC/BN -> 112) nếu người dùng chọn
    let debitAcc = reason.debit;
    let creditAcc = reason.credit;
    if (payAccount && (payAccount === '111' || payAccount === '112' || payAccount === '113')) {
      if (reason.flow === 'IN') debitAcc = payAccount;
      else if (reason.flow === 'OUT') creditAcc = payAccount;
    } else if (docType === 'PT' && reason.flow === 'IN') {
      debitAcc = '111';
    } else if (docType === 'BC' && reason.flow === 'IN') {
      debitAcc = '112';
    } else if (docType === 'PC' && reason.flow === 'OUT') {
      creditAcc = '111';
    } else if (docType === 'BN' && reason.flow === 'OUT') {
      creditAcc = '112';
    }

    const lines = [];
    if (rate > 0 && reason.vatAcct) {
      const net = Math.round(gross / (1 + rate / 100));
      const vat = gross - net;
      if (reason.vatDir === 'OUT') {
        lines.push({ account: debitAcc, debit: gross, credit: 0 });
        lines.push({ account: creditAcc, debit: 0, credit: net });
        lines.push({ account: reason.vatAcct, debit: 0, credit: vat });
      } else {
        lines.push({ account: debitAcc, debit: net, credit: 0 });
        lines.push({ account: reason.vatAcct, debit: vat, credit: 0 });
        lines.push({ account: creditAcc, debit: 0, credit: gross });
      }
    } else {
      lines.push({ account: debitAcc, debit: gross, credit: 0 });
      lines.push({ account: creditAcc, debit: 0, credit: gross });
    }
    return lines;
  }

  function validateEntryInvariants(entry) {
    // Bất biến 1: Có chứng từ nguồn hợp lệ
    if (!entry.docNo || !entry.date || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
      throw new Error('Vi phạm bất biến #1: Thiếu số chứng từ hoặc ngày hạch toán (YYYY-MM-DD).');
    }
    if (!Array.isArray(entry.lines) || entry.lines.length < 2) {
      throw new Error('Vi phạm bất biến #1: Bút toán phải có ít nhất 2 dòng Nợ / Có.');
    }
    // Bất biến 4: Không ghi vào kỳ đã khóa
    if (isPeriodLocked(entry.date)) {
      throw new Error(`Vi phạm bất biến #4: Kỳ kế toán ${entry.date.slice(0, 7)} đã KHÓA SỔ — không được phép ghi chứng từ mới.`);
    }
    // Bất biến 2: Cân đối cứng Σ Nợ === Σ Có
    let sumD = 0;
    let sumC = 0;
    for (const ln of entry.lines) {
      if (!ln.account || !COA_MAP[ln.account]) {
        throw new Error(`Tài khoản "${ln.account}" không nằm trong Danh mục TT99/2025.`);
      }
      sumD += Math.round(Number(ln.debit) || 0);
      sumC += Math.round(Number(ln.credit) || 0);
    }
    if (sumD !== sumC) {
      throw new Error(`Vi phạm bất biến #2: Bút toán lệch cân đối (Tổng Nợ ${vnd(sumD)} ≠ Tổng Có ${vnd(sumC)}).`);
    }
    if (sumD === 0) {
      throw new Error('Tổng giá trị bút toán phải khác 0.');
    }
    return true;
  }

  function isEntryReversed(entry) {
    if (!entry) return false;
    return KT3S.entries.some(
      (s) => s.isStorno && ((s.refEntryId && s.refEntryId === entry.id) || (!s.refEntryId && s.refDocNo === entry.docNo))
    );
  }

  function ensureUniqueDocNo(baseDocNo) {
    const used = new Set(KT3S.entries.map((e) => e.docNo));
    if (!used.has(baseDocNo)) return baseDocNo;
    let seq = 2;
    while (used.has(`${baseDocNo}-R${seq}`)) seq++;
    return `${baseDocNo}-R${seq}`;
  }

  function postEntry(payload) {
    // Idempotency: nếu có sourceKey đã ghi rồi (và chưa bị ghi âm Storno) thì bỏ qua (không bao giờ ghi trùng)
    if (payload.sourceKey) {
      const existed = KT3S.entries.find(
        (e) => e.sourceKey === payload.sourceKey && !e.isStorno && !isEntryReversed(e)
      );
      if (existed) return { skipped: true, entry: existed };
    }
    const rawDocNo = payload.docNo || nextDocNo(payload.docType || 'PKT', payload.date);
    const entry = {
      id: 'kt3s_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      docNo: ensureUniqueDocNo(rawDocNo),
      docType: payload.docType || 'PKT',
      date: payload.date || todayStr(),
      reasonCode: payload.reasonCode || 'MANUAL',
      partner: String(payload.partner || '').trim(),
      memo: String(payload.memo || '').trim(),
      invoiceNo: String(payload.invoiceNo || '').trim(),
      invoiceDate: String(payload.invoiceDate || '').trim(),
      vatRate: Number(payload.vatRate) || 0,
      amount: Math.round(Number(payload.amount) || 0),
      lines: payload.lines,
      sourceType: payload.sourceType || 'manual',
      sourceKey: payload.sourceKey || '',
      isStorno: Boolean(payload.isStorno),
      refDocNo: payload.refDocNo || '',
      refEntryId: payload.refEntryId || '',
      createdBy: payload.createdBy || getActorName(),
      createdAt: new Date().toISOString(),
    };
    validateEntryInvariants(entry);
    KT3S.entries.push(entry); // Append-only!
    persist();
    return { skipped: false, entry };
  }

  // Bất biến 3 (open-ketoan §3.1): Hủy / sửa chứng từ bằng BÚT TOÁN GHI ÂM (Storno)
  function stornoEntry(entryId, reasonText) {
    const orig = KT3S.entries.find((e) => e.id === entryId);
    if (!orig) throw new Error('Không tìm thấy chứng từ gốc.');
    if (orig.isStorno) throw new Error('Không thể ghi âm một bút toán đã là ghi âm.');
    if (isEntryReversed(orig)) {
      throw new Error(`Chứng từ ${orig.docNo} đã được ghi âm hủy trước đó rồi.`);
    }
    const stornoDate = isPeriodLocked(orig.date) ? todayStr() : orig.date;
    if (isPeriodLocked(stornoDate)) {
      throw new Error(`Kỳ ${stornoDate.slice(0, 7)} đang bị khóa sổ, hãy mở kỳ hiện tại trước khi ghi âm.`);
    }
    const negLines = orig.lines.map((ln) => ({
      account: ln.account,
      debit: -(Math.round(Number(ln.debit) || 0)),
      credit: -(Math.round(Number(ln.credit) || 0)),
    }));
    return postEntry({
      docType: 'ADJ',
      docNo: `STR-${orig.docNo}`,
      date: stornoDate,
      reasonCode: orig.reasonCode,
      partner: orig.partner,
      memo: `[GHI ÂM HỦY ${orig.docNo}] ${reasonText || 'Điều chỉnh sai sót'}`,
      invoiceNo: orig.invoiceNo,
      invoiceDate: orig.invoiceDate,
      vatRate: orig.vatRate,
      amount: -orig.amount,
      lines: negLines,
      sourceType: 'storno',
      isStorno: true,
      refDocNo: orig.docNo,
      refEntryId: orig.id,
    });
  }

  // ============================================================
  // TỰ ĐỘNG HẠCH TOÁN TỪ DỮ LIỆU APP 3S (IDEMPOTENT)
  // ============================================================
  function autoPostFromAppDb() {
    const db = getAppDb();
    let created = 0;
    let skipped = 0;
    let blockedLocked = 0;

    const tryPost = (cfg) => {
      if (isPeriodLocked(cfg.date)) {
        blockedLocked++;
        return;
      }
      try {
        const res = postEntry(cfg);
        if (res.skipped) skipped++;
        else created++;
      } catch (_) {
        skipped++;
      }
    };

    // 1. YCBH Bảo hành (DB.ycbh + DB.kt)
    (db.ycbh || []).forEach((r) => {
      const amt = Math.round(Number(r.gt) || 0);
      if (!r || !r.ngayPD || amt <= 0) return;
      const net = Math.round(amt / 1.08);
      const vat = amt - net;
      const ref = r.soYCBH || r.wo || r.vin || r.id;
      tryPost({
        docType: 'PKT',
        docNo: `AUTO-WC-${String(ref).slice(-10)}`,
        date: String(r.ngayPD).slice(0, 10),
        reasonCode: 'AUTO_YCBH_PD',
        partner: 'VinFast Việt Nam (Bảo hành)',
        memo: `Ghi nhận phải thu YCBH ${ref} (${r.model || ''} · ${r.vin || ''})`,
        vatRate: 8,
        amount: amt,
        lines: [
          { account: '1311', debit: amt, credit: 0 },
          { account: '51131', debit: 0, credit: net },
          { account: '3331', debit: 0, credit: vat },
        ],
        sourceType: 'ycbh_pd',
        sourceKey: `ycbh_pd:${r.id}`,
      });
      const kt = (db.kt || {})[r.id];
      if (kt && kt.tt === 'da-tt') {
        tryPost({
          docType: 'BC',
          docNo: `AUTO-WCTT-${String(ref).slice(-9)}`,
          date: String(kt.ngayTT || r.ngayPD).slice(0, 10),
          reasonCode: 'THU_VF_BH',
          partner: 'VinFast Việt Nam (Bảo hành)',
          memo: `VinFast thanh toán YCBH ${ref}${kt.thangBK ? ' · BK ' + kt.thangBK : ''}`,
          vatRate: 0,
          amount: amt,
          lines: [
            { account: '112', debit: amt, credit: 0 },
            { account: '1311', debit: 0, credit: amt },
          ],
          sourceType: 'ycbh_tt',
          sourceKey: `ycbh_tt:${r.id}`,
        });
      }
    });

    // 2. Bảo hiểm Đồng sơn (DB.bh + DB.ktbh)
    (db.bh || []).forEach((r) => {
      const amt = Math.round(Number(r.gt) || 0);
      const kt = (db.ktbh || {})[r.id] || {};
      if (!r || amt <= 0) return;
      if (kt.tt === 'da-xuat-hd' || kt.tt === 'tien-da-ve') {
        const invDate = String(kt.ngayXuatHD || r.ngayDuyet || r.ngayVao || todayStr()).slice(0, 10);
        const net = Math.round(amt / 1.08);
        const vat = amt - net;
        tryPost({
          docType: 'PKT',
          docNo: `AUTO-BH-${String(r.wo || r.bienSo || r.id).slice(-10)}`,
          date: invDate,
          reasonCode: 'AUTO_BH_HD',
          partner: r.hangBH || 'Hãng Bảo hiểm',
          memo: `Xuất HĐ Bảo hiểm Đồng sơn ${r.bienSo || ''} (${r.wo || ''})`,
          vatRate: 8,
          amount: amt,
          lines: [
            { account: '1312', debit: amt, credit: 0 },
            { account: '51133', debit: 0, credit: net },
            { account: '3331', debit: 0, credit: vat },
          ],
          sourceType: 'bh_hd',
          sourceKey: `bh_hd:${r.id}`,
        });
      }
      if (kt.tt === 'tien-da-ve') {
        tryPost({
          docType: 'BC',
          docNo: `AUTO-BHTT-${String(r.wo || r.bienSo || r.id).slice(-9)}`,
          date: String(kt.ngayTT || kt.ngayXuatHD || todayStr()).slice(0, 10),
          reasonCode: 'THU_HANG_BH',
          partner: r.hangBH || 'Hãng Bảo hiểm',
          memo: `Hãng BH ${r.hangBH || ''} chuyển tiền xe ${r.bienSo || ''}`,
          vatRate: 0,
          amount: amt,
          lines: [
            { account: '112', debit: amt, credit: 0 },
            { account: '1312', debit: 0, credit: amt },
          ],
          sourceType: 'bh_tt',
          sourceKey: `bh_tt:${r.id}`,
        });
      }
    });

    // 3. Cứu hộ CPCH (DB.rsa + DB.ktrsa)
    (db.rsa || []).forEach((r) => {
      const kt = (db.ktrsa || {})[r.id] || {};
      const c = typeof window.rsaTienObj === 'function' ? window.rsaTienObj(r) : null;
      const amt = Math.round(Number(c?.tongThanhToan || r.soTienDMS || 0));
      if (!r || amt <= 0) return;
      if (kt.tt === 'da-gui-kt' || kt.tt === 'kt-xac-nhan' || kt.tt === 'da-tt') {
        tryPost({
          docType: 'PKT',
          docNo: `AUTO-WT-${String(r.maRsa || r.id).slice(-10)}`,
          date: String(kt.ngayGuiKT || r.ngayDeXuatDMS || todayStr()).slice(0, 10),
          reasonCode: 'AUTO_RSA_AR',
          partner: 'VinFast Việt Nam (Cứu hộ CPCH)',
          memo: `Ghi nhận phải thu CPCH ${r.maRsa || ''} (${r.bienSo || ''})`,
          vatRate: 0,
          amount: amt,
          lines: [
            { account: '1313', debit: amt, credit: 0 },
            { account: '51134', debit: 0, credit: amt },
          ],
          sourceType: 'rsa_ar',
          sourceKey: `rsa_ar:${r.id}`,
        });
      }
      if (kt.tt === 'da-tt') {
        tryPost({
          docType: 'BC',
          docNo: `AUTO-WTTT-${String(r.maRsa || r.id).slice(-9)}`,
          date: String(kt.ngayTT || todayStr()).slice(0, 10),
          reasonCode: 'THU_VF_RSA',
          partner: 'VinFast Việt Nam (Cứu hộ CPCH)',
          memo: `VinFast hoàn CPCH ${r.maRsa || ''} (${r.bienSo || ''})`,
          vatRate: 0,
          amount: amt,
          lines: [
            { account: '112', debit: amt, credit: 0 },
            { account: '1313', debit: 0, credit: amt },
          ],
          sourceType: 'rsa_tt',
          sourceKey: `rsa_tt:${r.id}`,
        });
      }
    });

    // 4. Nhập vật tư mua ngoài (DB.vtNhap)
    (db.vtNhap || []).forEach((r) => {
      const net = Math.round(Number(r.thanhTien) || 0);
      if (!r || !r.ngay || net <= 0) return;
      const vatPct = Math.max(0, Number(r.vat) || 0);
      const vat = Math.round((net * vatPct) / 100);
      const gross = net + vat;
      const lines = [
        { account: '152', debit: net, credit: 0 },
        { account: '3311', debit: 0, credit: gross },
      ];
      if (vat > 0) lines.splice(1, 0, { account: '1331', debit: vat, credit: 0 });
      tryPost({
        docType: 'PKT',
        docNo: `AUTO-VT-${String(r.soCT || r.id).slice(-10)}`,
        date: String(r.ngay).slice(0, 10),
        reasonCode: 'AUTO_VT_NHAP',
        partner: String(r.ncc || 'NCC Vật tư').trim(),
        memo: `Nhập vật tư ${r.ma || ''} (SL ${r.sl || 0})${r.soHD ? ' · HĐ ' + r.soHD : ''}`,
        invoiceNo: r.soHD || '',
        invoiceDate: String(r.ngay).slice(0, 10),
        vatRate: vatPct,
        amount: gross,
        lines,
        sourceType: 'vt_nhap',
        sourceKey: `vt_nhap:${r.id}`,
      });
    });

    // 5. Gia công thuê ngoài (DB.vtThueNgoai)
    (db.vtThueNgoai || []).forEach((r) => {
      const amt = Math.round(Number(r.giaChot) || 0);
      if (!r || !r.ngayGui || amt <= 0) return;
      tryPost({
        docType: 'PKT',
        docNo: `AUTO-TN-${String(r.soRO || r.id).slice(-10)}`,
        date: String(r.ngayGui).slice(0, 10),
        reasonCode: 'AUTO_VT_TN',
        partner: String(r.donVi || 'Đơn vị gia công').trim(),
        memo: `Gia công thuê ngoài ${r.soRO || ''} (${r.bienSo || ''}): ${r.noiDung || r.hangMuc || ''}`,
        vatRate: 0,
        amount: amt,
        lines: [
          { account: '6322', debit: amt, credit: 0 },
          { account: '3312', debit: 0, credit: amt },
        ],
        sourceType: 'vt_tn',
        sourceKey: `vt_tn:${r.id}`,
      });
    });

    return { created, skipped, blockedLocked };
  }

  // ============================================================
  // ĐỌC DỮ LIỆU ĐỒNG BỘ DMS CHO KẾ TOÁN & HẠCH TOÁN 1 CHẠM
  // ============================================================
  function getDmsAccountingData() {
    let parsedTl = null;
    try {
      const raw = localStorage.getItem('s42001_xdv3s_troly_v1');
      parsedTl = raw ? JSON.parse(raw) : null;
    } catch (_) {
      parsedTl = null;
    }
    const sp = parsedTl?.syncPayload || null;
    const acc = sp?.accountingDms || null;
    const syncedAt = acc?.syncedAt || sp?.syncedAt || '';
    const isDemo = Boolean(parsedTl?.isDemoMode);

    const settledWos = Array.isArray(acc?.settledWos) ? acc.settledWos : [];
    const wcsSubmissions = Array.isArray(acc?.wcsSubmissions) ? acc.wcsSubmissions : [];
    let purchaseOrders = Array.isArray(acc?.purchaseOrders) ? acc.purchaseOrders : [];
    if (!purchaseOrders.length && Array.isArray(sp?.partsItems) && sp.partsItems.length > 0) {
      purchaseOrders = sp.partsItems.map((p) => ({
        poNumber: p.orderNumber || '—',
        orderType: p.orderType || 'VOR',
        orderTypeLabel: p.orderType || 'VOR',
        status: p.statusLabel || '',
        statusLabel: p.statusLabel || 'Đang xử lý',
        date: p.etaDate ? String(p.etaDate).slice(0, 10) : '',
        workOrderNumber: p.workOrderNumber || '',
        plate: p.plate || '',
        itemCount: 1,
        partSummary: p.partSummary || '',
        totalAmount: Number(p.totalAmount) || 0,
        supplier: 'VinFast Phụ tùng',
      }));
    }
    const receivables = Array.isArray(acc?.receivables)
      ? acc.receivables
      : Array.isArray(sp?.vehicleStock?.receivableList)
        ? sp.vehicleStock.receivableList
        : [];
    const revenueSummary = acc?.revenueSummary || sp?.dailyRevenue || null;

    return {
      hasData: Boolean(sp),
      isDemo,
      syncedAt,
      settledWos,
      wcsSubmissions,
      purchaseOrders,
      receivables,
      revenueSummary,
    };
  }

  function getActiveSourceKeySet() {
    const set = new Set();
    KT3S.entries.forEach((e) => {
      if (e.sourceKey && !e.isStorno && !isEntryReversed(e)) {
        set.add(e.sourceKey);
      }
    });
    return set;
  }

  function postDmsWoRecord(wo) {
    if (!wo || !wo.woNumber) throw new Error('Thiếu mã WO từ DMS.');
    const netAmt = Math.round(Number(wo.netAmount) || 0);
    if (netAmt <= 0) throw new Error(`WO ${wo.woNumber} có doanh thu = 0đ, không hạch toán.`);
    const vatRate = Number(wo.vatRatePct ?? 8);
    const grossAmt =
      Math.round(Number(wo.grossAmount) || 0) >= netAmt
        ? Math.round(Number(wo.grossAmount))
        : Math.round(netAmt * (1 + vatRate / 100));
    const vatAmt = Math.max(0, grossAmt - netAmt);

    // Tách dòng Có 511x chính xác nếu WO gồm nhiều hạng mục (Bảo hành + Sửa chữa + Đồng sơn)
    const revLines = [];
    const rW = Math.round(Number(wo.revWarranty) || 0);
    const rR = Math.round(Number(wo.revRepair) || 0);
    const rB = Math.round(Number(wo.revBodyPaint) || 0);
    const rI = Math.round(Number(wo.revInternal) || 0);
    const sumSplit = rW + rR + rB + rI;

    if (sumSplit > 0 && Math.abs(sumSplit - netAmt) <= 5) {
      const adjust = netAmt - sumSplit;
      if (rW > 0) revLines.push({ account: '51131', debit: 0, credit: rW });
      if (rR > 0) revLines.push({ account: '51132', debit: 0, credit: rR });
      if (rB > 0) revLines.push({ account: '51133', debit: 0, credit: rB });
      if (rI > 0) revLines.push({ account: '5111', debit: 0, credit: rI });
      if (adjust !== 0 && revLines.length > 0) revLines[0].credit += adjust;
    } else {
      const creditAcc =
        wo.category === 'WARRANTY'
          ? '51131'
          : wo.category === 'BODY_PAINT'
            ? '51133'
            : wo.category === 'INTERNAL'
              ? '5111'
              : '51132';
      revLines.push({ account: creditAcc, debit: 0, credit: netAmt });
    }

    const debitAcc =
      wo.category === 'WARRANTY'
        ? '1311'
        : wo.category === 'BODY_PAINT'
          ? '1312'
          : '1319';
    const partner =
      wo.category === 'WARRANTY'
        ? 'VinFast Việt Nam (Bảo hành)'
        : wo.category === 'BODY_PAINT'
          ? `Khách hàng / BH Đồng sơn (${wo.plate || wo.woNumber})`
          : `Khách hàng dịch vụ (${wo.plate || wo.woNumber})`;

    const lines = [{ account: debitAcc, debit: grossAmt, credit: 0 }, ...revLines];
    if (vatAmt > 0) lines.push({ account: '3331', debit: 0, credit: vatAmt });

    const docDate = /^\d{4}-\d{2}-\d{2}$/.test(String(wo.date || '')) ? String(wo.date).slice(0, 10) : todayStr();
    return postEntry({
      docType: 'PKT',
      docNo: `DMS-WO-${String(wo.woNumber).slice(-10)}`,
      date: docDate,
      reasonCode: 'DMS_WO_SETTLED',
      partner,
      memo: `Hạch toán WO DMS ${wo.woNumber}${wo.plate ? ' · ' + wo.plate : ''}${wo.cvdv ? ' · CVDV ' + wo.cvdv : ''}`,
      vatRate: vatAmt > 0 ? vatRate : 0,
      amount: grossAmt,
      lines,
      sourceType: 'dms_wo',
      sourceKey: `dms_wo:${wo.woNumber}`,
    });
  }

  function postAllDmsWosKernel(filterYm) {
    const dms = getDmsAccountingData();
    let created = 0;
    let skipped = 0;
    let blockedLocked = 0;
    dms.settledWos.forEach((wo) => {
      if (filterYm && wo.date && !matchesMonth(wo.date, filterYm)) return;
      const docDate = /^\d{4}-\d{2}-\d{2}$/.test(String(wo.date || '')) ? String(wo.date).slice(0, 10) : todayStr();
      if (isPeriodLocked(docDate)) {
        blockedLocked++;
        return;
      }
      try {
        const res = postDmsWoRecord(wo);
        if (res.skipped) skipped++;
        else created++;
      } catch (_) {
        skipped++;
      }
    });
    return { created, skipped, blockedLocked };
  }

  function postDmsWcsRecord(wcs) {
    if (!wcs || !wcs.wcsNumber) throw new Error('Thiếu mã bảng kê WCS.');
    const grossAmt = Math.round(Number(wcs.approvedAmount || wcs.totalAmount) || 0);
    if (grossAmt <= 0) throw new Error(`Bảng kê ${wcs.wcsNumber} chưa có số tiền hợp lệ.`);
    const netAmt = Math.round(grossAmt / 1.08);
    const vatAmt = grossAmt - netAmt;
    const docDate = /^\d{4}-\d{2}-\d{2}$/.test(String(wcs.date || '')) ? String(wcs.date).slice(0, 10) : todayStr();
    return postEntry({
      docType: 'PKT',
      docNo: `DMS-WCS-${String(wcs.wcsNumber).slice(-9)}`,
      date: docDate,
      reasonCode: 'DMS_WCS_AR',
      partner: 'VinFast Việt Nam (Bảo hành)',
      memo: `Ghi phải thu Bảng kê Bảo hành ${wcs.wcsNumber} (${wcs.claimCount || 0} YC · ${wcs.statusLabel || ''})`,
      vatRate: 8,
      amount: grossAmt,
      lines: [
        { account: '1311', debit: grossAmt, credit: 0 },
        { account: '51131', debit: 0, credit: netAmt },
        { account: '3331', debit: 0, credit: vatAmt },
      ],
      sourceType: 'dms_wcs',
      sourceKey: `dms_wcs:${wcs.wcsNumber}`,
    });
  }

  function postDmsPoRecord(po, overrideAmount) {
    if (!po || !po.poNumber) throw new Error('Thiếu mã đơn PO phụ tùng.');
    const grossAmt = Math.round(Number(overrideAmount ?? po.totalAmount) || 0);
    if (grossAmt <= 0) throw new Error(`Đơn PO ${po.poNumber} chưa có giá trị tiền để hạch toán.`);
    const netAmt = Math.round(grossAmt / 1.08);
    const vatAmt = grossAmt - netAmt;
    const docDate = /^\d{4}-\d{2}-\d{2}$/.test(String(po.date || '')) ? String(po.date).slice(0, 10) : todayStr();
    return postEntry({
      docType: 'PKT',
      docNo: `DMS-PO-${String(po.poNumber).slice(-10)}`,
      date: docDate,
      reasonCode: 'DMS_PO_IN',
      partner: po.supplier || 'VinFast Phụ tùng',
      memo: `Nhập phụ tùng DMS ${po.poNumber} (${po.orderTypeLabel || po.orderType})${po.plate ? ' · ' + po.plate : ''}${po.partSummary ? ' · ' + po.partSummary : ''}`,
      vatRate: 8,
      amount: grossAmt,
      lines: [
        { account: '156', debit: netAmt, credit: 0 },
        { account: '1331', debit: vatAmt, credit: 0 },
        { account: '3311', debit: 0, credit: grossAmt },
      ],
      sourceType: 'dms_po',
      sourceKey: `dms_po:${po.poNumber}`,
    });
  }

  // ============================================================
  // TỔNG HỢP CÔNG NỢ (131 / 331), SỐ DƯ QUỸ, P&L & SELFCHECK
  // ============================================================
  function getTrialBalance(filterYm) {
    const map = {};
    CHART_OF_ACCOUNTS.forEach((a) => {
      map[a.code] = { ...a, openD: 0, openC: 0, periodD: 0, periodC: 0 };
    });
    KT3S.entries.forEach((e) => {
      const ym = String(e.date || '').slice(0, 7);
      const isBefore = filterYm && ym && ym < filterYm;
      const isIn = !filterYm || ym === filterYm;
      if (!isBefore && !isIn) return;
      (e.lines || []).forEach((ln) => {
        if (!map[ln.account]) {
          map[ln.account] = { code: ln.account, name: ln.account, group: 'KH', side: 'N', openD: 0, openC: 0, periodD: 0, periodC: 0 };
        }
        const d = Math.round(Number(ln.debit) || 0);
        const c = Math.round(Number(ln.credit) || 0);
        if (isBefore) {
          map[ln.account].openD += d;
          map[ln.account].openC += c;
        } else {
          map[ln.account].periodD += d;
          map[ln.account].periodC += c;
        }
      });
    });
    return Object.values(map).map((a) => {
      const netEnd = a.openD - a.openC + (a.periodD - a.periodC);
      return {
        ...a,
        endD: netEnd > 0 ? netEnd : 0,
        endC: netEnd < 0 ? -netEnd : 0,
        netPeriod: a.side === 'C' ? a.periodC - a.periodD : a.periodD - a.periodC,
        netEnd: a.side === 'C' ? -netEnd : netEnd,
      };
    });
  }

  function computeLiveArAp() {
    const db = getAppDb();
    const today = todayStr();
    const arMap = new Map();
    const apMap = new Map();

    const addBucket = (map, key, label, category, amount, refDate, docCount = 1) => {
      if (!amount || amount <= 0) return;
      if (!map.has(key)) {
        map.set(key, { key, partner: label, category, total: 0, b0_15: 0, b16_30: 0, bOver30: 0, count: 0 });
      }
      const g = map.get(key);
      g.total += amount;
      g.count += docCount;
      const age = refDate ? diffDays(refDate, today) : 0;
      if (age > 30) g.bOver30 += amount;
      else if (age > 15) g.b16_30 += amount;
      else g.b0_15 += amount;
    };

    // PHẢI THU 131:
    // 1. VinFast Bảo hành (YCBH đã PD nhưng chưa TT)
    (db.ycbh || []).forEach((r) => {
      if (!r || !r.ngayPD) return;
      const k = (db.kt || {})[r.id] || { tt: 'chua-tt' };
      if (k.tt === 'da-tt') return;
      const amt = Math.round(Number(r.gt) || 0);
      addBucket(arMap, 'AR_VF_BH', 'VinFast Việt Nam — Bảo hành (WCS)', '1311 · Bảo hành VF', amt, r.ngayPD);
    });

    // 2. Các Hãng Bảo hiểm Đồng sơn (chưa tiền về)
    (db.bh || []).forEach((r) => {
      if (!r) return;
      const k = (db.ktbh || {})[r.id] || { tt: 'chua-xu-ly' };
      if (k.tt === 'tien-da-ve') return;
      const amt = Math.round(Number(r.gt || r.gtBaoGia || 0));
      const hang = String(r.hangBH || 'Hãng Bảo hiểm khác').trim();
      addBucket(arMap, 'AR_BH_' + hang, hang, '1312 · Bảo hiểm ĐS', amt, k.ngayXuatHD || r.ngayDuyet || r.ngayVao);
    });

    // 3. VinFast Cứu hộ CPCH (chưa TT)
    (db.rsa || []).forEach((r) => {
      if (!r) return;
      const k = (db.ktrsa || {})[r.id] || { tt: 'chua-gui' };
      if (k.tt === 'da-tt') return;
      const c = typeof window.rsaTienObj === 'function' ? window.rsaTienObj(r) : null;
      const amt = Math.round(Number(c?.tongThanhToan || r.soTienDMS || 0));
      addBucket(arMap, 'AR_VF_RSA', 'VinFast Việt Nam — Cứu hộ (CPCH)', '1313 · Cứu hộ RSA', amt, k.ngayGuiKT || r.ngayDeXuatDMS);
    });

    // PHẢI TRẢ 331:
    // 1. NCC Vật tư mua ngoài + Gia công thuê ngoài (trừ số đã thanh toán trong DB.vtCongNo & phiếu chi sổ quỹ)
    const nccTotals = new Map();
    const nccOldest = new Map();
    (db.vtNhap || []).forEach((r) => {
      const ncc = String(r.ncc || '').trim();
      if (!ncc) return;
      const net = Number(r.thanhTien) || 0;
      const gross = Math.round(net * (1 + (Number(r.vat) || 0) / 100));
      nccTotals.set(ncc, (nccTotals.get(ncc) || 0) + gross);
      if (r.ngay && (!nccOldest.has(ncc) || r.ngay < nccOldest.get(ncc))) nccOldest.set(ncc, r.ngay);
    });
    const tnTotals = new Map();
    const tnOldest = new Map();
    (db.vtThueNgoai || []).forEach((r) => {
      const dv = String(r.donVi || '').trim();
      const amt = Math.round(Number(r.giaChot) || 0);
      if (!dv || amt <= 0) return;
      tnTotals.set(dv, (tnTotals.get(dv) || 0) + amt);
      if (r.ngayGui && (!tnOldest.has(dv) || r.ngayGui < tnOldest.get(dv))) tnOldest.set(dv, r.ngayGui);
    });
    const paidByPartner = new Map();
    (db.vtCongNo || []).forEach((c) => {
      const ncc = String(c.ncc || '').trim();
      if (ncc) paidByPartner.set(ncc, (paidByPartner.get(ncc) || 0) + (Number(c.daTT) || 0));
    });
    // Cộng thêm các phiếu chi trả 331 đã ghi trong sổ quỹ mới
    KT3S.entries.forEach((e) => {
      if (!e.partner) return;
      (e.lines || []).forEach((ln) => {
        if ((ln.account === '3311' || ln.account === '3312' || ln.account === '3313') && ln.debit) {
          paidByPartner.set(e.partner, (paidByPartner.get(e.partner) || 0) + Math.round(Number(ln.debit) || 0));
        }
      });
    });

    nccTotals.forEach((gross, ncc) => {
      const paid = paidByPartner.get(ncc) || 0;
      const rem = Math.max(0, gross - paid);
      if (rem > 0) addBucket(apMap, 'AP_VT_' + ncc, ncc, '3311 · NCC Vật tư', rem, nccOldest.get(ncc));
    });
    tnTotals.forEach((gross, dv) => {
      const paid = nccTotals.has(dv) ? 0 : paidByPartner.get(dv) || 0;
      const rem = Math.max(0, gross - paid);
      if (rem > 0) addBucket(apMap, 'AP_TN_' + dv, dv, '3312 · Gia công thuê ngoài', rem, tnOldest.get(dv));
    });

    const arRows = [...arMap.values()].sort((a, b) => b.total - a.total);
    const apRows = [...apMap.values()].sort((a, b) => b.total - a.total);
    return {
      arRows,
      apRows,
      totalAR: arRows.reduce((s, r) => s + r.total, 0),
      totalAP: apRows.reduce((s, r) => s + r.total, 0),
      overdueAR: arRows.reduce((s, r) => s + r.bOver30, 0),
      overdueAP: apRows.reduce((s, r) => s + r.bOver30, 0),
    };
  }

  function computeSelfChecks(filterYm) {
    const db = getAppDb();
    const today = todayStr();
    const checks = [];

    // Check 1: Cân đối cứng Nợ = Có trên toàn sổ cái (Invariant #2)
    let sumD = 0;
    let sumC = 0;
    let unbalancedCount = 0;
    KT3S.entries.forEach((e) => {
      let ed = 0;
      let ec = 0;
      (e.lines || []).forEach((ln) => {
        ed += Math.round(Number(ln.debit) || 0);
        ec += Math.round(Number(ln.credit) || 0);
      });
      sumD += ed;
      sumC += ec;
      if (ed !== ec) unbalancedCount++;
    });
    checks.push({
      code: 'OKT-BAL-01',
      status: unbalancedCount === 0 && sumD === sumC ? 'ok' : 'err',
      title: 'Cân đối Sổ cái (Σ Nợ === Σ Có)',
      detail:
        unbalancedCount === 0
          ? `Toàn bộ ${KT3S.entries.length} chứng từ cân đối tuyệt đối (${vnd(sumD)}).`
          : `Phát hiện ${unbalancedCount} chứng từ lệch Nợ/Có!`,
    });

    // Check 2: YCBH đã phê duyệt > 30 ngày chưa về tiền VF
    const slowYcbh = (db.ycbh || []).filter((r) => {
      if (!r || !r.ngayPD) return false;
      const k = (db.kt || {})[r.id] || { tt: 'chua-tt' };
      return k.tt !== 'da-tt' && diffDays(r.ngayPD, today) > 30;
    });
    checks.push({
      code: 'XDV-AR-01',
      status: slowYcbh.length === 0 ? 'ok' : 'warn',
      title: 'Công nợ Bảo hành VF quá 30 ngày',
      detail:
        slowYcbh.length === 0
          ? 'Không có YCBH đã phê duyệt quá 30 ngày chưa thanh toán.'
          : `${slowYcbh.length} YCBH (${vnd(slowYcbh.reduce((s, r) => s + (+r.gt || 0), 0))}) đã duyệt >30 ngày chưa về tiền VF.`,
      action: slowYcbh.length ? `switchKtTab('ycbh')` : '',
      actionLabel: 'Xem YCBH →',
    });

    // Check 3: Hồ sơ Bảo hiểm đã duyệt nhưng chưa xuất hóa đơn
    const bhNoInv = (db.bh || []).filter((r) => {
      if (!r || !r.ngayDuyet) return false;
      const k = (db.ktbh || {})[r.id] || { tt: 'chua-xu-ly' };
      return k.tt === 'chua-xu-ly' || k.tt === 'can-bo-sung';
    });
    checks.push({
      code: 'XDV-INV-02',
      status: bhNoInv.length === 0 ? 'ok' : 'warn',
      title: 'Hồ sơ Bảo hiểm đã duyệt chờ xuất HĐ',
      detail:
        bhNoInv.length === 0
          ? 'Tất cả hồ sơ BH đã duyệt đều đã xuất hóa đơn / tiền về.'
          : `${bhNoInv.length} hồ sơ BH (${vnd(bhNoInv.reduce((s, r) => s + (+r.gt || 0), 0))}) đã duyệt nhưng chưa xuất hóa đơn.`,
      action: bhNoInv.length ? `switchKtTab('bh')` : '',
      actionLabel: 'Xem Bảo hiểm →',
    });

    // Check 4: CPCH Cứu hộ chưa gửi KT / hồ sơ lỗi
    const rsaErr = (db.rsa || []).filter((r) => {
      const k = (db.ktrsa || {})[r.id] || { tt: 'chua-gui' };
      return k.tt === 'loi' || k.tt === 'dat-chua-gui-kt';
    });
    checks.push({
      code: 'XDV-RSA-03',
      status: rsaErr.length === 0 ? 'ok' : 'warn',
      title: 'Hồ sơ CPCH Cứu hộ lỗi hoặc chưa gửi KT',
      detail:
        rsaErr.length === 0
          ? 'Không có hồ sơ CPCH bị lỗi / kẹt chưa gửi kế toán.'
          : `${rsaErr.length} hồ sơ cứu hộ đang lỗi hoặc đạt nhưng chưa gửi KT thanh toán.`,
      action: rsaErr.length ? `switchKtTab('rsa')` : '',
      actionLabel: 'Xem CPCH →',
    });

    // Check 5: Thuê ngoài trong kỳ chưa có hóa đơn đầu vào
    const tnNoHd = (db.vtThueNgoai || []).filter(
      (r) => matchesMonth(r.ngayGui, filterYm) && r.coHD !== 'Có' && (Number(r.giaChot) || 0) > 0
    );
    checks.push({
      code: 'XDV-VAT-04',
      status: tnNoHd.length === 0 ? 'ok' : 'warn',
      title: 'Chứng từ thuê ngoài thiếu hóa đơn GTGT đầu vào',
      detail:
        tnNoHd.length === 0
          ? 'Các khoản gia công thuê ngoài trong kỳ đều đã đủ hóa đơn.'
          : `${tnNoHd.length} việc thuê ngoài (${vnd(tnNoHd.reduce((s, r) => s + (+r.giaChot || 0), 0))}) chưa có hóa đơn đầu vào (không được khấu trừ VAT).`,
      action: tnNoHd.length ? `goPane('pane-vattu')` : '',
      actionLabel: 'Mở Vật tư →',
    });

    // Check 6: Trạng thái khóa kỳ kế toán tháng trước
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    const prevYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const prevLocked = isPeriodLocked(prevYm);
    checks.push({
      code: 'OKT-PER-05',
      status: prevLocked ? 'ok' : 'warn',
      title: `Khóa sổ kỳ trước (${prevYm})`,
      detail: prevLocked
        ? `Kỳ ${prevYm} đã được khóa sổ an toàn (chặn sửa xóa lịch sử).`
        : `Kỳ ${prevYm} chưa khóa sổ — sau khi chốt báo cáo tháng nên khóa để tránh sửa nhầm số cũ.`,
      action: !prevLocked && canWriteKt() ? `window.KT3SApp.toggleLockPeriod('${prevYm}')` : '',
      actionLabel: `🔒 Khóa kỳ ${prevYm}`,
    });

    // Check 7: Đối soát Doanh thu & WO đã quyết toán từ VinFast DMS với Sổ Cái 511
    const dmsData = getDmsAccountingData();
    const activeKeys = getActiveSourceKeySet();
    const wosInPeriod = dmsData.settledWos.filter((w) => !filterYm || !w.date || matchesMonth(w.date, filterYm));
    const unpostedWos = wosInPeriod.filter((w) => !activeKeys.has(`dms_wo:${w.woNumber}`));
    const dmsRevTarget = Number(dmsData.revenueSummary?.mtd?.revTotal || 0);
    const tbNow = getTrialBalance(filterYm);
    const ledgerRev511 = ['5111', '51131', '51132', '51133', '51134'].reduce((s, c) => {
      const a = tbNow.find((x) => x.code === c);
      return s + (a?.netPeriod || 0);
    }, 0);
    if (!dmsData.hasData) {
      checks.push({
        code: 'XDV-DMS-06',
        status: 'warn',
        title: 'Đối soát Doanh thu & WO quyết toán từ VinFast DMS',
        detail: 'Chưa có dữ liệu đồng bộ từ DMS — bấm "Đối soát DMS" để kéo WO quyết toán, Bảng kê WCS & Đơn PT.',
        action: `switchKtTab('dms')`,
        actionLabel: '🔄 Mở Đối soát DMS',
      });
    } else if (unpostedWos.length > 0) {
      const unpostedSum = unpostedWos.reduce((s, w) => s + (Number(w.netAmount) || 0), 0);
      checks.push({
        code: 'XDV-DMS-06',
        status: 'warn',
        title: 'WO DMS đã quyết toán chưa hạch toán vào Sổ Cái',
        detail: `Còn ${unpostedWos.length}/${wosInPeriod.length} WO DMS (${vnd(unpostedSum)} chưa VAT) chưa ghi sổ.${dmsRevTarget ? ` DT DMS lũy kế: ${vnd(dmsRevTarget)} vs Sổ cái 511: ${vnd(ledgerRev511)}.` : ''}`,
        action: `switchKtTab('dms')`,
        actionLabel: '🔄 Đối soát & Ghi sổ →',
      });
    } else {
      const diff = dmsRevTarget > 0 ? dmsRevTarget - ledgerRev511 : 0;
      checks.push({
        code: 'XDV-DMS-06',
        status: Math.abs(diff) > 1000000 ? 'warn' : 'ok',
        title: 'Đối soát Doanh thu DMS ↔ Sổ Cái 511',
        detail:
          wosInPeriod.length > 0
            ? `Đã ghi sổ đủ ${wosInPeriod.length}/${wosInPeriod.length} WO DMS${dmsRevTarget ? ` (Chênh lệch DT lũy kế: ${vnd(diff)})` : ''}.`
            : dmsRevTarget > 0
              ? `DT DMS lũy kế ${vnd(dmsRevTarget)} · Sổ cái 511: ${vnd(ledgerRev511)} (chênh ${vnd(diff)}).`
              : 'Đã kết nối dữ liệu DMS.',
        action: `switchKtTab('dms')`,
        actionLabel: 'Xem DMS →',
      });
    }

    return checks;
  }

  function computePnL(filterYm) {
    const tb = getTrialBalance(filterYm);
    const byAcc = Object.fromEntries(tb.map((a) => [a.code, a]));
    const db = getAppDb();

    // Doanh thu ghi sổ 511x
    const dtBH = byAcc['51131']?.netPeriod || 0;
    const dtSC = byAcc['51132']?.netPeriod || 0;
    const dtDS = byAcc['51133']?.netPeriod || 0;
    const dtRSA = byAcc['51134']?.netPeriod || 0;
    const dtKhac = byAcc['5111']?.netPeriod || 0;
    const totalRevLedger = dtBH + dtSC + dtDS + dtRSA + dtKhac;

    // Tham chiếu doanh thu DMS live (nếu đã đồng bộ từ Trợ lý DMS)
    let dmsRevMtd = 0;
    try {
      const rawTl = localStorage.getItem('s42001_xdv3s_troly_v1');
      const parsedTl = rawTl ? JSON.parse(rawTl) : null;
      dmsRevMtd = Number(parsedTl?.syncPayload?.dailyRevenue?.mtd?.revTotal || 0);
    } catch (_) {}

    // Giá vốn 632x
    const gvPT = byAcc['6321']?.netPeriod || 0;
    const gvTN = byAcc['6322']?.netPeriod || 0;
    const gvRSA = byAcc['6323']?.netPeriod || 0;
    // Bổ sung tham chiếu vật tư nhập chưa hạch toán nếu sổ cái trống
    const vtNhapKy = (db.vtNhap || [])
      .filter((r) => matchesMonth(r.ngay, filterYm))
      .reduce((s, r) => s + (Number(r.thanhTien) || 0), 0);
    const totalCogs = gvPT + gvTN + gvRSA;

    // Chi phí hoạt động 641 + 642 + 334 (nếu chi lương trực tiếp vào 334 chưa qua 642)
    const cpBH = byAcc['641']?.netPeriod || 0;
    const cpQL = byAcc['642']?.netPeriod || 0;
    const totalOpex = cpBH + cpQL;

    const grossProfit = totalRevLedger - totalCogs;
    const netProfit = grossProfit - totalOpex;
    const grossMargin = totalRevLedger > 0 ? Math.round((grossProfit / totalRevLedger) * 1000) / 10 : 0;

    return {
      dtBH,
      dtSC,
      dtDS,
      dtRSA,
      dtKhac,
      totalRevLedger,
      dmsRevMtd,
      gvPT,
      gvTN,
      gvRSA,
      vtNhapKy,
      totalCogs,
      cpBH,
      cpQL,
      totalOpex,
      grossProfit,
      netProfit,
      grossMargin,
    };
  }

  // ============================================================
  // RENDER TAB 1: TỔNG HỢP & P&L + SELFCHECK + KHÓA KỲ
  // ============================================================
  function renderTongHop() {
    const root = document.getElementById('kt-view-tonghop');
    if (!root) return;
    const ym = activeFilterMonth();
    const curYm = currentPeriod();
    const locked = isPeriodLocked(curYm);
    const tb = getTrialBalance(ym);
    const byAcc = Object.fromEntries(tb.map((a) => [a.code, a]));
    const arAp = computeLiveArAp();
    const pnl = computePnL(ym);
    const checks = computeSelfChecks(ym);

    const cash111 = (byAcc['111']?.endD || 0) - (byAcc['111']?.endC || 0);
    const bank112 = (byAcc['112']?.endD || 0) - (byAcc['112']?.endC || 0);
    const vatIn = byAcc['1331']?.netPeriod || 0;
    const vatOut = byAcc['3331']?.netPeriod || 0;
    const vatNet = vatOut - vatIn;
    const passCnt = checks.filter((c) => c.status === 'ok').length;

    root.innerHTML = `
      <div class="kt3s-wrap">
        <div class="kt3s-banner">
          <div>
            <div class="kt3s-banner-title">
              <span>📊 Kế Toán Xưởng Dịch Vụ VinFast 3S (TT 99/2025)</span>
              <span class="kt3s-pill-badge">Kỳ: ${ym || 'Tất cả'}</span>
              <span class="kt3s-pill-badge ${locked ? 'locked' : ''}">${locked ? `🔒 Đã khóa sổ ${curYm}` : `🔓 Đang mở kỳ ${curYm}`}</span>
            </div>
            <div class="kt3s-banner-sub">
              4 bất biến chuẩn open-ketoan: Truy vết chứng từ nguồn · Cân đối cứng Nợ = Có · Sổ chỉ thêm (hủy bằng Storno ghi âm) · Khóa kỳ kế toán
            </div>
          </div>
          <div class="kt3s-banner-actions">
            ${canWriteKt() ? `<button class="kt3s-btn-white solid" onclick="window.KT3SApp.openVoucherModal()">＋ Lập Phiếu Thu / Chi</button>` : ''}
            <button class="kt3s-btn-white" onclick="switchKtTab('dms')">🔄 Đối soát DMS</button>
            ${canWriteKt() ? `<button class="kt3s-btn-white" onclick="window.KT3SApp.runAutoPost()">⚡ Tự hạch toán App 3S</button>` : ''}
            ${canWriteKt() ? `<button class="kt3s-btn-white" onclick="window.KT3SApp.toggleLockPeriod('${curYm}')">${locked ? `🔓 Mở khóa ${curYm}` : `🔒 Khóa sổ ${curYm}`}</button>` : ''}
            <button class="kt3s-btn-white" onclick="window.KT3SApp.exportFullExcel()">📥 Xuất Excel Kế toán</button>
          </div>
        </div>

        <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0">
          <div class="kpi blue" style="cursor:pointer" onclick="switchKtTab('congno')">
            <div class="kpi-label">📥 Phải thu 131 (VF + BH + RSA)</div>
            <div class="kpi-val" style="font-size:17px">${vnd(arAp.totalAR)}</div>
            <div class="kpi-sub">${arAp.overdueAR > 0 ? `🔴 Quá 30 ngày: ${vnd(arAp.overdueAR)}` : `${arAp.arRows.length} đối tượng phải thu`}</div>
          </div>
          <div class="kpi red" style="cursor:pointer" onclick="switchKtTab('congno')">
            <div class="kpi-label">📤 Phải trả 331 (NCC + Thuê ngoài)</div>
            <div class="kpi-val" style="font-size:17px">${vnd(arAp.totalAP)}</div>
            <div class="kpi-sub">${arAp.apRows.length} NCC đang còn công nợ</div>
          </div>
          <div class="kpi green" style="cursor:pointer" onclick="switchKtTab('quychi')">
            <div class="kpi-label">💵 Tồn Quỹ 111 + Ngân hàng 112</div>
            <div class="kpi-val" style="font-size:17px">${vnd(cash111 + bank112)}</div>
            <div class="kpi-sub">TM ${vnd(cash111)} · NH ${vnd(bank112)}</div>
          </div>
          <div class="kpi purple" style="cursor:pointer" onclick="switchKtTab('socai');window.KT3SApp.setSoCaiTab('vat')">
            <div class="kpi-label">🧾 VAT ${vatNet >= 0 ? 'dự nộp' : 'còn khấu trừ'}</div>
            <div class="kpi-val" style="font-size:17px">${vnd(Math.abs(vatNet))}</div>
            <div class="kpi-sub">Ra ${vnd(vatOut)} · Vào ${vnd(vatIn)}</div>
          </div>
        </div>

        <div class="kt3s-grid-2">
          <div class="card">
            <div class="card-hdr">
              <span class="card-title">📈 Báo cáo Kết quả Kinh doanh XDV (P&amp;L ${ym || 'Tổng'})</span>
              <span class="fs11 fc-muted">${KT3S.entries.length} chứng từ đã ghi sổ</span>
            </div>
            <div class="tbl-wrap">
              <table>
                <thead>
                  <tr><th>Khoản mục (Chuẩn TT 99/2025)</th><th style="width:72px">TK</th><th class="kt3s-num">Số tiền</th></tr>
                </thead>
                <tbody>
                  <tr class="kt3s-pnl-sec"><td colspan="2">I. DOANH THU THUẦN DỊCH VỤ (511)</td><td class="kt3s-num">${vnd(pnl.totalRevLedger)}</td></tr>
                  <tr><td>• Doanh thu Bảo hành VinFast (WC)</td><td class="mono fs11">51131</td><td class="kt3s-num">${vnd(pnl.dtBH)}</td></tr>
                  <tr><td>• Doanh thu Sửa chữa &amp; Bảo dưỡng</td><td class="mono fs11">51132</td><td class="kt3s-num">${vnd(pnl.dtSC)}</td></tr>
                  <tr><td>• Doanh thu Đồng sơn &amp; Bảo hiểm</td><td class="mono fs11">51133</td><td class="kt3s-num">${vnd(pnl.dtDS)}</td></tr>
                  <tr><td>• Doanh thu Cứu hộ RSA (WT)</td><td class="mono fs11">51134</td><td class="kt3s-num">${vnd(pnl.dtRSA)}</td></tr>
                  <tr><td>• Doanh thu Phụ kiện &amp; Khác</td><td class="mono fs11">5111</td><td class="kt3s-num">${vnd(pnl.dtKhac)}</td></tr>
                  ${pnl.dmsRevMtd > 0 ? `<tr><td colspan="2" class="fs11 fc-muted">↳ Tham chiếu Doanh thu lũy kế DMS đồng bộ</td><td class="kt3s-num fs11 fc-muted">${vnd(pnl.dmsRevMtd)}</td></tr>` : ''}
                  <tr class="kt3s-pnl-sec"><td colspan="2">II. GIÁ VỐN &amp; CHI PHÍ TRỰC TIẾP (632)</td><td class="kt3s-num">${vnd(pnl.totalCogs)}</td></tr>
                  <tr><td>• Giá vốn Phụ tùng &amp; Vật tư XDV</td><td class="mono fs11">6321</td><td class="kt3s-num">${vnd(pnl.gvPT)}</td></tr>
                  <tr><td>• Giá vốn Gia công thuê ngoài</td><td class="mono fs11">6322</td><td class="kt3s-num">${vnd(pnl.gvTN)}</td></tr>
                  <tr><td>• Chi phí ĐVCH cứu hộ</td><td class="mono fs11">6323</td><td class="kt3s-num">${vnd(pnl.gvRSA)}</td></tr>
                  <tr class="kt3s-pnl-total"><td colspan="2">III. LỢI NHUẬN GỘP XDV (Biên ${pnl.grossMargin}%)</td><td class="kt3s-num">${vnd(pnl.grossProfit)}</td></tr>
                  <tr class="kt3s-pnl-sec"><td colspan="2">IV. CHI PHÍ VẬN HÀNH &amp; QUẢN LÝ (641 / 642)</td><td class="kt3s-num">${vnd(pnl.totalOpex)}</td></tr>
                  <tr><td>• Chi phí bán hàng &amp; Hỗ trợ CKTGSC</td><td class="mono fs11">641</td><td class="kt3s-num">${vnd(pnl.cpBH)}</td></tr>
                  <tr><td>• Chi phí quản lý &amp; Vận hành xưởng</td><td class="mono fs11">642</td><td class="kt3s-num">${vnd(pnl.cpQL)}</td></tr>
                  <tr class="${pnl.netProfit >= 0 ? 'kt3s-pnl-profit' : 'kt3s-pnl-loss'}">
                    <td colspan="2">V. LỢI NHUẬN RÒNG TRƯỚC THUẾ XDV</td>
                    <td class="kt3s-num">${vnd(pnl.netProfit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-hdr">
              <span class="card-title">🛡️ Tự Kiểm Toán &amp; Đối Soát (SelfCheck)</span>
              <span class="badge ${passCnt === checks.length ? 'badge-green' : 'badge-yellow'}">${passCnt}/${checks.length} đạt</span>
            </div>
            <div style="padding:12px 14px">
              <div class="kt3s-check-list">
                ${checks
                  .map(
                    (c) => `
                  <div class="kt3s-check-item ${c.status}">
                    <div>
                      <div style="font-weight:700">${c.status === 'ok' ? '✅' : c.status === 'err' ? '🔴' : '⚠️'} <span class="mono fs10 fc-muted">${c.code}</span> ${esc(c.title)}</div>
                      <div class="fs11 fc-muted" style="margin-top:2px">${esc(c.detail)}</div>
                    </div>
                    ${c.action ? `<button class="btn btn-ghost btn-xs" style="flex-shrink:0" onclick="${c.action}">${c.actionLabel}</button>` : ''}
                  </div>`
                  )
                  .join('')}
              </div>
              <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between">
                <span class="fs11 fc-muted">Sao lưu sổ sách giữa máy Kế toán &amp; GĐX:</span>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.exportBackupJson()">💾 Tải file JSON</button>
                  ${canWriteKt() ? `<button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.importBackupJson()">📂 Nạp file JSON</button>` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // RENDER TAB DMS: ĐỐI SOÁT & HẠCH TOÁN TRỰC TIẾP TỪ VINFAST DMS
  // ============================================================
  function jsStr(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;')
      .replace(/\r?\n/g, ' ');
  }

  function fmtDateTime(iso) {
    if (!iso) return 'Chưa đồng bộ';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function renderDmsKeToan() {
    const root = document.getElementById('kt-view-dms');
    const ym = activeFilterMonth();
    const dms = getDmsAccountingData();
    const activeKeys = getActiveSourceKeySet();

    // Cập nhật badge đếm số WO DMS chưa ghi sổ trên nút tab
    const wosPeriod = dms.settledWos.filter((w) => !ym || !w.date || matchesMonth(w.date, ym));
    const unpostedWoList = wosPeriod.filter((w) => !activeKeys.has(`dms_wo:${w.woNumber}`));
    const tabBadge = document.getElementById('tab-cnt-kt-dms');
    if (tabBadge) {
      tabBadge.textContent = unpostedWoList.length > 0 ? ` (${unpostedWoList.length})` : '';
    }
    if (!root) return;

    const pnl = computePnL(ym);
    const dmsRevMtd = Number(dms.revenueSummary?.mtd?.revTotal || 0);
    const sumWoNet = wosPeriod.reduce((s, w) => s + (Number(w.netAmount) || 0), 0);
    const effectiveDmsRev = dmsRevMtd > 0 ? dmsRevMtd : sumWoNet;
    const revGap = effectiveDmsRev - pnl.totalRevLedger;

    const wcsTotal = dms.wcsSubmissions.reduce((s, x) => s + (Number(x.approvedAmount || x.totalAmount) || 0), 0);
    const poTotal = dms.purchaseOrders.reduce((s, x) => s + (Number(x.totalAmount) || 0), 0);

    const sub = KT3S.dmsSubTab || 'wo';
    const q = String(KT3S.dmsSearch || '').toLowerCase().trim();

    const catBadge = (cat) => {
      if (cat === 'WARRANTY') return '<span class="badge badge-blue">🛡️ Bảo hành</span>';
      if (cat === 'BODY_PAINT') return '<span class="badge badge-purple">🎨 Đồng sơn</span>';
      if (cat === 'INTERNAL') return '<span class="badge badge-gray">🏭 Nội bộ</span>';
      return '<span class="badge badge-green">🔧 Sửa chữa</span>';
    };

    let bodyHtml = '';
    if (sub === 'wo') {
      const list = wosPeriod.filter((w) => {
        const posted = activeKeys.has(`dms_wo:${w.woNumber}`);
        if (KT3S.dmsWoCat !== 'ALL' && w.category !== KT3S.dmsWoCat) return false;
        if (KT3S.dmsWoStatus === 'UNPOSTED' && posted) return false;
        if (KT3S.dmsWoStatus === 'POSTED' && !posted) return false;
        if (q) {
          const hay = `${w.woNumber} ${w.plate} ${w.vin} ${w.cvdv}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      bodyHtml = `
        <div class="card">
          <div class="card-hdr" style="flex-wrap:wrap;gap:8px">
            <span class="card-title">🔧 Lệnh Sửa Chữa (WO) Đã Quyết Toán Từ DMS (${list.length}/${wosPeriod.length})</span>
            <select class="fi btn-sm" style="width:auto" onchange="window.KT3SApp.setDmsWoCat(this.value)">
              <option value="ALL" ${KT3S.dmsWoCat === 'ALL' ? 'selected' : ''}>Tất cả loại WO</option>
              <option value="WARRANTY" ${KT3S.dmsWoCat === 'WARRANTY' ? 'selected' : ''}>🛡️ Bảo hành</option>
              <option value="REPAIR" ${KT3S.dmsWoCat === 'REPAIR' ? 'selected' : ''}>🔧 Sửa chữa / BD</option>
              <option value="BODY_PAINT" ${KT3S.dmsWoCat === 'BODY_PAINT' ? 'selected' : ''}>🎨 Đồng sơn / BH</option>
              <option value="INTERNAL" ${KT3S.dmsWoCat === 'INTERNAL' ? 'selected' : ''}>🏭 Nội bộ</option>
            </select>
            <select class="fi btn-sm" style="width:auto" onchange="window.KT3SApp.setDmsWoStatus(this.value)">
              <option value="ALL" ${KT3S.dmsWoStatus === 'ALL' ? 'selected' : ''}>Tất cả trạng thái ghi sổ</option>
              <option value="UNPOSTED" ${KT3S.dmsWoStatus === 'UNPOSTED' ? 'selected' : ''}>⏳ Chưa ghi sổ (${unpostedWoList.length})</option>
              <option value="POSTED" ${KT3S.dmsWoStatus === 'POSTED' ? 'selected' : ''}>✅ Đã ghi sổ (${wosPeriod.length - unpostedWoList.length})</option>
            </select>
            <input class="fi btn-sm" style="width:190px" placeholder="🔍 Tìm WO, biển số, VIN, CVDV..." value="${esc(KT3S.dmsSearch)}" oninput="window.KT3SApp.setDmsSearch(this.value)">
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ngày QT</th><th>Số WO DMS</th><th>Biển số / VIN</th><th>CVDV</th><th>Phân loại</th>
                  <th class="kt3s-num">PT / Công (chưa VAT)</th><th class="kt3s-num">Tổng TT (gồm VAT)</th>
                  <th>Sổ Cái</th><th>Thao tác 1 chạm</th>
                </tr>
              </thead>
              <tbody>
                ${
                  list.length
                    ? list
                        .map((w) => {
                          const posted = activeKeys.has(`dms_wo:${w.woNumber}`);
                          const payReason =
                            w.category === 'WARRANTY'
                              ? 'THU_VF_BH'
                              : w.category === 'BODY_PAINT'
                                ? 'THU_DS_KH'
                                : 'THU_DV_KH';
                          const payPartner =
                            w.category === 'WARRANTY'
                              ? 'VinFast Việt Nam (Bảo hành)'
                              : `KH ${w.plate || w.woNumber}`;
                          const vnptInv =
                            window.VNPTInvApp && typeof window.VNPTInvApp.findInvoiceBySource === 'function'
                              ? window.VNPTInvApp.findInvoiceBySource(`dms_wo:${w.woNumber}`)
                              : null;
                          const vnptBadge =
                            vnptInv && window.VNPTInvApp && typeof window.VNPTInvApp.getStatusBadge === 'function'
                              ? `<div style="margin-top:3px">${window.VNPTInvApp.getStatusBadge(vnptInv)}</div>`
                              : '';
                          return `
                            <tr>
                              <td class="mono fs11">${fmtDate(w.date)}</td>
                              <td class="mono fw7">${esc(w.woNumber)}</td>
                              <td><div class="mono fw7">${esc(w.plate || '—')}</div>${w.vin ? `<div class="mono fs10 fc-muted">${esc(w.vin)}</div>` : ''}</td>
                              <td class="fs11">${esc(w.cvdv || '—')}</td>
                              <td>${catBadge(w.category)}</td>
                              <td class="kt3s-num">
                                <div class="fw7">${vnd(w.netAmount)}</div>
                                <div class="fs10 fc-muted">PT ${vnd(w.partsAmount)} · Công ${vnd(w.laborAmount)}</div>
                              </td>
                              <td class="kt3s-num fw7" style="color:var(--vf)">${vnd(w.grossAmount)}</td>
                              <td>${posted ? '<span class="badge badge-green">✅ Đã ghi sổ</span>' : '<span class="badge badge-yellow">⏳ Chưa ghi sổ</span>'}${vnptBadge}</td>
                              <td>
                                <div style="display:flex;gap:4px;flex-wrap:wrap">
                                  ${
                                    canWriteKt() && !posted
                                      ? `<button class="btn btn-primary btn-xs" onclick="window.KT3SApp.postDmsWo('${jsStr(w.woNumber)}')" title="Tự định khoản Nợ 131x / Có 511x + 3331 (không trùng)">📥 Ghi sổ DT</button>`
                                      : ''
                                  }
                                  ${
                                    canWriteKt()
                                      ? `<button class="btn btn-ok btn-xs" onclick="window.VNPTInvApp && window.VNPTInvApp.openFromDmsWo('${jsStr(w.woNumber)}')" title="Lập hóa đơn VNPT-Invoice (tự tra MST + xuất Excel/API ký USB Token)">🧾 ${vnptInv ? 'Xem HĐ' : 'Xuất HĐ'}</button>`
                                      : ''
                                  }
                                  ${
                                    canWriteKt()
                                      ? `<button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.openDmsCollectModal('${jsStr(payPartner)}',${Math.round(w.grossAmount || w.netAmount)},'${payReason}','Thu tiền WO ${jsStr(w.woNumber)} (${jsStr(w.plate)})')" title="Lập nhanh Phiếu Thu / Báo Có ngân hàng">💵 Thu tiền</button>`
                                      : '<span class="fs10 fc-muted">—</span>'
                                  }
                                </div>
                              </td>
                            </tr>`;
                        })
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--muted)">
                        ${dms.hasData ? 'Không có WO quyết toán nào khớp bộ lọc. Nếu bản đồng bộ trước là bản cũ, hãy bấm <b>⚡ Đồng bộ DMS Kế toán</b> để kéo chi tiết từng WO.' : 'Chưa có dữ liệu DMS. Bấm <b>⚡ Đồng bộ DMS Kế toán</b> ở trên (hoặc kéo từ Secret Gist) để đổ WO quyết toán từ VinFast DMS về đây.'}
                      </td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (sub === 'wcs') {
      const list = dms.wcsSubmissions.filter((x) => {
        if (!q) return true;
        return `${x.wcsNumber} ${x.period} ${x.statusLabel}`.toLowerCase().includes(q);
      });
      bodyHtml = `
        <div class="card">
          <div class="card-hdr" style="flex-wrap:wrap;gap:8px">
            <span class="card-title">📑 Bảng Kê Bảo Hành VinFast (WCS — ${list.length} bảng kê)</span>
            <input class="fi btn-sm" style="width:190px" placeholder="🔍 Tìm mã WCS, kỳ, trạng thái..." value="${esc(KT3S.dmsSearch)}" oninput="window.KT3SApp.setDmsSearch(this.value)">
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ngày lập</th><th>Mã Bảng kê WCS</th><th>Kỳ</th><th class="kt3s-num">Số YC</th>
                  <th class="kt3s-num">Tổng đề xuất</th><th class="kt3s-num">Tiền duyệt / TT</th>
                  <th>Trạng thái DMS</th><th>Sổ Cái</th><th>Thao tác 1 chạm</th>
                </tr>
              </thead>
              <tbody>
                ${
                  list.length
                    ? list
                        .map((x) => {
                          const posted = activeKeys.has(`dms_wcs:${x.wcsNumber}`);
                          const amt = Math.round(Number(x.approvedAmount || x.totalAmount) || 0);
                          const vnptInv =
                            window.VNPTInvApp && typeof window.VNPTInvApp.findInvoiceBySource === 'function'
                              ? window.VNPTInvApp.findInvoiceBySource(`dms_wcs:${x.wcsNumber}`)
                              : null;
                          const vnptBadge =
                            vnptInv && window.VNPTInvApp && typeof window.VNPTInvApp.getStatusBadge === 'function'
                              ? `<div style="margin-top:3px">${window.VNPTInvApp.getStatusBadge(vnptInv)}</div>`
                              : '';
                          return `
                            <tr>
                              <td class="mono fs11">${fmtDate(x.date)}</td>
                              <td class="mono fw7">${esc(x.wcsNumber)}</td>
                              <td class="mono fs11">${esc(x.period || '—')}</td>
                              <td class="kt3s-num fw7">${x.claimCount || '—'}</td>
                              <td class="kt3s-num">${x.totalAmount ? vnd(x.totalAmount) : '—'}</td>
                              <td class="kt3s-num fw7" style="color:var(--ok)">${x.approvedAmount ? vnd(x.approvedAmount) : '—'}</td>
                              <td><span class="badge ${/thanh toán|phê duyệt/i.test(x.statusLabel) ? 'badge-green' : /trả về|từ chối/i.test(x.statusLabel) ? 'badge-red' : 'badge-blue'}">${esc(x.statusLabel)}</span></td>
                              <td>${posted ? '<span class="badge badge-green">✅ Đã ghi 1311</span>' : '<span class="badge badge-yellow">⏳ Chưa ghi</span>'}${vnptBadge}</td>
                              <td>
                                <div style="display:flex;gap:4px;flex-wrap:wrap">
                                  ${
                                    canWriteKt() && !posted && amt > 0
                                      ? `<button class="btn btn-primary btn-xs" onclick="window.KT3SApp.postDmsWcs('${jsStr(x.wcsNumber)}')">📥 Ghi 1311</button>`
                                      : ''
                                  }
                                  ${
                                    canWriteKt() && amt > 0
                                      ? `<button class="btn btn-ok btn-xs" onclick="window.VNPTInvApp && window.VNPTInvApp.openFromDmsWcs('${jsStr(x.wcsNumber)}')">🧾 ${vnptInv ? 'Xem HĐ' : 'Xuất HĐ'}</button>`
                                      : ''
                                  }
                                  ${
                                    canWriteKt()
                                      ? `<button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.openDmsCollectModal('VinFast Việt Nam (Bảo hành)',${amt},'THU_VF_BH','VinFast thanh toán Bảng kê ${jsStr(x.wcsNumber)}')">💵 Tiền VF về</button>`
                                      : '<span class="fs10 fc-muted">—</span>'
                                  }
                                </div>
                              </td>
                            </tr>`;
                        })
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--muted)">📑 Chưa có danh sách bảng kê WCS từ DMS. Bấm <b>⚡ Đồng bộ DMS Kế toán</b> để kéo dữ liệu.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (sub === 'po') {
      const list = dms.purchaseOrders.filter((x) => {
        if (!q) return true;
        return `${x.poNumber} ${x.plate} ${x.workOrderNumber} ${x.partSummary} ${x.orderTypeLabel}`.toLowerCase().includes(q);
      });
      bodyHtml = `
        <div class="card">
          <div class="card-hdr" style="flex-wrap:wrap;gap:8px">
            <span class="card-title">📦 Đơn Mua Phụ Tùng DMS (Purchase Orders — ${list.length} đơn)</span>
            <input class="fi btn-sm" style="width:200px" placeholder="🔍 Tìm mã PO, biển số, phụ tùng..." value="${esc(KT3S.dmsSearch)}" oninput="window.KT3SApp.setDmsSearch(this.value)">
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ngày</th><th>Số PO DMS</th><th>Loại đơn</th><th>Xe / WO liên kết</th><th>Phụ tùng</th>
                  <th class="kt3s-num">Giá trị PO</th><th>Trạng thái</th><th>Sổ Cái</th><th>Thao tác 1 chạm</th>
                </tr>
              </thead>
              <tbody>
                ${
                  list.length
                    ? list
                        .map((x) => {
                          const posted = activeKeys.has(`dms_po:${x.poNumber}`);
                          const amt = Math.round(Number(x.totalAmount) || 0);
                          return `
                            <tr>
                              <td class="mono fs11">${fmtDate(x.date)}</td>
                              <td class="mono fw7">${esc(x.poNumber)}</td>
                              <td><span class="badge ${/URGENT|VOR/i.test(x.orderType) ? 'badge-red' : 'badge-blue'}">${esc(x.orderTypeLabel || x.orderType)}</span></td>
                              <td class="mono fs11">${esc(x.plate || x.workOrderNumber || '—')}</td>
                              <td class="fs11">${esc(x.partSummary || (x.itemCount ? `${x.itemCount} dòng PT` : '—'))}</td>
                              <td class="kt3s-num fw7">${amt > 0 ? vnd(amt) : '<span class="fc-muted">Chưa có giá</span>'}</td>
                              <td><span class="badge badge-gray">${esc(x.statusLabel || '—')}</span></td>
                              <td>${posted ? '<span class="badge badge-green">✅ Đã nhập 156</span>' : '<span class="badge badge-yellow">⏳ Chưa ghi</span>'}</td>
                              <td>
                                <div style="display:flex;gap:4px;flex-wrap:wrap">
                                  ${
                                    canWriteKt() && !posted
                                      ? `<button class="btn btn-primary btn-xs" onclick="window.KT3SApp.postDmsPo('${jsStr(x.poNumber)}')">📥 Nhập 156/3311</button>`
                                      : ''
                                  }
                                  ${
                                    canWriteKt()
                                      ? `<button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.openDmsCollectModal('${jsStr(x.supplier || 'VinFast Phụ tùng')}',${amt},'CHI_NCC_VT','Thanh toán đơn phụ tùng ${jsStr(x.poNumber)}')">💸 Chi 3311</button>`
                                      : '<span class="fs10 fc-muted">—</span>'
                                  }
                                </div>
                              </td>
                            </tr>`;
                        })
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--muted)">📦 Chưa có đơn mua phụ tùng (PO) từ DMS. Bấm <b>⚡ Đồng bộ DMS Kế toán</b> để kéo dữ liệu.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    } else {
      const list = dms.receivables.filter((x) => {
        if (!q) return true;
        return `${x.orderNumber} ${x.vin} ${x.model} ${x.statusLabel}`.toLowerCase().includes(q);
      });
      bodyHtml = `
        <div class="card">
          <div class="card-hdr" style="flex-wrap:wrap;gap:8px">
            <span class="card-title">🚗 Đối Chiếu Công Nợ Bán Hàng DMS (${list.length} dòng)</span>
            <input class="fi btn-sm" style="width:190px" placeholder="🔍 Tìm mã chứng từ, VIN, dòng xe..." value="${esc(KT3S.dmsSearch)}" oninput="window.KT3SApp.setDmsSearch(this.value)">
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã chứng từ / Đơn</th><th>VIN</th><th>Dòng xe</th><th>Trạng thái DMS</th>
                  <th class="kt3s-num">Tổng giá trị</th><th class="kt3s-num">Còn phải thu</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${
                  list.length
                    ? list
                        .map(
                          (r) => `
                          <tr>
                            <td class="mono fw7">${esc(r.orderNumber || '—')}</td>
                            <td class="mono fs11">${esc(r.vin || '—')}</td>
                            <td>${esc(r.model || '—')}</td>
                            <td><span class="badge badge-blue">${esc(r.statusLabel || '—')}</span></td>
                            <td class="kt3s-num">${r.amount ? vnd(r.amount) : '—'}</td>
                            <td class="kt3s-num fw7" style="color:var(--danger)">${r.outstandingAmount ? vnd(r.outstandingAmount) : '—'}</td>
                            <td>
                              ${
                                canWriteKt()
                                  ? `<button class="btn btn-primary btn-xs" onclick="window.KT3SApp.openDmsCollectModal('KH xe ${jsStr(r.model)} (${jsStr(r.orderNumber)})',${Math.round(r.outstandingAmount || r.amount || 0)},'THU_PK_KHAC','Thu công nợ đơn xe ${jsStr(r.orderNumber)} · VIN ${jsStr(r.vin)}')">💵 Thu tiền</button>`
                                  : '<span class="fs10 fc-muted">—</span>'
                              }
                            </td>
                          </tr>`
                        )
                        .join('')
                    : `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">🚗 Chưa có dòng công nợ đối chiếu bán hàng từ DMS.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    }

    root.innerHTML = `
      <div class="kt3s-wrap">
        <div class="kt3s-banner">
          <div>
            <div class="kt3s-banner-title">
              <span>🔄 Đồng Bộ &amp; Đối Soát Dữ Liệu VinFast DMS Cho Kế Toán</span>
              <span class="kt3s-pill-badge">${dms.isDemo ? '🧪 Dữ liệu mẫu' : dms.hasData ? `🕒 Đồng bộ: ${fmtDateTime(dms.syncedAt)}` : '⚠️ Chưa đồng bộ DMS'}</span>
            </div>
            <div class="kt3s-banner-sub">
              Kéo trực tiếp WO đã quyết toán, Bảng kê Bảo hành WCS, Đơn đặt Phụ tùng (PO) &amp; Công nợ từ DMS — kế toán bấm 1 chạm tự sinh định khoản TT 99/2025 (chống ghi trùng 100%).
            </div>
          </div>
          <div class="kt3s-banner-actions">
            <button class="kt3s-btn-white solid" onclick="window.KT3SApp.syncDmsForAccounting()">⚡ Đồng bộ DMS Kế toán</button>
            ${
              canWriteKt() && unpostedWoList.length > 0
                ? `<button class="kt3s-btn-white" onclick="window.KT3SApp.postAllDmsWos()">📥 Ghi sổ ${unpostedWoList.length} WO chưa hạch toán</button>`
                : ''
            }
            <button class="kt3s-btn-white" onclick="window.KT3SApp.exportDmsKeToanExcel()">📥 Xuất Excel Đối soát</button>
          </div>
        </div>

        <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0">
          <div class="kpi blue" style="cursor:pointer" onclick="window.KT3SApp.setDmsSubTab('wo')">
            <div class="kpi-label">🔧 WO Quyết Toán DMS (${ym || 'Tất cả'})</div>
            <div class="kpi-val" style="font-size:17px">${wosPeriod.length} WO</div>
            <div class="kpi-sub">${unpostedWoList.length > 0 ? `⏳ ${unpostedWoList.length} WO chưa ghi sổ` : '✅ Đã ghi sổ đủ'} · DT ${vnd(sumWoNet)}</div>
          </div>
          <div class="kpi green" style="cursor:pointer" onclick="window.KT3SApp.setDmsSubTab('wcs')">
            <div class="kpi-label">📑 Bảng kê Bảo hành WCS</div>
            <div class="kpi-val" style="font-size:17px">${dms.wcsSubmissions.length} BK</div>
            <div class="kpi-sub">Tổng giá trị: ${vnd(wcsTotal)}</div>
          </div>
          <div class="kpi yellow" style="cursor:pointer" onclick="window.KT3SApp.setDmsSubTab('po')">
            <div class="kpi-label">📦 Đơn mua Phụ tùng (PO)</div>
            <div class="kpi-val" style="font-size:17px">${dms.purchaseOrders.length} đơn</div>
            <div class="kpi-sub">Tổng giá trị: ${vnd(poTotal)}</div>
          </div>
          <div class="kpi ${Math.abs(revGap) > 1000000 ? 'red' : 'purple'}">
            <div class="kpi-label">⚖️ Chênh lệch DT DMS − Sổ Cái 511</div>
            <div class="kpi-val" style="font-size:17px">${vnd(revGap)}</div>
            <div class="kpi-sub">DMS ${vnd(effectiveDmsRev)} · Sổ ${vnd(pnl.totalRevLedger)}</div>
          </div>
        </div>

        <div class="card-hdr" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;flex-wrap:wrap;gap:8px">
          <div class="kt3s-subtabs">
            ${[
              ['wo', `🔧 WO Quyết Toán (${wosPeriod.length})`],
              ['wcs', `📑 Bảng kê WCS (${dms.wcsSubmissions.length})`],
              ['po', `📦 Đơn Phụ tùng PO (${dms.purchaseOrders.length})`],
              ['ar', `🚗 Công nợ Bán hàng (${dms.receivables.length})`],
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="kt3s-subtab ${sub === k ? 'active' : ''}" onclick="window.KT3SApp.setDmsSubTab('${k}')">${lbl}</button>`
              )
              .join('')}
          </div>
          <div style="flex:1"></div>
          <span class="fs11 fc-muted">💡 Mẹo: Máy không cài Cầu nối vẫn kéo được từ Secret Gist (⚙️ Đồng bộ DMS)</span>
        </div>

        ${bodyHtml}
      </div>
    `;
  }

  // ============================================================
  // RENDER TAB 2: QUỸ TIỀN MẶT (111) & NGÂN HÀNG (112)
  // ============================================================
  function renderQuyChi() {
    const root = document.getElementById('kt-view-quychi');
    if (!root) return;
    const ym = activeFilterMonth();
    const q = KT3S.quySearch.toLowerCase().trim();

    // Lọc các chứng từ có tác động đến TK 111, 112, 113
    const cashEntries = KT3S.entries
      .filter((e) => matchesMonth(e.date, ym))
      .map((e) => {
        let inAmt = 0;
        let outAmt = 0;
        const accs = new Set();
        (e.lines || []).forEach((ln) => {
          if (ln.account === '111' || ln.account === '112' || ln.account === '113') {
            accs.add(ln.account);
            inAmt += Math.round(Number(ln.debit) || 0);
            outAmt += Math.round(Number(ln.credit) || 0);
          }
        });
        return { entry: e, inAmt, outAmt, accs: [...accs] };
      })
      .filter((x) => x.accs.length > 0);

    const filtered = cashEntries.filter((x) => {
      if (KT3S.quyFilter === '111' && !x.accs.includes('111')) return false;
      if (KT3S.quyFilter === '112' && !x.accs.includes('112')) return false;
      if (KT3S.quyFilter === 'IN' && x.inAmt <= 0) return false;
      if (KT3S.quyFilter === 'OUT' && x.outAmt <= 0) return false;
      if (q) {
        const hay = `${x.entry.docNo} ${x.entry.partner} ${x.entry.memo} ${x.entry.invoiceNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalIn = filtered.reduce((s, x) => s + x.inAmt, 0);
    const totalOut = filtered.reduce((s, x) => s + x.outAmt, 0);
    const netCash = totalIn - totalOut;

    const reversedSet = new Set(KT3S.entries.filter((e) => e.isStorno && e.refDocNo).map((e) => e.refDocNo));

    root.innerHTML = `
      <div class="kt3s-wrap">
        <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0">
          <div class="kpi green"><div class="kpi-label">⬆️ Tổng Thu (${ym || 'Tất cả'})</div><div class="kpi-val" style="font-size:17px">${vnd(totalIn)}</div></div>
          <div class="kpi red"><div class="kpi-label">⬇️ Tổng Chi (${ym || 'Tất cả'})</div><div class="kpi-val" style="font-size:17px">${vnd(totalOut)}</div></div>
          <div class="kpi blue"><div class="kpi-label">💰 Chênh lệch Thu – Chi</div><div class="kpi-val" style="font-size:17px">${vnd(netCash)}</div></div>
          <div class="kpi purple"><div class="kpi-label">🧾 Số chứng từ quỹ</div><div class="kpi-val">${filtered.length}</div></div>
        </div>

        <div class="card-hdr" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;flex-wrap:wrap;gap:8px">
          <span class="card-title">💵 Sổ Quỹ Tiền Mặt (111) &amp; Ngân Hàng (112)</span>
          <div class="kt3s-subtabs">
            ${[
              ['ALL', 'Tất cả'],
              ['111', '💵 Tiền mặt 111'],
              ['112', '🏦 Ngân hàng 112'],
              ['IN', '⬆️ Chỉ Thu'],
              ['OUT', '⬇️ Chỉ Chi'],
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="kt3s-subtab ${KT3S.quyFilter === k ? 'active' : ''}" onclick="window.KT3SApp.setQuyFilter('${k}')">${lbl}</button>`
              )
              .join('')}
          </div>
          <input class="fi btn-sm" style="width:190px" placeholder="🔍 Tìm số phiếu, đối tượng..." value="${esc(KT3S.quySearch)}" oninput="window.KT3SApp.setQuySearch(this.value)">
          ${canWriteKt() ? `<button class="btn btn-primary btn-sm" onclick="window.KT3SApp.openVoucherModal()">＋ Lập Phiếu Thu / Chi</button>` : ''}
          <button class="btn btn-ghost btn-sm" onclick="window.KT3SApp.exportFullExcel()">📥 Xuất Excel</button>
        </div>

        <div class="card">
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ngày</th><th>Số CT</th><th>TK Tiền</th><th>Đối tượng</th><th>Diễn giải &amp; HĐ</th>
                  <th class="kt3s-num">Thu (Nợ)</th><th class="kt3s-num">Chi (Có)</th><th>Hạch toán</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filtered.length
                    ? filtered
                        .slice()
                        .reverse()
                        .map(({ entry: e, inAmt, outAmt, accs }) => {
                          const isRev = reversedSet.has(e.docNo);
                          const pairTxt = (e.lines || [])
                            .map((ln) => `${ln.debit ? 'N' : 'C'}${ln.account}`)
                            .join(' / ');
                          return `
                            <tr class="${e.isStorno ? 'kt3s-storno' : ''}">
                              <td class="mono fs11">${fmtDate(e.date)}</td>
                              <td class="mono fw7">${esc(e.docNo)}${isRev ? ' <span class="badge badge-gray">Đã hủy</span>' : ''}</td>
                              <td><span class="badge ${accs.includes('112') ? 'badge-blue' : 'badge-green'}">${accs.join(', ')}</span></td>
                              <td class="fw7 fs11">${esc(e.partner || '—')}</td>
                              <td class="fs11">${esc(e.memo || '—')}${e.invoiceNo ? ` <span class="badge badge-purple">HĐ ${esc(e.invoiceNo)}</span>` : ''}</td>
                              <td class="kt3s-num fw7" style="color:var(--ok)">${inAmt ? vnd(inAmt) : '—'}</td>
                              <td class="kt3s-num fw7" style="color:var(--danger)">${outAmt ? vnd(outAmt) : '—'}</td>
                              <td class="mono fs10 fc-muted">${esc(pairTxt)}</td>
                              <td>
                                ${
                                  canWriteKt() && !e.isStorno && !isRev
                                    ? `<button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.promptStorno('${esc(e.id)}')" title="Hủy chứng từ bằng bút toán ghi âm Storno (không xóa lịch sử)">↩️ Ghi âm</button>`
                                    : '<span class="fs10 fc-muted">—</span>'
                                }
                              </td>
                            </tr>`;
                        })
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--muted)">💵 Chưa có chứng từ Thu/Chi nào. Bấm <b>＋ Lập Phiếu Thu / Chi</b> hoặc <b>⚡ Tự hạch toán từ App 3S</b> ở tab Tổng hợp.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // RENDER TAB 3: CÔNG NỢ TỔNG HỢP (131 / 331) + TUỔI NỢ
  // ============================================================
  function renderCongNo() {
    const root = document.getElementById('kt-view-congno');
    if (!root) return;
    const arAp = computeLiveArAp();
    const q = KT3S.arApSearch.toLowerCase().trim();

    const rows = [
      ...arAp.arRows.map((r) => ({ ...r, side: 'AR' })),
      ...arAp.apRows.map((r) => ({ ...r, side: 'AP' })),
    ].filter((r) => {
      if (KT3S.congnoSubTab === 'ar' && r.side !== 'AR') return false;
      if (KT3S.congnoSubTab === 'ap' && r.side !== 'AP') return false;
      if (q && !`${r.partner} ${r.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    root.innerHTML = `
      <div class="kt3s-wrap">
        <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0">
          <div class="kpi blue"><div class="kpi-label">📥 Tổng Phải thu 131</div><div class="kpi-val" style="font-size:17px">${vnd(arAp.totalAR)}</div><div class="kpi-sub">${arAp.arRows.length} đối tượng</div></div>
          <div class="kpi red"><div class="kpi-label">⚠️ Phải thu quá 30 ngày</div><div class="kpi-val" style="font-size:17px">${vnd(arAp.overdueAR)}</div><div class="kpi-sub">Cần đôn đốc thu hồi</div></div>
          <div class="kpi yellow"><div class="kpi-label">📤 Tổng Phải trả 331</div><div class="kpi-val" style="font-size:17px">${vnd(arAp.totalAP)}</div><div class="kpi-sub">${arAp.apRows.length} NCC / ĐV thuê ngoài</div></div>
          <div class="kpi green"><div class="kpi-label">⚖️ Công nợ ròng (131 − 331)</div><div class="kpi-val" style="font-size:17px">${vnd(arAp.totalAR - arAp.totalAP)}</div><div class="kpi-sub">Dương = thu về nhiều hơn chi</div></div>
        </div>

        <div class="card-hdr" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;flex-wrap:wrap;gap:8px">
          <span class="card-title">🤝 Đối Soát Công Nợ &amp; Phân Tích Tuổi Nợ (131 / 331)</span>
          <div class="kt3s-subtabs">
            ${[
              ['all', `Tất cả (${arAp.arRows.length + arAp.apRows.length})`],
              ['ar', `📥 Phải thu 131 (${arAp.arRows.length})`],
              ['ap', `📤 Phải trả 331 (${arAp.apRows.length})`],
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="kt3s-subtab ${KT3S.congnoSubTab === k ? 'active' : ''}" onclick="window.KT3SApp.setCongNoTab('${k}')">${lbl}</button>`
              )
              .join('')}
          </div>
          <input class="fi btn-sm" style="width:190px" placeholder="🔍 Tìm đối tượng, hãng BH, NCC..." value="${esc(KT3S.arApSearch)}" oninput="window.KT3SApp.setCongNoSearch(this.value)">
          <button class="btn btn-ghost btn-sm" onclick="window.KT3SApp.exportCongNoExcel()">📥 Xuất Excel Công nợ</button>
        </div>

        <div class="card">
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Loại</th><th>Đối tượng công nợ</th><th>Nhóm TK</th>
                  <th class="kt3s-num">0–15 ngày</th><th class="kt3s-num">16–30 ngày</th><th class="kt3s-num">&gt; 30 ngày</th>
                  <th class="kt3s-num">Tổng còn nợ</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${
                  rows.length
                    ? rows
                        .map((r) => {
                          const defaultReason =
                            r.side === 'AR'
                              ? r.category.includes('1311')
                                ? 'THU_VF_BH'
                                : r.category.includes('1313')
                                ? 'THU_VF_RSA'
                                : 'THU_HANG_BH'
                              : r.category.includes('3312')
                              ? 'CHI_THUE_NGOAI'
                              : 'CHI_NCC_VT';
                          return `
                            <tr class="${r.bOver30 > 0 ? 'row-danger' : ''}">
                              <td><span class="badge ${r.side === 'AR' ? 'badge-blue' : 'badge-yellow'}">${r.side === 'AR' ? 'Phải thu 131' : 'Phải trả 331'}</span></td>
                              <td class="fw7">${esc(r.partner)}</td>
                              <td class="fs11 fc-muted">${esc(r.category)}</td>
                              <td class="kt3s-num fs11">${r.b0_15 ? vnd(r.b0_15) : '—'}</td>
                              <td class="kt3s-num fs11" style="color:var(--warn)">${r.b16_30 ? vnd(r.b16_30) : '—'}</td>
                              <td class="kt3s-num fw7" style="color:var(--danger)">${r.bOver30 ? vnd(r.bOver30) : '—'}</td>
                              <td class="kt3s-num fw7">${vnd(r.total)}</td>
                              <td>
                                ${
                                  canWriteKt()
                                    ? `<button class="btn btn-primary btn-xs" onclick="window.KT3SApp.openPayDebtModal('${esc(r.partner)}',${r.total},'${defaultReason}')">${r.side === 'AR' ? '💵 Thu nợ' : '💸 Trả nợ'}</button>`
                                    : '<span class="fs10 fc-muted">—</span>'
                                }
                              </td>
                            </tr>`;
                        })
                        .join('')
                    : `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--muted)">✅ Hiện không còn khoản công nợ nào chưa tất toán.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // RENDER TAB 4: SỔ CÁI, CÂN ĐỐI PHÁT SINH, THUẾ VAT & ACC41
  // ============================================================
  function renderSoCai() {
    const root = document.getElementById('kt-view-socai');
    if (!root) return;
    const ym = activeFilterMonth();
    const sub = KT3S.socaiSubTab;

    let bodyHtml = '';
    if (sub === 'journal') {
      const list = KT3S.entries.filter((e) => matchesMonth(e.date, ym)).slice().reverse();
      const reversedSet = new Set(KT3S.entries.filter((e) => e.isStorno && e.refDocNo).map((e) => e.refDocNo));
      bodyHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title">📒 Sổ Nhật Ký Chung (Append-Only Ledger — ${list.length} chứng từ)</span>
            <span class="fs11 fc-muted">Không sửa/xóa trực tiếp — sai sót xử lý bằng Storno ghi âm</span>
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr><th>Ngày</th><th>Số CT</th><th>Đối tượng</th><th>Diễn giải</th><th>TK Nợ / Có</th><th class="kt3s-num">Phát sinh Nợ</th><th class="kt3s-num">Phát sinh Có</th><th>Người lập</th><th></th></tr>
              </thead>
              <tbody>
                ${
                  list.length
                    ? list
                        .map((e) => {
                          const isRev = reversedSet.has(e.docNo);
                          return (e.lines || [])
                            .map(
                              (ln, i) => `
                            <tr class="${e.isStorno ? 'kt3s-storno' : ''}">
                              ${
                                i === 0
                                  ? `<td rowspan="${e.lines.length}" class="mono fs11">${fmtDate(e.date)}</td>
                                     <td rowspan="${e.lines.length}" class="mono fw7">${esc(e.docNo)}${isRev ? ' <span class="badge badge-gray">Hủy</span>' : ''}</td>
                                     <td rowspan="${e.lines.length}" class="fs11">${esc(e.partner || '—')}</td>
                                     <td rowspan="${e.lines.length}" class="fs11">${esc(e.memo || '—')}</td>`
                                  : ''
                              }
                              <td class="mono fs11"><b>${esc(ln.account)}</b> · ${esc(COA_MAP[ln.account]?.name || '')}</td>
                              <td class="kt3s-num">${ln.debit ? vnd(ln.debit) : '—'}</td>
                              <td class="kt3s-num">${ln.credit ? vnd(ln.credit) : '—'}</td>
                              ${
                                i === 0
                                  ? `<td rowspan="${e.lines.length}" class="fs10 fc-muted">${esc(e.createdBy || '')}</td>
                                     <td rowspan="${e.lines.length}">${canWriteKt() && !e.isStorno && !isRev ? `<button class="btn btn-ghost btn-xs" onclick="window.KT3SApp.promptStorno('${esc(e.id)}')">↩️</button>` : ''}</td>`
                                  : ''
                              }
                            </tr>`
                            )
                            .join('');
                        })
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--muted)">📒 Sổ Nhật Ký Chung chưa có bút toán. Bấm <b>⚡ Tự hạch toán từ App 3S</b> hoặc <b>＋ Lập Phiếu Thu / Chi</b>.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (sub === 'trial') {
      const tb = getTrialBalance(ym).filter((a) => a.openD || a.openC || a.periodD || a.periodC);
      const sumPD = tb.reduce((s, a) => s + a.periodD, 0);
      const sumPC = tb.reduce((s, a) => s + a.periodC, 0);
      const sumED = tb.reduce((s, a) => s + a.endD, 0);
      const sumEC = tb.reduce((s, a) => s + a.endC, 0);
      bodyHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title">⚖️ Bảng Cân Đối Số Phát Sinh Tài Khoản (Thông tư 99/2025-TT-BTC)</span>
            <span class="badge ${sumPD === sumPC && sumED === sumEC ? 'badge-green' : 'badge-red'}">${sumPD === sumPC && sumED === sumEC ? '✅ Cân đối Nợ = Có' : '🔴 Lệch cân đối'}</span>
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr><th>Số TK</th><th>Tên tài khoản (TT 99/2025)</th><th class="kt3s-num">Đầu kỳ Nợ</th><th class="kt3s-num">Đầu kỳ Có</th><th class="kt3s-num">PS Nợ</th><th class="kt3s-num">PS Có</th><th class="kt3s-num">Cuối kỳ Nợ</th><th class="kt3s-num">Cuối kỳ Có</th></tr>
              </thead>
              <tbody>
                ${
                  tb.length
                    ? tb
                        .map(
                          (a) => `
                        <tr>
                          <td class="mono fw7">${esc(a.code)}</td>
                          <td>${esc(a.name)}</td>
                          <td class="kt3s-num fs11">${a.openD ? vnd(a.openD) : '—'}</td>
                          <td class="kt3s-num fs11">${a.openC ? vnd(a.openC) : '—'}</td>
                          <td class="kt3s-num">${a.periodD ? vnd(a.periodD) : '—'}</td>
                          <td class="kt3s-num">${a.periodC ? vnd(a.periodC) : '—'}</td>
                          <td class="kt3s-num fw7">${a.endD ? vnd(a.endD) : '—'}</td>
                          <td class="kt3s-num fw7">${a.endC ? vnd(a.endC) : '—'}</td>
                        </tr>`
                        )
                        .join('') +
                      `<tr class="kt3s-pnl-total">
                        <td colspan="4">TỔNG CỘNG</td>
                        <td class="kt3s-num">${vnd(sumPD)}</td>
                        <td class="kt3s-num">${vnd(sumPC)}</td>
                        <td class="kt3s-num">${vnd(sumED)}</td>
                        <td class="kt3s-num">${vnd(sumEC)}</td>
                      </tr>`
                    : `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--muted)">Chưa có phát sinh tài khoản trong kỳ này.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (sub === 'vat') {
      const vatRows = [];
      KT3S.entries
        .filter((e) => matchesMonth(e.date, ym))
        .forEach((e) => {
          (e.lines || []).forEach((ln) => {
            if (ln.account === '1331' || ln.account === '3331') {
              const isOut = ln.account === '3331';
              const vatAmt = isOut ? (ln.credit || 0) - (ln.debit || 0) : (ln.debit || 0) - (ln.credit || 0);
              if (vatAmt !== 0) {
                vatRows.push({
                  dir: isOut ? 'Đầu ra (3331)' : 'Đầu vào (1331)',
                  isOut,
                  date: e.invoiceDate || e.date,
                  docNo: e.docNo,
                  invoiceNo: e.invoiceNo || 'Chưa ghi số HĐ',
                  partner: e.partner || '—',
                  memo: e.memo || '—',
                  vatRate: e.vatRate || 0,
                  vatAmt,
                  netAmt: e.vatRate ? Math.round((vatAmt * 100) / e.vatRate) : 0,
                });
              }
            }
          });
        });
      const sumOut = vatRows.filter((r) => r.isOut).reduce((s, r) => s + r.vatAmt, 0);
      const sumIn = vatRows.filter((r) => !r.isOut).reduce((s, r) => s + r.vatAmt, 0);
      bodyHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title">🧾 Bảng Kê Thuế GTGT Đầu Vào (1331) &amp; Đầu Ra (3331)</span>
            <span class="fw7 fs12" style="color:${sumOut - sumIn >= 0 ? 'var(--danger)' : 'var(--ok)'}">
              ${sumOut - sumIn >= 0 ? `Dự nộp: ${vnd(sumOut - sumIn)}` : `Còn khấu trừ: ${vnd(sumIn - sumOut)}`}
            </span>
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr><th>Loại thuế</th><th>Ngày HĐ</th><th>Số HĐ</th><th>Số CT</th><th>Đối tượng</th><th>Diễn giải</th><th class="kt3s-num">Thuế suất</th><th class="kt3s-num">Tiền chưa VAT</th><th class="kt3s-num">Tiền thuế GTGT</th></tr>
              </thead>
              <tbody>
                ${
                  vatRows.length
                    ? vatRows
                        .map(
                          (r) => `
                        <tr>
                          <td><span class="badge ${r.isOut ? 'badge-red' : 'badge-green'}">${r.dir}</span></td>
                          <td class="mono fs11">${fmtDate(r.date)}</td>
                          <td class="mono fw7">${esc(r.invoiceNo)}</td>
                          <td class="mono fs11">${esc(r.docNo)}</td>
                          <td class="fs11">${esc(r.partner)}</td>
                          <td class="fs11">${esc(r.memo)}</td>
                          <td class="kt3s-num">${r.vatRate ? r.vatRate + '%' : '—'}</td>
                          <td class="kt3s-num">${r.netAmt ? vnd(r.netAmt) : '—'}</td>
                          <td class="kt3s-num fw7">${vnd(r.vatAmt)}</td>
                        </tr>`
                        )
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--muted)">🧾 Chưa có dòng thuế GTGT nào trong kỳ này.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>`;
    } else {
      // ACC41 — Tài khoản ngầm định (open-ketoan: Kế toán sở hữu cấu hình định khoản một nơi)
      const reasons = getReasons();
      const accOpts = (sel) =>
        CHART_OF_ACCOUNTS.map(
          (a) => `<option value="${a.code}" ${a.code === sel ? 'selected' : ''}>${a.code} — ${esc(a.name)}</option>`
        ).join('');
      bodyHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title">⚙️ ACC41 — Tài Khoản Ngầm Định Theo Lý Do Nghiệp Vụ XDV</span>
            ${canWriteKt() ? `<button class="btn btn-ghost btn-sm" onclick="window.KT3SApp.resetAcc41()">↺ Khôi phục mặc định TT99</button>` : ''}
          </div>
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr><th>Mã lý do</th><th>Nghiệp vụ Xưởng Dịch Vụ</th><th>TK Nợ ngầm định</th><th>TK Có ngầm định</th><th>VAT mặc định</th></tr>
              </thead>
              <tbody>
                ${reasons
                  .map(
                    (r) => `
                  <tr>
                    <td class="mono fw7">${esc(r.code)}</td>
                    <td class="fw7 fs11">${esc(r.label)}</td>
                    <td>
                      <select class="fi btn-sm" ${canWriteKt() ? '' : 'disabled'} onchange="window.KT3SApp.setAcc41('${r.code}','debit',this.value)">${accOpts(r.debit)}</select>
                    </td>
                    <td>
                      <select class="fi btn-sm" ${canWriteKt() ? '' : 'disabled'} onchange="window.KT3SApp.setAcc41('${r.code}','credit',this.value)">${accOpts(r.credit)}</select>
                    </td>
                    <td>
                      <select class="fi btn-sm" style="width:90px" ${canWriteKt() ? '' : 'disabled'} onchange="window.KT3SApp.setAcc41('${r.code}','defaultVat',Number(this.value))">
                        ${[0, 8, 10].map((v) => `<option value="${v}" ${Number(r.defaultVat) === v ? 'selected' : ''}>${v}%</option>`).join('')}
                      </select>
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    root.innerHTML = `
      <div class="kt3s-wrap">
        <div class="card-hdr" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;flex-wrap:wrap;gap:8px">
          <div class="kt3s-subtabs">
            ${[
              ['journal', '📒 Nhật Ký Chung'],
              ['trial', '⚖️ Cân Đối Phát Sinh (TT99)'],
              ['vat', '🧾 Bảng Kê Thuế GTGT'],
              ['acc41', '⚙️ Tài Khoản Ngầm Định (ACC41)'],
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="kt3s-subtab ${sub === k ? 'active' : ''}" onclick="window.KT3SApp.setSoCaiTab('${k}')">${lbl}</button>`
              )
              .join('')}
          </div>
          <div style="flex:1"></div>
          ${canWriteKt() ? `<button class="btn btn-primary btn-sm" onclick="window.KT3SApp.runAutoPost()">⚡ Tự hạch toán App 3S</button>` : ''}
          <button class="btn btn-ghost btn-sm" onclick="window.KT3SApp.exportFullExcel()">📥 Xuất Excel (4 sheet)</button>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  // ============================================================
  // MODAL LẬP PHIẾU THU / CHI / BÚT TOÁN KẾ TOÁN
  // ============================================================
  function ensureVoucherModal() {
    if (document.getElementById('modal-kt3s-voucher')) return;
    const el = document.createElement('div');
    el.className = 'overlay';
    el.id = 'modal-kt3s-voucher';
    el.innerHTML = `
      <div class="modal modal-lg">
        <div class="modal-hdr">
          <span class="modal-title" id="kt3s-v-title">💵 Lập Chứng Từ Thu / Chi / Hạch Toán (TT 99/2025)</span>
          <span class="modal-close" onclick="closeModal('modal-kt3s-voucher')">✕</span>
        </div>
        <div class="modal-body">
          <div class="form-grid g3 mb12">
            <div class="form-group">
              <label class="form-label req">Loại chứng từ</label>
              <select class="fi" id="kt3s-v-doctype" onchange="window.KT3SApp.updateVoucherPreview()">
                <option value="PT">PT — Phiếu Thu tiền mặt (111)</option>
                <option value="BC">BC — Báo Có ngân hàng / QR (112)</option>
                <option value="PC">PC — Phiếu Chi tiền mặt (111)</option>
                <option value="BN">BN — Ủy nhiệm chi ngân hàng (112)</option>
                <option value="PKT">PKT — Phiếu Kế toán / Chuyển quỹ</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label req">Ngày chứng từ</label>
              <input type="date" class="fi" id="kt3s-v-date" onchange="window.KT3SApp.updateVoucherPreview()">
            </div>
            <div class="form-group">
              <label class="form-label req">Số tiền (tổng thanh toán, đ)</label>
              <input type="number" min="0" step="1000" class="fi mono" id="kt3s-v-amount" placeholder="VD: 5400000" oninput="window.KT3SApp.updateVoucherPreview()">
            </div>
          </div>

          <div class="form-grid g2 mb12">
            <div class="form-group">
              <label class="form-label req">Lý do nghiệp vụ (tự sinh định khoản ACC41)</label>
              <select class="fi" id="kt3s-v-reason" onchange="window.KT3SApp.onReasonChange()"></select>
            </div>
            <div class="form-group">
              <label class="form-label">Đối tượng (KH / VinFast / Hãng BH / NCC)</label>
              <input class="fi" id="kt3s-v-partner" placeholder="VD: VinFast Việt Nam, PVI, NCC Sơn...">
            </div>
          </div>

          <div class="form-grid g3 mb12">
            <div class="form-group">
              <label class="form-label">Thuế suất GTGT</label>
              <select class="fi" id="kt3s-v-vat" onchange="window.KT3SApp.updateVoucherPreview()">
                <option value="0">0% / Không chịu VAT</option>
                <option value="8">8% (Giảm thuế GTGT)</option>
                <option value="10">10%</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Số Hóa đơn điện tử (nếu có)</label>
              <input class="fi mono" id="kt3s-v-invno" placeholder="VD: 00001234">
            </div>
            <div class="form-group">
              <label class="form-label">Ngày Hóa đơn</label>
              <input type="date" class="fi" id="kt3s-v-invdate">
            </div>
          </div>

          <div class="form-group mb12">
            <label class="form-label req">Diễn giải nội dung nghiệp vụ</label>
            <input class="fi" id="kt3s-v-memo" placeholder="VD: Thu tiền KH 66A-123.45 sửa chữa WO-2612-001...">
          </div>

          <div class="kt3s-preview-box" id="kt3s-v-preview"></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="closeModal('modal-kt3s-voucher')">Hủy</button>
          <button class="btn btn-primary" onclick="window.KT3SApp.saveVoucher()">💾 Ghi Sổ Cái (Nợ = Có)</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  }

  function renderAllKt3s() {
    renderTongHop();
    renderDmsKeToan();
    renderQuyChi();
    renderCongNo();
    renderSoCai();
    if (window.VNPTInvApp && typeof window.VNPTInvApp.render === 'function') window.VNPTInvApp.render();
  }

  // ============================================================
  // PUBLIC CONTROLLER
  // ============================================================
  window.KT3SApp = {
    renderAll: renderAllKt3s,
    renderTongHop,
    renderDmsKeToan,
    renderQuyChi,
    renderCongNo,
    renderSoCai,

    attachInvoiceMeta(sourceKey, invoiceNo, invoiceDate) {
      if (!sourceKey || !invoiceNo) return false;
      let updated = false;
      KT3S.entries.forEach((e) => {
        if (e.sourceKey === sourceKey && !e.isStorno && !isEntryReversed(e)) {
          e.invoiceNo = String(invoiceNo).trim();
          if (invoiceDate) e.invoiceDate = String(invoiceDate).slice(0, 10);
          updated = true;
        }
      });
      if (updated) {
        persist();
        renderSoCai();
      }
      return updated;
    },

    setQuyFilter(f) {
      KT3S.quyFilter = f;
      renderQuyChi();
    },
    setQuySearch(q) {
      KT3S.quySearch = q || '';
      renderQuyChi();
    },
    setCongNoTab(t) {
      KT3S.congnoSubTab = t;
      renderCongNo();
    },
    setCongNoSearch(q) {
      KT3S.arApSearch = q || '';
      renderCongNo();
    },
    setSoCaiTab(t) {
      KT3S.socaiSubTab = t;
      renderSoCai();
    },
    setDmsSubTab(t) {
      KT3S.dmsSubTab = t || 'wo';
      renderDmsKeToan();
    },
    setDmsWoCat(c) {
      KT3S.dmsWoCat = c || 'ALL';
      renderDmsKeToan();
    },
    setDmsWoStatus(s) {
      KT3S.dmsWoStatus = s || 'ALL';
      renderDmsKeToan();
    },
    setDmsSearch(q) {
      KT3S.dmsSearch = q || '';
      renderDmsKeToan();
    },

    syncDmsForAccounting() {
      if (window.TLApp && typeof window.TLApp.syncAccountingFromDms === 'function') {
        return window.TLApp.syncAccountingFromDms();
      }
      if (window.TLApp && typeof window.TLApp.quickSyncDms === 'function') {
        return window.TLApp.quickSyncDms();
      }
      notify('⚠️ Chưa nạp module đồng bộ DMS (tro-ly-dms.js). Thử tải lại trang.', 'warn');
    },

    postDmsWo(woNumber) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền ghi sổ kế toán', 'warn');
      const dms = getDmsAccountingData();
      const wo = dms.settledWos.find((w) => w.woNumber === woNumber);
      if (!wo) return notify(`⚠️ Không tìm thấy WO ${woNumber} trong bản đồng bộ DMS`, 'warn');
      try {
        const res = postDmsWoRecord(wo);
        renderAllKt3s();
        if (res.skipped) notify(`ℹ️ WO ${woNumber} đã được ghi sổ trước đó (${res.entry.docNo})`, 'warn');
        else notify(`✅ Đã hạch toán WO ${woNumber} → ${res.entry.docNo} (${vnd(res.entry.amount)})!`);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    postAllDmsWos() {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền ghi sổ kế toán', 'warn');
      const ym = activeFilterMonth();
      const res = postAllDmsWosKernel(ym);
      renderAllKt3s();
      notify(
        `⚡ Đã hạch toán WO DMS: +${res.created} bút toán mới · ${res.skipped} đã có sẵn${res.blockedLocked ? ` · 🔒 ${res.blockedLocked} thuộc kỳ đã khóa` : ''}!`
      );
    },

    postDmsWcs(wcsNumber) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền ghi sổ kế toán', 'warn');
      const dms = getDmsAccountingData();
      const wcs = dms.wcsSubmissions.find((x) => x.wcsNumber === wcsNumber);
      if (!wcs) return notify(`⚠️ Không tìm thấy bảng kê ${wcsNumber}`, 'warn');
      try {
        const res = postDmsWcsRecord(wcs);
        renderAllKt3s();
        if (res.skipped) notify(`ℹ️ Bảng kê ${wcsNumber} đã ghi sổ trước đó (${res.entry.docNo})`, 'warn');
        else notify(`✅ Đã ghi phải thu 1311 cho Bảng kê ${wcsNumber} → ${res.entry.docNo}!`);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    postDmsPo(poNumber) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền ghi sổ kế toán', 'warn');
      const dms = getDmsAccountingData();
      const po = dms.purchaseOrders.find((x) => x.poNumber === poNumber);
      if (!po) return notify(`⚠️ Không tìm thấy đơn PO ${poNumber}`, 'warn');
      let amount = Number(po.totalAmount) || 0;
      if (amount <= 0) {
        const inp = prompt(
          `Đơn PO ${poNumber} chưa kèm giá trị tiền trên danh sách DMS.\nNhập tổng giá trị hóa đơn (gồm VAT, VNĐ) để hạch toán Nợ 156 + 1331 / Có 3311:`,
          ''
        );
        if (inp === null) return;
        amount = Math.round(Number(String(inp).replace(/[^\d]/g, '')) || 0);
        if (amount <= 0) return notify('⚠️ Số tiền nhập vào phải > 0', 'warn');
      }
      try {
        const res = postDmsPoRecord(po, amount);
        renderAllKt3s();
        if (res.skipped) notify(`ℹ️ Đơn PO ${poNumber} đã ghi sổ trước đó (${res.entry.docNo})`, 'warn');
        else notify(`✅ Đã hạch toán nhập kho 156/3311 cho PO ${poNumber} → ${res.entry.docNo} (${vnd(amount)})!`);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    openDmsCollectModal(partner, amount, reasonCode, memo) {
      const r = getReason(reasonCode);
      this.openVoucherModal({
        reasonCode,
        docType: r?.docDefault || 'BC',
        partner,
        amount: Math.round(Number(amount) || 0),
        vatRate: r?.defaultVat ?? 0,
        memo: memo || `${r?.label || 'Giao dịch DMS'} · ${partner}`,
      });
    },

    openVoucherModal(prefill = {}) {
      if (!canWriteKt()) return notify('👁️ Tài khoản của bạn chỉ được xem mục Kế toán', 'warn');
      ensureVoucherModal();
      const sel = document.getElementById('kt3s-v-reason');
      if (sel) {
        sel.innerHTML = getReasons()
          .map((r) => `<option value="${r.code}">${esc(r.label)} (N${r.debit}/C${r.credit})</option>`)
          .join('');
      }
      const rCode = prefill.reasonCode || 'THU_DV_KH';
      const rObj = getReason(rCode) || getReasons()[0];
      document.getElementById('kt3s-v-reason').value = rObj.code;
      document.getElementById('kt3s-v-doctype').value = prefill.docType || rObj.docDefault || 'PT';
      document.getElementById('kt3s-v-date').value = prefill.date || todayStr();
      document.getElementById('kt3s-v-amount').value = prefill.amount ? Math.round(prefill.amount) : '';
      document.getElementById('kt3s-v-partner').value = prefill.partner || '';
      document.getElementById('kt3s-v-vat').value = String(prefill.vatRate ?? rObj.defaultVat ?? 0);
      document.getElementById('kt3s-v-invno').value = prefill.invoiceNo || '';
      document.getElementById('kt3s-v-invdate').value = '';
      document.getElementById('kt3s-v-memo').value = prefill.memo || '';
      this.updateVoucherPreview();
      if (typeof window.openModal === 'function') window.openModal('modal-kt3s-voucher');
    },

    openPayDebtModal(partner, amount, reasonCode) {
      const r = getReason(reasonCode);
      this.openVoucherModal({
        reasonCode,
        docType: r?.docDefault || 'BC',
        partner,
        amount,
        vatRate: 0,
        memo: `${r?.flow === 'IN' ? 'Thu công nợ' : 'Thanh toán công nợ'} ${partner}`,
      });
    },

    onReasonChange() {
      const r = getReason(document.getElementById('kt3s-v-reason')?.value);
      if (r) {
        const dt = document.getElementById('kt3s-v-doctype');
        const vt = document.getElementById('kt3s-v-vat');
        if (dt && r.docDefault) dt.value = r.docDefault;
        if (vt) vt.value = String(r.defaultVat || 0);
      }
      this.updateVoucherPreview();
    },

    updateVoucherPreview() {
      const box = document.getElementById('kt3s-v-preview');
      if (!box) return;
      const docType = document.getElementById('kt3s-v-doctype')?.value || 'PT';
      const date = document.getElementById('kt3s-v-date')?.value || todayStr();
      const amount = Number(document.getElementById('kt3s-v-amount')?.value) || 0;
      const reasonCode = document.getElementById('kt3s-v-reason')?.value || '';
      const vatRate = Number(document.getElementById('kt3s-v-vat')?.value) || 0;

      if (isPeriodLocked(date)) {
        box.innerHTML = `<span style="color:var(--danger);font-weight:700">🔒 Kỳ ${date.slice(0, 7)} ĐÃ KHÓA SỔ — không thể ghi chứng từ vào ngày này!</span>`;
        return;
      }
      if (!amount) {
        box.innerHTML = `<span class="fc-muted">Nhập số tiền để xem trước định khoản tự động (Nợ = Có)...</span>`;
        return;
      }
      try {
        const lines = buildJournalLines({ docType, reasonCode, totalAmount: amount, vatRate });
        const docPreview = nextDocNo(docType, date);
        box.innerHTML = `
          <div style="font-weight:700;margin-bottom:6px">📋 Xem trước bút toán dự kiến (${esc(docPreview)}):</div>
          ${lines
            .map(
              (ln) =>
                `<div style="display:flex;justify-content:space-between;padding:2px 0">
                  <span>${ln.debit ? '<b>Nợ</b>' : '<b>Có</b>'} <span class="mono">${ln.account}</span> — ${esc(COA_MAP[ln.account]?.name || '')}</span>
                  <span class="mono fw7">${vnd(ln.debit || ln.credit)}</span>
                </div>`
            )
            .join('')}
        `;
      } catch (err) {
        box.innerHTML = `<span style="color:var(--danger)">⚠️ ${esc(err.message)}</span>`;
      }
    },

    saveVoucher() {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền ghi sổ kế toán', 'warn');
      const docType = document.getElementById('kt3s-v-doctype')?.value || 'PT';
      const date = document.getElementById('kt3s-v-date')?.value || todayStr();
      const amount = Math.round(Number(document.getElementById('kt3s-v-amount')?.value) || 0);
      const reasonCode = document.getElementById('kt3s-v-reason')?.value || '';
      const partner = (document.getElementById('kt3s-v-partner')?.value || '').trim();
      const vatRate = Number(document.getElementById('kt3s-v-vat')?.value) || 0;
      const invoiceNo = (document.getElementById('kt3s-v-invno')?.value || '').trim();
      const invoiceDate = (document.getElementById('kt3s-v-invdate')?.value || '').trim();
      const memo = (document.getElementById('kt3s-v-memo')?.value || '').trim();

      if (amount <= 0) return notify('⚠️ Vui lòng nhập số tiền > 0', 'warn');
      if (!memo) return notify('⚠️ Vui lòng nhập diễn giải nghiệp vụ', 'warn');

      try {
        const lines = buildJournalLines({ docType, reasonCode, totalAmount: amount, vatRate });
        const res = postEntry({
          docType,
          date,
          reasonCode,
          partner,
          memo,
          invoiceNo,
          invoiceDate,
          vatRate,
          amount,
          lines,
          sourceType: 'manual',
        });
        if (typeof window.closeModal === 'function') window.closeModal('modal-kt3s-voucher');
        renderAllKt3s();
        notify(`✅ Đã ghi Sổ Cái chứng từ ${res.entry.docNo} (${vnd(amount)})!`);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    promptStorno(entryId) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền hủy bút toán', 'warn');
      const orig = KT3S.entries.find((e) => e.id === entryId);
      if (!orig) return;
      const lyDo = prompt(
        `Hủy chứng từ ${orig.docNo} (${vnd(orig.amount)}) bằng BÚT TOÁN GHI ÂM (Storno — giữ nguyên lịch sử kiểm toán).\nNhập lý do điều chỉnh:`,
        'Nhập sai số tiền / hạch toán lại'
      );
      if (lyDo === null) return;
      try {
        const res = stornoEntry(entryId, lyDo.trim());
        renderAllKt3s();
        notify(`↩️ Đã lập bút toán ghi âm ${res.entry.docNo} hủy ${orig.docNo}!`, 'warn');
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    runAutoPost() {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền hạch toán', 'warn');
      const res = autoPostFromAppDb();
      renderAllKt3s();
      notify(
        `⚡ Tự động hạch toán xong: +${res.created} bút toán mới · ${res.skipped} đã có sẵn${res.blockedLocked ? ` · 🔒 ${res.blockedLocked} thuộc kỳ đã khóa` : ''}!`
      );
    },

    toggleLockPeriod(ym) {
      if (!canWriteKt()) return notify('👁️ Chỉ Admin / Kế toán được khóa kỳ', 'warn');
      const locked = isPeriodLocked(ym);
      if (locked) {
        const reason = prompt(`Mở khóa lại kỳ kế toán ${ym}?\nNhập lý do mở khóa (ghi vết kiểm toán):`, 'Bổ sung chứng từ cuối kỳ');
        if (!reason) return;
        KT3S.lockedPeriods = KT3S.lockedPeriods.filter((x) => x !== ym);
        KT3S.lockHistory.unshift({ ym, action: 'UNLOCK', reason, by: getActorName(), at: new Date().toISOString() });
        persist();
        renderAllKt3s();
        notify(`🔓 Đã mở khóa kỳ ${ym}`, 'warn');
      } else {
        if (!confirm(`Xác nhận KHÓA SỔ kỳ kế toán ${ym}?\nSau khi khóa, mọi thao tác thêm/hủy chứng từ trong tháng ${ym} sẽ bị chặn cứng.`)) return;
        KT3S.lockedPeriods.push(ym);
        KT3S.lockHistory.unshift({ ym, action: 'LOCK', reason: 'Chốt sổ cuối kỳ', by: getActorName(), at: new Date().toISOString() });
        persist();
        renderAllKt3s();
        notify(`🔒 Đã khóa sổ thành công kỳ ${ym}!`);
      }
    },

    setAcc41(code, field, val) {
      if (!canWriteKt()) return;
      KT3S.acc41Overrides[code] = Object.assign({}, KT3S.acc41Overrides[code] || {}, { [field]: val });
      persist();
      notify(`✅ Đã cập nhật TK ngầm định ACC41 cho ${code}`);
    },

    resetAcc41() {
      if (!canWriteKt()) return;
      if (!confirm('Khôi phục toàn bộ bảng tài khoản ngầm định ACC41 về chuẩn TT 99/2025?')) return;
      KT3S.acc41Overrides = {};
      persist();
      renderSoCai();
      notify('↺ Đã khôi phục cấu hình ACC41 mặc định');
    },

    exportBackupJson() {
      const blob = new Blob(
        [
          JSON.stringify(
            {
              schema: 's42001_ketoan_xdv_v1',
              exportedAt: new Date().toISOString(),
              entries: KT3S.entries,
              lockedPeriods: KT3S.lockedPeriods,
              lockHistory: KT3S.lockHistory,
              acc41Overrides: KT3S.acc41Overrides,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `S42001_SoKeToanXDV_${todayStr()}.json`;
      a.click();
      notify('💾 Đã tải file sao lưu Sổ Kế Toán JSON!');
    },

    importBackupJson() {
      if (!canWriteKt()) return;
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.json';
      inp.onchange = () => {
        const f = inp.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            if (!Array.isArray(parsed.entries)) throw new Error('File không đúng định dạng Sổ Kế Toán XDV.');
            if (!confirm(`Nạp ${parsed.entries.length} chứng từ từ file sao lưu (thay thế sổ cục bộ hiện tại)?`)) return;
            KT3S.entries = parsed.entries;
            KT3S.lockedPeriods = Array.isArray(parsed.lockedPeriods) ? parsed.lockedPeriods : [];
            KT3S.lockHistory = Array.isArray(parsed.lockHistory) ? parsed.lockHistory : [];
            KT3S.acc41Overrides = parsed.acc41Overrides || {};
            persist();
            renderAllKt3s();
            notify(`✅ Đã khôi phục ${KT3S.entries.length} chứng từ kế toán!`);
          } catch (err) {
            notify('❌ Lỗi đọc file JSON: ' + err.message, 'err');
          }
        };
        reader.readAsText(f);
      };
      inp.click();
    },

    exportCongNoExcel() {
      if (typeof window.XLSX === 'undefined') return notify('⚠️ Thư viện Excel chưa sẵn sàng, thử lại sau 2 giây', 'warn');
      const arAp = computeLiveArAp();
      const wb = window.XLSX.utils.book_new();
      const toRows = (list) =>
        list.map((r, i) => ({
          STT: i + 1,
          'Đối tượng': r.partner,
          'Nhóm TK': r.category,
          '0-15 ngày': r.b0_15,
          '16-30 ngày': r.b16_30,
          'Quá 30 ngày': r.bOver30,
          'Tổng còn nợ': r.total,
        }));
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(toRows(arAp.arRows)), 'PhaiThu_131');
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(toRows(arAp.apRows)), 'PhaiTra_331');
      window.XLSX.writeFile(wb, `S42001_CongNo_131_331_${todayStr()}.xlsx`);
      notify('✅ Đã xuất Excel Công nợ 131 / 331!');
    },

    exportDmsKeToanExcel() {
      if (typeof window.XLSX === 'undefined') return notify('⚠️ Thư viện Excel chưa sẵn sàng, thử lại sau 2 giây', 'warn');
      const dms = getDmsAccountingData();
      const activeKeys = getActiveSourceKeySet();
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(
        wb,
        window.XLSX.utils.json_to_sheet(
          dms.settledWos.map((w, i) => ({
            STT: i + 1,
            'Ngày QT': fmtDate(w.date),
            'Số WO': w.woNumber,
            'Biển số': w.plate,
            VIN: w.vin,
            CVDV: w.cvdv,
            'Phân loại': w.category,
            'Tiền PT': w.partsAmount,
            'Tiền Công': w.laborAmount,
            'DT chưa VAT': w.netAmount,
            'Tổng gồm VAT': w.grossAmount,
            'Sổ Cái': activeKeys.has(`dms_wo:${w.woNumber}`) ? 'Đã ghi sổ' : 'Chưa ghi sổ',
          }))
        ),
        'WO_QuyetToan_DMS'
      );
      window.XLSX.utils.book_append_sheet(
        wb,
        window.XLSX.utils.json_to_sheet(
          dms.wcsSubmissions.map((x, i) => ({
            STT: i + 1,
            'Ngày lập': fmtDate(x.date),
            'Mã WCS': x.wcsNumber,
            Kỳ: x.period,
            'Số YC': x.claimCount,
            'Tổng đề xuất': x.totalAmount,
            'Tiền duyệt': x.approvedAmount,
            'Trạng thái DMS': x.statusLabel,
            'Sổ Cái': activeKeys.has(`dms_wcs:${x.wcsNumber}`) ? 'Đã ghi 1311' : 'Chưa ghi',
          }))
        ),
        'BangKe_WCS'
      );
      window.XLSX.utils.book_append_sheet(
        wb,
        window.XLSX.utils.json_to_sheet(
          dms.purchaseOrders.map((x, i) => ({
            STT: i + 1,
            Ngày: fmtDate(x.date),
            'Số PO': x.poNumber,
            Loại: x.orderTypeLabel || x.orderType,
            'Biển số / WO': x.plate || x.workOrderNumber,
            'Phụ tùng': x.partSummary,
            'Giá trị PO': x.totalAmount,
            'Trạng thái': x.statusLabel,
            'Sổ Cái': activeKeys.has(`dms_po:${x.poNumber}`) ? 'Đã nhập 156' : 'Chưa ghi',
          }))
        ),
        'DonMua_PO_DMS'
      );
      window.XLSX.writeFile(wb, `S42001_DoiSoat_DMS_KeToan_${todayStr()}.xlsx`);
      notify('✅ Đã xuất Excel Đối soát DMS Kế toán (3 sheets)!');
    },

    exportFullExcel() {
      if (typeof window.XLSX === 'undefined') return notify('⚠️ Thư viện Excel chưa sẵn sàng, thử lại sau 2 giây', 'warn');
      const ym = activeFilterMonth();
      const wb = window.XLSX.utils.book_new();

      // Sheet 1: Nhật ký chung
      const jRows = [];
      KT3S.entries
        .filter((e) => matchesMonth(e.date, ym))
        .forEach((e) => {
          (e.lines || []).forEach((ln) => {
            jRows.push({
              Ngày: fmtDate(e.date),
              'Số CT': e.docNo,
              Loại: e.docType,
              'Đối tượng': e.partner,
              'Diễn giải': e.memo,
              'Số HĐ': e.invoiceNo,
              'Tài khoản': ln.account,
              'Tên TK': COA_MAP[ln.account]?.name || '',
              'Phát sinh Nợ': ln.debit || 0,
              'Phát sinh Có': ln.credit || 0,
              'Người lập': e.createdBy,
            });
          });
        });
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(jRows), 'NhatKyChung');

      // Sheet 2: Cân đối phát sinh TT99
      const tbRows = getTrialBalance(ym)
        .filter((a) => a.openD || a.openC || a.periodD || a.periodC)
        .map((a) => ({
          'Số TK': a.code,
          'Tên TK (TT99)': a.name,
          'Đầu kỳ Nợ': a.openD,
          'Đầu kỳ Có': a.openC,
          'Phát sinh Nợ': a.periodD,
          'Phát sinh Có': a.periodC,
          'Cuối kỳ Nợ': a.endD,
          'Cuối kỳ Có': a.endC,
        }));
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(tbRows), 'CanDoiPhatSinh_TT99');

      // Sheet 3: P&L XDV
      const pnl = computePnL(ym);
      const pnlRows = [
        { 'Chỉ tiêu': 'Doanh thu Bảo hành VF (51131)', 'Số tiền': pnl.dtBH },
        { 'Chỉ tiêu': 'Doanh thu Sửa chữa & Bảo dưỡng (51132)', 'Số tiền': pnl.dtSC },
        { 'Chỉ tiêu': 'Doanh thu Đồng sơn & Bảo hiểm (51133)', 'Số tiền': pnl.dtDS },
        { 'Chỉ tiêu': 'Doanh thu Cứu hộ RSA (51134)', 'Số tiền': pnl.dtRSA },
        { 'Chỉ tiêu': 'Doanh thu Phụ kiện & Khác (5111)', 'Số tiền': pnl.dtKhac },
        { 'Chỉ tiêu': 'TỔNG DOANH THU THUẦN', 'Số tiền': pnl.totalRevLedger },
        { 'Chỉ tiêu': 'Giá vốn Phụ tùng & Vật tư (6321)', 'Số tiền': pnl.gvPT },
        { 'Chỉ tiêu': 'Giá vốn Gia công thuê ngoài (6322)', 'Số tiền': pnl.gvTN },
        { 'Chỉ tiêu': 'Chi phí ĐVCH cứu hộ (6323)', 'Số tiền': pnl.gvRSA },
        { 'Chỉ tiêu': 'LỢI NHUẬN GỘP', 'Số tiền': pnl.grossProfit },
        { 'Chỉ tiêu': 'Chi phí bán hàng & CKTGSC (641)', 'Số tiền': pnl.cpBH },
        { 'Chỉ tiêu': 'Chi phí quản lý xưởng (642)', 'Số tiền': pnl.cpQL },
        { 'Chỉ tiêu': 'LỢI NHUẬN RÒNG TRƯỚC THUẾ', 'Số tiền': pnl.netProfit },
      ];
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(pnlRows), 'BaoCao_PnL_XDV');

      // Sheet 4: Công nợ tổng hợp
      const arAp = computeLiveArAp();
      const cnRows = [
        ...arAp.arRows.map((r) => ({ Loại: 'Phải thu 131', 'Đối tượng': r.partner, 'Nhóm TK': r.category, 'Tổng nợ': r.total, 'Quá 30 ngày': r.bOver30 })),
        ...arAp.apRows.map((r) => ({ Loại: 'Phải trả 331', 'Đối tượng': r.partner, 'Nhóm TK': r.category, 'Tổng nợ': r.total, 'Quá 30 ngày': r.bOver30 })),
      ];
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(cnRows), 'CongNo_131_331');

      // Sheet 5: Đối soát WO DMS
      const dms = getDmsAccountingData();
      const activeKeys = getActiveSourceKeySet();
      const dmsRows = dms.settledWos
        .filter((w) => !ym || !w.date || matchesMonth(w.date, ym))
        .map((w, i) => ({
          STT: i + 1,
          'Ngày QT': fmtDate(w.date),
          'Số WO': w.woNumber,
          'Biển số': w.plate,
          CVDV: w.cvdv,
          Loại: w.category,
          'DT chưa VAT': w.netAmount,
          'Tổng gồm VAT': w.grossAmount,
          'Sổ Cái': activeKeys.has(`dms_wo:${w.woNumber}`) ? 'Đã ghi sổ' : 'Chưa ghi sổ',
        }));
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(dmsRows), 'DoiSoat_DMS');

      window.XLSX.writeFile(wb, `S42001_KeToan_XDV_${ym || todayStr()}.xlsx`);
      notify('✅ Đã xuất Excel Sổ Kế Toán XDV (5 sheets)!');
    },

    // API nội bộ để test tự động kiểm tra 4 bất biến & đồng bộ DMS
    _kernel: {
      CHART_OF_ACCOUNTS,
      buildJournalLines,
      postEntry,
      stornoEntry,
      autoPostFromAppDb,
      getDmsAccountingData,
      postDmsWoRecord,
      postAllDmsWosKernel,
      postDmsWcsRecord,
      postDmsPoRecord,
      getTrialBalance,
      computeLiveArAp,
      computeSelfChecks,
      computePnL,
      isPeriodLocked,
      state: KT3S,
    },
  };
})();
