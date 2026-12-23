/* ==========================================================================
   HÓA ĐƠN ĐIỆN TỬ VNPT-INVOICE (Tối ưu cho USB Token + API ImportInv)
   Tích hợp trực tiếp vào mục Kế toán — App Quản trị XDV VinFast 3S (S42001)
   Luồng chuẩn USB Token:
   1. Bấm "🧾 Xuất HĐ" ngay từ WO DMS / Bảng kê WCS / Bảo hiểm Đồng sơn
   2. Tự tra cứu MST (VietQR API), tách dòng PT + Nhân công + VAT 8%/10% + Bằng chữ
   3. Đẩy HĐ Nháp sang VNPT-Invoice qua API ImportInv (qua GAS Proxy) HOẶC xuất
      file Excel/XML chuẩn VNPT → Kế toán cắm USB Token trên cổng VNPT ký phát hành
   4. Nhập Số HĐ đã ký → tự gắn vào Sổ Cái + Bảng kê VAT 3331 + cập nhật Bảo hiểm
   ========================================================================== */
(function () {
  'use strict';

  const VNPT_STORAGE_KEY = 's42001_vnpt_invoices_v1';

  const DEFAULT_CONFIG = {
    sellerName: 'CÔNG TY TNHH Ô TÔ HUY TIẾN DŨNG — CN VINFAST SA ĐÉC (S42001)',
    sellerTaxCode: '',
    sellerAddress: 'Số 48 Quốc lộ 80, TP. Sa Đéc, Tỉnh Đồng Tháp',
    portalUrl: '', // VD: https://140xxxxxxx-admin.vnpt-invoice.com.vn
    lookupUrl: 'https://portaltool-miennam.vnpt-invoice.com.vn/',
    pattern: '1', // Mẫu số TT78/NĐ123 (thường là 1)
    serial: '1C26THT', // Ký hiệu hóa đơn (VD: 1C26THT)
    defaultVat: 8,
    gasProxyUrl: '', // URL Web App Google Apps Script chuyển tiếp SOAP ImportInv (tùy chọn)
    gasSecretKey: '', // Khóa bí mật gọi GAS Proxy (lưu local máy kế toán)
  };

  // Danh bạ đối tác thường xuyên của XDV VinFast 3S (chọn nhanh 1 chạm)
  const PARTNER_PRESETS = [
    { key: 'KHACHLE', label: 'Khách lẻ (không lấy MST)', taxCode: '', name: 'Khách hàng không lấy hóa đơn / Khách lẻ', buyer: 'Khách lẻ', address: 'Đồng Tháp', payment: 'TM/CK' },
    { key: 'VINFAST', label: 'VinFast Việt Nam (Bảo hành / Cứu hộ)', taxCode: '0108926276', name: 'CÔNG TY CỔ PHẦN SẢN XUẤT VÀ KINH DOANH VINFAST', buyer: '', address: 'Khu kinh tế Đình Vũ - Cát Hải, Đảo Cát Hải, Huyện Cát Hải, TP. Hải Phòng', payment: 'CK' },
    { key: 'VF_TM', label: 'VinFast Trading (Kinh doanh TM & DV)', taxCode: '0109675021', name: 'CÔNG TY TNHH KINH DOANH THƯƠNG MẠI VÀ DỊCH VỤ VINFAST', buyer: '', address: 'Số 7, Đường Bằng Lăng 1, Khu đô thị Vinhomes Riverside, Phường Việt Hưng, Quận Long Biên, TP. Hà Nội', payment: 'CK' },
    { key: 'PVI', label: 'Bảo hiểm PVI', taxCode: '0105402531', name: 'TỔNG CÔNG TY BẢO HIỂM PVI', buyer: '', address: 'Tòa nhà PVI Tower, Số 1 Phạm Văn Bạch, Cầu Giấy, Hà Nội', payment: 'CK' },
    { key: 'BAOVIET', label: 'Bảo hiểm Bảo Việt', taxCode: '0101527385', name: 'TỔNG CÔNG TY BẢO HIỂM BẢO VIỆT', buyer: '', address: 'Số 7 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', payment: 'CK' },
    { key: 'PTI', label: 'Bảo hiểm Bưu Điện (PTI)', taxCode: '0100774631', name: 'TỔNG CÔNG TY CỔ PHẦN BẢO HIỂM BƯU ĐIỆN', buyer: '', address: 'Tầng 8, Tòa nhà Harec, 4A Láng Hạ, Ba Đình, Hà Nội', payment: 'CK' },
    { key: 'MIC', label: 'Bảo hiểm Quân Đội (MIC)', taxCode: '0102385623', name: 'TỔNG CÔNG TY CỔ PHẦN BẢO HIỂM QUÂN ĐỘI', buyer: '', address: 'Tầng 15, Tòa nhà MIPEC, 229 Tây Sơn, Đống Đa, Hà Nội', payment: 'CK' },
    { key: 'BIC', label: 'Bảo hiểm BIDV (BIC)', taxCode: '0101909033', name: 'TỔNG CÔNG TY CỔ PHẦN BẢO HIỂM NGÂN HÀNG ĐẦU TƯ VÀ PHÁT TRIỂN VIỆT NAM', buyer: '', address: 'Tầng 11, Tòa nhà 263 Cầu Giấy, Hà Nội', payment: 'CK' },
    { key: 'PJICO', label: 'Bảo hiểm Petrolimex (PJICO)', taxCode: '0100110768', name: 'TỔNG CÔNG TY CỔ PHẦN BẢO HIỂM PETROLIMEX', buyer: '', address: 'Tầng 21-22, Tòa nhà MIPEC, 229 Tây Sơn, Đống Đa, Hà Nội', payment: 'CK' },
  ];

  function loadStore() {
    try {
      const raw = localStorage.getItem(VNPT_STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) || {};
    } catch (_) {
      return {};
    }
  }

  const saved = loadStore();
  const ST = {
    config: Object.assign({}, DEFAULT_CONFIG, saved.config || {}),
    invoices: Array.isArray(saved.invoices) ? saved.invoices : [],
    selectedIds: new Set(),
    filterStatus: 'ALL', // ALL | DRAFT | PUSHED_VNPT | ISSUED
    search: '',
    // Draft đang mở trên modal
    draft: null,
  };

  function persist() {
    try {
      localStorage.setItem(
        VNPT_STORAGE_KEY,
        JSON.stringify({
          config: ST.config,
          invoices: ST.invoices,
        })
      );
    } catch (_) {
      // ignore storage quota errors
    }
  }

  // ============================================================
  // HELPERS + ĐỌC SỐ TIỀN BẰNG CHỮ CHUẨN KẾ TOÁN VIỆT NAM
  // ============================================================
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function xmlEsc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function jsStr(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;')
      .replace(/\r?\n/g, ' ');
  }

  function vnd(n) {
    const v = Math.round(Number(n) || 0);
    return v.toLocaleString('vi-VN') + 'đ';
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function fmtDate(d) {
    if (!d) return '—';
    const s = String(d).slice(0, 10);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
  }

  function notify(msg, type) {
    if (typeof window.toast === 'function') window.toast(msg, type || 'ok');
    else alert(msg);
  }

  function canWriteKt() {
    if (typeof window.canEdit === 'function') return window.canEdit('kt');
    return true;
  }

  function numberToVietnameseWords(amount) {
    const n = Math.round(Math.abs(Number(amount) || 0));
    if (n === 0) return 'Không đồng.';
    const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    const scales = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

    const readTriple = (num, showZeroHundred) => {
      const tr = Math.floor(num / 100);
      const ch = Math.floor((num % 100) / 10);
      const dv = num % 10;
      let res = '';
      if (tr > 0 || showZeroHundred) {
        res += digits[tr] + ' trăm';
      }
      if (ch === 0 && dv > 0 && (tr > 0 || showZeroHundred)) {
        res += ' lẻ ' + digits[dv];
      } else if (ch === 1) {
        res += (res ? ' ' : '') + 'mười';
        if (dv === 5) res += ' lăm';
        else if (dv > 0) res += ' ' + digits[dv];
      } else if (ch > 1) {
        res += (res ? ' ' : '') + digits[ch] + ' mươi';
        if (dv === 1) res += ' mốt';
        else if (dv === 4) res += ' tư';
        else if (dv === 5) res += ' lăm';
        else if (dv > 0) res += ' ' + digits[dv];
      } else if (dv > 0) {
        res += (res ? ' ' : '') + digits[dv];
      }
      return res.trim();
    };

    const groups = [];
    let rem = n;
    while (rem > 0) {
      groups.push(rem % 1000);
      rem = Math.floor(rem / 1000);
    }

    const parts = [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const g = groups[i];
      if (g === 0) continue;
      const showZero = i < groups.length - 1;
      const txt = readTriple(g, showZero);
      if (txt) parts.push(txt + (scales[i] ? ' ' + scales[i] : ''));
    }

    const full = (Number(amount) < 0 ? 'Âm ' : '') + parts.join(' ').replace(/\s+/g, ' ').trim();
    return full.charAt(0).toUpperCase() + full.slice(1) + ' đồng chẵn.';
  }

  function sanitizeFkey(raw) {
    return String(raw || ('S42001_' + Date.now()))
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '_')
      .slice(0, 48);
  }

  function sanitizeCusCode(raw) {
    const cleaned = String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 24);
    return cleaned || 'KHACHLE';
  }

  function computeInvoiceTotals(items) {
    let totalNet = 0;
    let totalVat = 0;
    const vatRates = new Set();
    const normItems = (Array.isArray(items) ? items : []).map((it) => {
      const qty = Math.max(0, Number(it.qty) || 0);
      const price = Math.round(Number(it.price) || 0);
      const net = Math.round(qty * price);
      const rawRate = it.vatRate === 'KCT' || Number(it.vatRate) < 0 ? -1 : Number(it.vatRate);
      const rate = Number.isFinite(rawRate) ? rawRate : 8;
      const vat = rate > 0 ? Math.round((net * rate) / 100) : 0;
      const total = net + vat;
      totalNet += net;
      totalVat += vat;
      vatRates.add(rate);
      return {
        code: String(it.code || '').trim(),
        name: String(it.name || '').trim(),
        unit: String(it.unit || 'Lần').trim(),
        qty,
        price,
        net,
        vatRate: rate,
        vat,
        total,
      };
    });
    const grandTotal = totalNet + totalVat;
    const singleVatRate = vatRates.size === 1 ? [...vatRates][0] : -2; // -2: nhiều thuế suất
    return {
      items: normItems,
      totalNet,
      totalVat,
      grandTotal,
      singleVatRate,
      amountInWords: numberToVietnameseWords(grandTotal),
    };
  }

  // ============================================================
  // TẠO XML CHUẨN VNPT-INVOICE (ImportInv / TT78-NĐ123)
  // ============================================================
  function buildVnptXml(invoiceList) {
    const list = Array.isArray(invoiceList) ? invoiceList : [invoiceList];
    const invBlocks = list.map((inv) => {
      const calc = computeInvoiceTotals(inv.items);
      const fkey = sanitizeFkey(inv.fkey || inv.id);
      const cusCode = sanitizeCusCode(inv.cusCode || inv.cusTaxCode || inv.plate || 'KHACHLE');
      const prodXml = calc.items
        .map(
          (p, idx) => `
      <Product>
        <Code>${xmlEsc(p.code || 'DV' + (idx + 1))}</Code>
        <ProdName>${xmlEsc(p.name)}</ProdName>
        <ProdUnit>${xmlEsc(p.unit)}</ProdUnit>
        <ProdQuantity>${p.qty}</ProdQuantity>
        <ProdPrice>${p.price}</ProdPrice>
        <Total>${p.net}</Total>
        <VATRate>${p.vatRate}</VATRate>
        <VATAmount>${p.vat}</VATAmount>
        <Amount>${p.total}</Amount>
      </Product>`
        )
        .join('');

      return `
  <Inv>
    <key>${xmlEsc(fkey)}</key>
    <Invoice>
      <CusCode>${xmlEsc(cusCode)}</CusCode>
      <CusName>${xmlEsc(inv.cusName || inv.buyer || 'Khách lẻ')}</CusName>
      <Buyer>${xmlEsc(inv.buyer || '')}</Buyer>
      <CusAddress>${xmlEsc(inv.cusAddress || '')}</CusAddress>
      <CusPhone>${xmlEsc(inv.cusPhone || '')}</CusPhone>
      <CusTaxCode>${xmlEsc(inv.cusTaxCode || '')}</CusTaxCode>
      <EmailDeliver>${xmlEsc(inv.cusEmail || '')}</EmailDeliver>
      <PaymentMethod>${xmlEsc(inv.paymentMethod || 'TM/CK')}</PaymentMethod>
      <KindOfService>${xmlEsc(inv.note || (inv.woNumber ? `LSC ${inv.woNumber} - ${inv.plate || ''}` : 'Dịch vụ sửa chữa ô tô VinFast'))}</KindOfService>
      <ArisingDate>${xmlEsc(fmtDate(inv.date || todayStr()))}</ArisingDate>
      <Products>${prodXml}
      </Products>
      <Total>${calc.totalNet}</Total>
      <VATRate>${calc.singleVatRate >= -1 ? calc.singleVatRate : 8}</VATRate>
      <VATAmount>${calc.totalVat}</VATAmount>
      <Amount>${calc.grandTotal}</Amount>
      <AmountInWords>${xmlEsc(calc.amountInWords)}</AmountInWords>
      <Extra>${xmlEsc(inv.woNumber ? `WO:${inv.woNumber}|BS:${inv.plate || ''}|VIN:${inv.vin || ''}` : '')}</Extra>
    </Invoice>
  </Inv>`;
    });

    return `<Invoices>${invBlocks.join('\n')}\n</Invoices>`;
  }

  // ============================================================
  // TẠO FILE EXCEL CHUẨN IMPORT VNPT-INVOICE (HỖ TRỢ HÀNG LOẠT)
  // ============================================================
  function buildVnptExcelRows(invoiceList) {
    const list = Array.isArray(invoiceList) ? invoiceList : [invoiceList];
    const rows = [];
    list.forEach((inv, invIdx) => {
      const calc = computeInvoiceTotals(inv.items);
      const cusCode = sanitizeCusCode(inv.cusCode || inv.cusTaxCode || inv.plate || 'KHACHLE');
      const fkey = sanitizeFkey(inv.fkey || inv.id);
      calc.items.forEach((p, lineIdx) => {
        const isFirst = lineIdx === 0;
        rows.push({
          'STT Hóa đơn': invIdx + 1,
          'Mã tra cứu / Fkey': fkey,
          'Ngày lập': fmtDate(inv.date || todayStr()),
          'Mã khách hàng': cusCode,
          'Tên đơn vị (Khách hàng)': inv.cusName || inv.buyer || 'Khách lẻ',
          'Họ tên người mua': inv.buyer || '',
          'Mã số thuế': inv.cusTaxCode || '',
          'Địa chỉ': inv.cusAddress || '',
          Email: inv.cusEmail || '',
          'SĐT': inv.cusPhone || '',
          'Hình thức TT': inv.paymentMethod || 'TM/CK',
          'Biển số / WO': [inv.plate, inv.woNumber].filter(Boolean).join(' · '),
          'Mã hàng hóa': p.code || `DV${lineIdx + 1}`,
          'Tên hàng hóa, dịch vụ': p.name,
          'ĐVT': p.unit,
          'Số lượng': p.qty,
          'Đơn giá': p.price,
          'Thành tiền chưa thuế': p.net,
          'Thuế suất (%)': p.vatRate === -1 ? 'KCT' : p.vatRate,
          'Tiền thuế GTGT': p.vat,
          'Tổng cộng dòng': p.total,
          'Tổng tiền thanh toán HĐ': isFirst ? calc.grandTotal : '',
          'Số tiền bằng chữ': isFirst ? calc.amountInWords : '',
        });
      });
    });
    return rows;
  }

  // ============================================================
  // TÌM HÓA ĐƠN THEO NGUỒN (WO / WCS / BH)
  // ============================================================
  function findInvoiceBySource(sourceKey) {
    if (!sourceKey) return null;
    return ST.invoices.find((x) => x.sourceKey === sourceKey) || null;
  }

  function getStatusBadge(inv) {
    if (!inv) return '';
    if (inv.status === 'ISSUED') {
      return `<span class="badge badge-green" title="Đã ký phát hành trên VNPT-Invoice">✅ HĐ ${esc(inv.vnptInvNo || 'Đã ký')}</span>`;
    }
    if (inv.status === 'PUSHED_VNPT') {
      return `<span class="badge badge-blue" title="Đã đẩy lên mục Chờ phát hành của VNPT — cắm USB Token để ký">🚀 Chờ ký USB Token</span>`;
    }
    return `<span class="badge badge-yellow" title="Đã lưu nháp trên App — xuất Excel/XML hoặc đẩy API sang VNPT">📝 HĐ Nháp</span>`;
  }

  // ============================================================
  // ĐỒNG BỘ SỐ HÓA ĐƠN ĐÃ KÝ NGƯỢC VỀ SỔ CÁI KT3S & BẢO HIỂM
  // ============================================================
  function syncIssuedToLedgerAndApp(inv) {
    if (!inv || !inv.vnptInvNo) return;
    const fullNo = [inv.vnptSerial || ST.config.serial, inv.vnptInvNo].filter(Boolean).join('-');
    const issueDate = inv.issuedDate || inv.date || todayStr();

    // 1. Gắn số HĐ vào Sổ Cái (KT3S) nếu đã hạch toán bút toán tương ứng
    if (window.KT3SApp && typeof window.KT3SApp.attachInvoiceMeta === 'function') {
      if (inv.sourceKey) {
        window.KT3SApp.attachInvoiceMeta(inv.sourceKey, fullNo, issueDate);
      }
    }

    // 2. Nếu nguồn từ Bảo hiểm Đồng sơn (DB.bh), tự động chuyển trạng thái KT Bảo hiểm → "Đã xuất hoá đơn"
    if (inv.sourceType === 'bh' && inv.sourceId && window.DB && window.DB.ktbh) {
      const prev = window.DB.ktbh[inv.sourceId] || {};
      const next = Object.assign({}, prev, {
        tt: prev.tt === 'tien-da-ve' ? 'tien-da-ve' : 'da-xuat-hd',
        ngayXuatHD: issueDate,
        ghichu: [prev.ghichu, `VNPT HĐ ${fullNo}`].filter((x, i, a) => x && a.indexOf(x) === i).join(' · '),
      });
      window.DB.ktbh[inv.sourceId] = next;
      if (typeof window._syncRecord === 'function') {
        try {
          window._syncRecord('ktbh', Object.assign({ id: inv.sourceId }, next));
        } catch (_) {}
      }
      if (typeof window.renderKT === 'function') window.renderKT();
    }
  }

  // ============================================================
  // RENDER SUB-VIEW: 🧾 HÓA ĐƠN VNPT (BÊN TRONG #pane-kt)
  // ============================================================
  function renderHoaDonVnpt() {
    const root = document.getElementById('kt-view-hoadon');
    const badgeEl = document.getElementById('tab-cnt-kt-hoadon');
    const pendingCnt = ST.invoices.filter((x) => x.status !== 'ISSUED').length;
    if (badgeEl) badgeEl.textContent = pendingCnt > 0 ? ` (${pendingCnt})` : '';
    if (!root) return;

    const q = ST.search.toLowerCase().trim();
    const list = ST.invoices
      .filter((inv) => {
        if (ST.filterStatus !== 'ALL' && inv.status !== ST.filterStatus) return false;
        if (q) {
          const hay = `${inv.fkey} ${inv.woNumber || ''} ${inv.plate || ''} ${inv.cusName || ''} ${inv.cusTaxCode || ''} ${inv.vnptInvNo || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice()
      .reverse();

    const cntDraft = ST.invoices.filter((x) => x.status === 'DRAFT').length;
    const cntPushed = ST.invoices.filter((x) => x.status === 'PUSHED_VNPT').length;
    const cntIssued = ST.invoices.filter((x) => x.status === 'ISSUED').length;
    const totalAmt = ST.invoices.reduce((s, x) => s + computeInvoiceTotals(x.items).grandTotal, 0);
    const hasProxy = Boolean(ST.config.gasProxyUrl);
    const portalUrl = ST.config.portalUrl || 'https://vnpt-invoice.com.vn/';

    root.innerHTML = `
      <div class="kt3s-wrap">
        <div class="kt3s-banner">
          <div>
            <div class="kt3s-banner-title">
              <span>🧾 Hóa Đơn Điện Tử VNPT-Invoice (USB Token)</span>
              <span class="kt3s-pill-badge">${hasProxy ? '⚡ API ImportInv: Đã kết nối' : '📥 Chế độ Excel / XML Import VNPT'}</span>
              <span class="kt3s-pill-badge">Ký hiệu: ${esc(ST.config.serial || 'Chưa cấu hình')}</span>
            </div>
            <div class="kt3s-banner-sub">
              Quy trình tối ưu USB Token: Lập nháp 1 chạm từ WO DMS / Bảo hiểm (tự tra MST + tách PT/Công) → Đẩy sang VNPT (API hoặc Excel) → Cắm USB Token trên cổng VNPT ký phát hành hàng loạt → Ghi số HĐ vào Sổ Cái &amp; VAT 3331.
            </div>
          </div>
          <div class="kt3s-banner-actions">
            ${canWriteKt() ? `<button class="kt3s-btn-white solid" onclick="window.VNPTInvApp.openComposer()">＋ Lập Hóa Đơn VNPT</button>` : ''}
            <button class="kt3s-btn-white" onclick="window.VNPTInvApp.exportBatchExcel()">📥 Xuất Excel VNPT (${ST.selectedIds.size || list.length})</button>
            <button class="kt3s-btn-white" onclick="window.VNPTInvApp.openPortal()">🌐 Mở cổng VNPT ký USB Token</button>
            <button class="kt3s-btn-white" onclick="window.VNPTInvApp.openConfigModal()">⚙️ Cấu hình VNPT</button>
          </div>
        </div>

        <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0">
          <div class="kpi yellow"><div class="kpi-label">📝 HĐ Nháp trên App</div><div class="kpi-val">${cntDraft}</div><div class="kpi-sub">Sẵn sàng xuất Excel / đẩy API</div></div>
          <div class="kpi blue"><div class="kpi-label">🚀 Đã đẩy VNPT (Chờ ký)</div><div class="kpi-val">${cntPushed}</div><div class="kpi-sub">Cắm USB Token ký phát hành</div></div>
          <div class="kpi green"><div class="kpi-label">✅ Đã phát hành (Có số HĐ)</div><div class="kpi-val">${cntIssued}</div><div class="kpi-sub">Đã tự gắn vào Bảng kê VAT 3331</div></div>
          <div class="kpi purple"><div class="kpi-label">💰 Tổng giá trị hóa đơn</div><div class="kpi-val" style="font-size:17px">${vnd(totalAmt)}</div><div class="kpi-sub">${ST.invoices.length} hóa đơn đã lập</div></div>
        </div>

        <div class="card-hdr" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;flex-wrap:wrap;gap:8px">
          <div class="kt3s-subtabs">
            ${[
              ['ALL', `Tất cả (${ST.invoices.length})`],
              ['DRAFT', `📝 Nháp (${cntDraft})`],
              ['PUSHED_VNPT', `🚀 Chờ ký Token (${cntPushed})`],
              ['ISSUED', `✅ Đã phát hành (${cntIssued})`],
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="kt3s-subtab ${ST.filterStatus === k ? 'active' : ''}" onclick="window.VNPTInvApp.setFilter('${k}')">${lbl}</button>`
              )
              .join('')}
          </div>
          <input class="fi btn-sm" style="width:210px" placeholder="🔍 Tìm WO, biển số, MST, số HĐ..." value="${esc(ST.search)}" oninput="window.VNPTInvApp.setSearch(this.value)">
          ${
            hasProxy && canWriteKt() && cntDraft > 0
              ? `<button class="btn btn-primary btn-sm" onclick="window.VNPTInvApp.pushBatchToVnpt()">🚀 Đẩy ${ST.selectedIds.size || cntDraft} HĐ sang VNPT (API)</button>`
              : ''
          }
          <button class="btn btn-ghost btn-sm" onclick="window.VNPTInvApp.exportBatchXml()">📄 Tải XML VNPT</button>
        </div>

        <div class="card">
          <div class="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th style="width:32px"><input type="checkbox" onchange="window.VNPTInvApp.toggleSelectAll(this.checked)"></th>
                  <th>Ngày lập</th><th>Nguồn / WO · Biển số</th><th>Khách hàng &amp; MST</th>
                  <th class="kt3s-num">Trước thuế</th><th class="kt3s-num">VAT</th><th class="kt3s-num">Tổng thanh toán</th>
                  <th>Trạng thái VNPT</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${
                  list.length
                    ? list
                        .map((inv) => {
                          const c = computeInvoiceTotals(inv.items);
                          const checked = ST.selectedIds.has(inv.id) ? 'checked' : '';
                          return `
                            <tr>
                              <td><input type="checkbox" ${checked} onchange="window.VNPTInvApp.toggleSelect('${jsStr(inv.id)}',this.checked)"></td>
                              <td class="mono fs11">${fmtDate(inv.date)}</td>
                              <td>
                                <div class="mono fw7">${esc(inv.woNumber || inv.fkey)}</div>
                                <div class="fs10 fc-muted">${esc([inv.plate, inv.sourceType === 'bh' ? 'Bảo hiểm ĐS' : inv.sourceType === 'dms_wcs' ? 'WCS Bảo hành' : 'XDV'].filter(Boolean).join(' · '))}</div>
                              </td>
                              <td>
                                <div class="fw7 fs11">${esc(inv.cusName || inv.buyer || 'Khách lẻ')}</div>
                                <div class="mono fs10 fc-muted">${inv.cusTaxCode ? `MST: ${esc(inv.cusTaxCode)}` : 'Khách lẻ không MST'}${inv.vnptInvNo ? ` · <b>HĐ ${esc(inv.vnptSerial || '')}-${esc(inv.vnptInvNo)}</b>` : ''}</div>
                              </td>
                              <td class="kt3s-num fs11">${vnd(c.totalNet)}</td>
                              <td class="kt3s-num fs11">${vnd(c.totalVat)}</td>
                              <td class="kt3s-num fw7" style="color:var(--vf)">${vnd(c.grandTotal)}</td>
                              <td>${getStatusBadge(inv)}</td>
                              <td>
                                <div style="display:flex;gap:4px;flex-wrap:wrap">
                                  <button class="btn btn-ghost btn-xs" onclick="window.VNPTInvApp.openComposer('${jsStr(inv.id)}')" title="Xem / sửa chi tiết hóa đơn">✏️</button>
                                  ${
                                    canWriteKt() && inv.status !== 'ISSUED'
                                      ? `<button class="btn btn-ok btn-xs" onclick="window.VNPTInvApp.openMarkIssuedModal('${jsStr(inv.id)}')" title="Nhập Số HĐ sau khi đã ký USB Token trên VNPT">✅ Nhập Số HĐ</button>`
                                      : ''
                                  }
                                  <button class="btn btn-ghost btn-xs" onclick="window.VNPTInvApp.printPreviewById('${jsStr(inv.id)}')" title="In phiếu xem trước A4">🖨️</button>
                                  <button class="btn btn-ghost btn-xs" onclick="window.VNPTInvApp.exportSingleExcel('${jsStr(inv.id)}')" title="Tải file Excel nhập vào VNPT">📥</button>
                                  ${
                                    canWriteKt() && inv.status !== 'ISSUED'
                                      ? `<button class="btn btn-ghost btn-xs" onclick="window.VNPTInvApp.deleteDraft('${jsStr(inv.id)}')" title="Xóa hóa đơn nháp">🗑️</button>`
                                      : ''
                                  }
                                </div>
                              </td>
                            </tr>`;
                        })
                        .join('')
                    : `<tr><td colspan="9" style="text-align:center;padding:30px;color:var(--muted)">
                        🧾 Chưa có hóa đơn VNPT nào. Kế toán hãy vào tab <b>🔄 Đối Soát DMS</b> hoặc <b>Thanh toán Bảo Hiểm</b> và bấm nút <b>🧾 Xuất HĐ</b> trên bất kỳ hồ sơ nào, hoặc bấm <b>＋ Lập Hóa Đơn VNPT</b> ở góc trên!
                      </td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" style="padding:12px 14px;background:var(--surface2)">
          <div style="font-weight:700;font-size:12.5px;margin-bottom:6px">📌 Hướng dẫn nhanh xuất Hóa đơn VNPT bằng USB Token (3 bước · 30 giây):</div>
          <div class="fs11 fc-muted" style="line-height:1.65">
            <b>Bước 1:</b> Ở tab <b>🔄 Đối Soát DMS</b> (hoặc <b>Thanh toán Bảo Hiểm</b>), bấm <b>🧾 Xuất HĐ</b> → nhập MST bấm <b>🔍 Tra MST</b> để tự điền Tên công ty &amp; Địa chỉ → kiểm tra dòng Phụ tùng/Công.<br>
            <b>Bước 2:</b> Bấm <b>📥 Lưu &amp; Xuất Excel VNPT</b> (dùng ngay không cần API) <i>hoặc</i> <b>🚀 Đẩy HĐ Nháp sang VNPT</b> (nếu đã dán mã GAS Proxy ở mục ⚙️ Cấu hình VNPT).<br>
            <b>Bước 3:</b> Mở <a href="${esc(portalUrl)}" target="_blank" rel="noopener">cổng VNPT-Invoice</a>, nhập file Excel (hoặc vào mục <i>Hóa đơn mới tạo lập</i>) → cắm <b>USB Token</b> chọn tất cả bấm <b>Phát hành</b> → quay lại đây bấm <b>✅ Nhập Số HĐ</b> để tự ghi vào Sổ cái &amp; Bảng kê VAT 3331.
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // MODAL 1: LẬP / SỬA HÓA ĐƠN VNPT
  // ============================================================
  function ensureComposerModal() {
    if (document.getElementById('modal-vnpt-composer')) return;
    const el = document.createElement('div');
    el.className = 'overlay';
    el.id = 'modal-vnpt-composer';
    el.innerHTML = `
      <div class="modal modal-lg" style="max-width:920px">
        <div class="modal-hdr">
          <span class="modal-title" id="vnpt-c-title">🧾 Lập Hóa Đơn Điện Tử VNPT-Invoice</span>
          <span class="modal-close" onclick="closeModal('modal-vnpt-composer')">✕</span>
        </div>
        <div class="modal-body" id="vnpt-c-body"></div>
        <div class="modal-footer" style="flex-wrap:wrap;gap:6px">
          <button class="btn btn-ghost" onclick="closeModal('modal-vnpt-composer')">Đóng</button>
          <button class="btn btn-ghost" onclick="window.VNPTInvApp.saveAndPrint()">🖨️ In Xem Trước A4</button>
          <button class="btn btn-ghost" onclick="window.VNPTInvApp.saveAndExportXml()">📄 Tải XML VNPT</button>
          <button class="btn btn-primary" onclick="window.VNPTInvApp.saveAndExportExcel()">📥 Lưu &amp; Xuất Excel VNPT</button>
          <button class="btn btn-ok" id="vnpt-btn-push-api" onclick="window.VNPTInvApp.saveAndPushApi()">🚀 Đẩy HĐ Nháp sang VNPT (API)</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  }

  function renderComposerBody() {
    const body = document.getElementById('vnpt-c-body');
    const d = ST.draft;
    if (!body || !d) return;
    const calc = computeInvoiceTotals(d.items);

    body.innerHTML = `
      <div class="form-grid g3 mb10">
        <div class="form-group">
          <label class="form-label">Chọn nhanh đối tác XDV</label>
          <select class="fi" id="vnpt-preset" onchange="window.VNPTInvApp.applyPreset(this.value)">
            <option value="">— Chọn nhanh (VinFast / Hãng BH / Khách lẻ) —</option>
            ${PARTNER_PRESETS.map((p) => `<option value="${p.key}">${esc(p.label)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Mã số thuế (MST người mua)</label>
          <div style="display:flex;gap:6px">
            <input class="fi mono" id="vnpt-mst" value="${esc(d.cusTaxCode || '')}" placeholder="VD: 0108926276" oninput="window.VNPTInvApp.syncDraftField('cusTaxCode',this.value)">
            <button type="button" class="btn btn-primary btn-sm" id="vnpt-mst-btn" onclick="window.VNPTInvApp.lookupMst()" style="white-space:nowrap">🔍 Tra MST</button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label req">Ngày lập hóa đơn</label>
          <input type="date" class="fi" id="vnpt-date" value="${esc(d.date || todayStr())}" onchange="window.VNPTInvApp.syncDraftField('date',this.value)">
        </div>
      </div>

      <div class="form-grid g2 mb10">
        <div class="form-group">
          <label class="form-label req">Tên đơn vị / Tên khách hàng trên HĐ</label>
          <input class="fi" id="vnpt-cusname" value="${esc(d.cusName || '')}" placeholder="Tên công ty hoặc Họ tên khách hàng..." oninput="window.VNPTInvApp.syncDraftField('cusName',this.value)">
        </div>
        <div class="form-group">
          <label class="form-label">Họ tên người mua hàng (nếu xuất cho công ty)</label>
          <input class="fi" id="vnpt-buyer" value="${esc(d.buyer || '')}" placeholder="VD: Nguyễn Văn A" oninput="window.VNPTInvApp.syncDraftField('buyer',this.value)">
        </div>
      </div>

      <div class="form-grid g3 mb10">
        <div class="form-group" style="grid-column:span 2">
          <label class="form-label">Địa chỉ trên hóa đơn</label>
          <input class="fi" id="vnpt-addr" value="${esc(d.cusAddress || '')}" placeholder="Địa chỉ đăng ký kinh doanh / Địa chỉ khách hàng..." oninput="window.VNPTInvApp.syncDraftField('cusAddress',this.value)">
        </div>
        <div class="form-group">
          <label class="form-label">Hình thức thanh toán</label>
          <select class="fi" id="vnpt-pay" onchange="window.VNPTInvApp.syncDraftField('paymentMethod',this.value)">
            ${['TM/CK', 'CK', 'TM'].map((m) => `<option value="${m}" ${(d.paymentMethod || 'TM/CK') === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="form-grid g3 mb12">
        <div class="form-group">
          <label class="form-label">Email nhận HĐĐT</label>
          <input class="fi" id="vnpt-email" value="${esc(d.cusEmail || '')}" placeholder="ketoan@congty.vn" oninput="window.VNPTInvApp.syncDraftField('cusEmail',this.value)">
        </div>
        <div class="form-group">
          <label class="form-label">Số WO / Biển số tham chiếu</label>
          <input class="fi mono" id="vnpt-wo" value="${esc([d.woNumber, d.plate].filter(Boolean).join(' · '))}" readonly style="background:var(--surface2)">
        </div>
        <div class="form-group">
          <label class="form-label">Mã tra cứu nội bộ (Fkey VNPT)</label>
          <input class="fi mono" id="vnpt-fkey" value="${esc(d.fkey || '')}" oninput="window.VNPTInvApp.syncDraftField('fkey',this.value)">
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <strong class="fs12">📋 Chi tiết dòng hàng hóa, dịch vụ (tự tính thuế GTGT)</strong>
        <button type="button" class="btn btn-ghost btn-xs" onclick="window.VNPTInvApp.addLine()">＋ Thêm dòng</button>
      </div>
      <div class="tbl-wrap mb12" style="border:1px solid var(--border);border-radius:10px">
        <table>
          <thead>
            <tr>
              <th>Tên hàng hóa / dịch vụ</th>
              <th style="width:74px">ĐVT</th>
              <th style="width:66px">SL</th>
              <th style="width:128px">Đơn giá (chưa VAT)</th>
              <th style="width:82px">VAT</th>
              <th class="kt3s-num" style="width:120px">Thành tiền</th>
              <th style="width:34px"></th>
            </tr>
          </thead>
          <tbody>
            ${d.items
              .map((it, idx) => {
                const c = calc.items[idx] || { net: 0, vat: 0, total: 0 };
                return `
                  <tr>
                    <td><input class="fi btn-sm" value="${esc(it.name)}" oninput="window.VNPTInvApp.updateLine(${idx},'name',this.value)"></td>
                    <td><input class="fi btn-sm" value="${esc(it.unit)}" oninput="window.VNPTInvApp.updateLine(${idx},'unit',this.value)"></td>
                    <td><input type="number" step="0.1" min="0" class="fi btn-sm mono" value="${it.qty}" oninput="window.VNPTInvApp.updateLine(${idx},'qty',Number(this.value))"></td>
                    <td><input type="number" step="1000" min="0" class="fi btn-sm mono" value="${Math.round(Number(it.price) || 0)}" oninput="window.VNPTInvApp.updateLine(${idx},'price',Number(this.value))"></td>
                    <td>
                      <select class="fi btn-sm" onchange="window.VNPTInvApp.updateLine(${idx},'vatRate',this.value === 'KCT' ? -1 : Number(this.value))">
                        ${[
                          [8, '8%'],
                          [10, '10%'],
                          [5, '5%'],
                          [0, '0%'],
                          [-1, 'KCT'],
                        ]
                          .map(([v, lbl]) => `<option value="${v === -1 ? 'KCT' : v}" ${Number(it.vatRate) === v ? 'selected' : ''}>${lbl}</option>`)
                          .join('')}
                      </select>
                    </td>
                    <td class="kt3s-num mono fw7" id="vnpt-line-tot-${idx}">${vnd(c.total)}</td>
                    <td>${d.items.length > 1 ? `<button type="button" class="btn btn-ghost btn-xs" onclick="window.VNPTInvApp.removeLine(${idx})">✕</button>` : ''}</td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="kt3s-preview-box" id="vnpt-totals-box">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px">
          <div>
            <div class="fs11 fc-muted">Số tiền viết bằng chữ:</div>
            <div class="fw7" style="font-style:italic">${esc(calc.amountInWords)}</div>
          </div>
          <div style="text-align:right;min-width:240px">
            <div class="fs11">Cộng tiền hàng (chưa VAT): <b class="mono">${vnd(calc.totalNet)}</b></div>
            <div class="fs11">Tiền thuế GTGT: <b class="mono">${vnd(calc.totalVat)}</b></div>
            <div style="font-size:15px;color:var(--vf);font-weight:800;margin-top:2px">Tổng thanh toán: <span class="mono">${vnd(calc.grandTotal)}</span></div>
          </div>
        </div>
      </div>
    `;

    const apiBtn = document.getElementById('vnpt-btn-push-api');
    if (apiBtn) {
      apiBtn.title = ST.config.gasProxyUrl
        ? 'Đẩy trực tiếp hóa đơn nháp sang mục Chờ phát hành của VNPT-Invoice'
        : 'Cần cấu hình Google Apps Script Proxy trong nút ⚙️ Cấu hình VNPT (hoặc dùng nút Lưu & Xuất Excel VNPT ngay bên cạnh)';
    }
  }

  function updateComposerTotalsLive() {
    if (!ST.draft) return;
    const calc = computeInvoiceTotals(ST.draft.items);
    calc.items.forEach((c, idx) => {
      const cell = document.getElementById('vnpt-line-tot-' + idx);
      if (cell) cell.textContent = vnd(c.total);
    });
    const box = document.getElementById('vnpt-totals-box');
    if (box) {
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px">
          <div>
            <div class="fs11 fc-muted">Số tiền viết bằng chữ:</div>
            <div class="fw7" style="font-style:italic">${esc(calc.amountInWords)}</div>
          </div>
          <div style="text-align:right;min-width:240px">
            <div class="fs11">Cộng tiền hàng (chưa VAT): <b class="mono">${vnd(calc.totalNet)}</b></div>
            <div class="fs11">Tiền thuế GTGT: <b class="mono">${vnd(calc.totalVat)}</b></div>
            <div style="font-size:15px;color:var(--vf);font-weight:800;margin-top:2px">Tổng thanh toán: <span class="mono">${vnd(calc.grandTotal)}</span></div>
          </div>
        </div>
      `;
    }
  }

  function commitCurrentDraft() {
    const d = ST.draft;
    if (!d) throw new Error('Không có hóa đơn đang mở.');
    if (!String(d.cusName || d.buyer || '').trim()) {
      throw new Error('Vui lòng nhập Tên đơn vị hoặc Tên khách hàng.');
    }
    const validItems = (d.items || []).filter((it) => String(it.name || '').trim() && Number(it.qty) > 0);
    if (!validItems.length) {
      throw new Error('Hóa đơn phải có ít nhất 1 dòng hàng hóa / dịch vụ hợp lệ.');
    }
    d.items = validItems;
    d.fkey = sanitizeFkey(d.fkey || d.woNumber || d.id);
    d.updatedAt = new Date().toISOString();

    const idx = ST.invoices.findIndex((x) => x.id === d.id);
    if (idx >= 0) ST.invoices[idx] = Object.assign({}, d);
    else ST.invoices.push(Object.assign({}, d));
    persist();
    renderHoaDonVnpt();
    if (window.KT3SApp && typeof window.KT3SApp.renderDmsKeToan === 'function') window.KT3SApp.renderDmsKeToan();
    return Object.assign({}, d);
  }

  // ============================================================
  // MODAL 2: NHẬP SỐ HÓA ĐƠN SAU KHI KÝ USB TOKEN TRÊN VNPT
  // ============================================================
  function ensureMarkIssuedModal() {
    if (document.getElementById('modal-vnpt-issued')) return;
    const el = document.createElement('div');
    el.className = 'overlay';
    el.id = 'modal-vnpt-issued';
    el.innerHTML = `
      <div class="modal">
        <div class="modal-hdr">
          <span class="modal-title">✅ Xác Nhận Số Hóa Đơn VNPT Đã Ký USB Token</span>
          <span class="modal-close" onclick="closeModal('modal-vnpt-issued')">✕</span>
        </div>
        <div class="modal-body">
          <input type="hidden" id="vnpt-iss-id">
          <div class="fs11 fc-muted mb12" id="vnpt-iss-info"></div>
          <div class="form-grid g2 mb10">
            <div class="form-group">
              <label class="form-label req">Ký hiệu hóa đơn</label>
              <input class="fi mono" id="vnpt-iss-serial" placeholder="VD: 1C26THT">
            </div>
            <div class="form-group">
              <label class="form-label req">Số hóa đơn VNPT</label>
              <input class="fi mono" id="vnpt-iss-no" placeholder="VD: 00001234">
            </div>
          </div>
          <div class="form-grid g2 mb10">
            <div class="form-group">
              <label class="form-label req">Ngày ký phát hành</label>
              <input type="date" class="fi" id="vnpt-iss-date">
            </div>
            <div class="form-group">
              <label class="form-label">Mã CQT / Mã tra cứu VNPT</label>
              <input class="fi mono" id="vnpt-iss-cqt" placeholder="Tùy chọn">
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="closeModal('modal-vnpt-issued')">Hủy</button>
          <button class="btn btn-ok" onclick="window.VNPTInvApp.saveMarkIssued()">💾 Lưu &amp; Gắn Vào Sổ Cái / VAT</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  }

  // ============================================================
  // MODAL 3: CẤU HÌNH CỔNG VNPT-INVOICE + GAS PROXY
  // ============================================================
  function ensureConfigModal() {
    if (document.getElementById('modal-vnpt-config')) return;
    const el = document.createElement('div');
    el.className = 'overlay';
    el.id = 'modal-vnpt-config';
    el.innerHTML = `
      <div class="modal modal-lg">
        <div class="modal-hdr">
          <span class="modal-title">⚙️ Cấu Hình Hóa Đơn Điện Tử VNPT-Invoice</span>
          <span class="modal-close" onclick="closeModal('modal-vnpt-config')">✕</span>
        </div>
        <div class="modal-body">
          <div class="form-grid g2 mb10">
            <div class="form-group">
              <label class="form-label">Tên đơn vị bán hàng (in xem trước)</label>
              <input class="fi" id="vnpt-cfg-seller">
            </div>
            <div class="form-group">
              <label class="form-label">MST đơn vị bán hàng</label>
              <input class="fi mono" id="vnpt-cfg-mst" placeholder="VD: 140xxxxxxx">
            </div>
          </div>
          <div class="form-group mb10">
            <label class="form-label">Địa chỉ đơn vị bán hàng</label>
            <input class="fi" id="vnpt-cfg-addr">
          </div>
          <div class="form-grid g3 mb10">
            <div class="form-group">
              <label class="form-label">Link cổng VNPT-Invoice (để bấm mở nhanh)</label>
              <input class="fi" id="vnpt-cfg-portal" placeholder="https://140xxxxxxx-admin.vnpt-invoice.com.vn">
            </div>
            <div class="form-group">
              <label class="form-label">Mẫu số (TT78)</label>
              <input class="fi mono" id="vnpt-cfg-pattern" placeholder="1">
            </div>
            <div class="form-group">
              <label class="form-label">Ký hiệu hóa đơn</label>
              <input class="fi mono" id="vnpt-cfg-serial" placeholder="1C26THT">
            </div>
          </div>
          <hr style="border:none;border-top:1px solid var(--border);margin:12px 0">
          <div style="font-weight:700;font-size:12.5px;margin-bottom:6px">🚀 Tùy chọn nâng cao: Đẩy thẳng Hóa đơn nháp qua API VNPT (ImportInv)</div>
          <div class="fs11 fc-muted mb10">
            Nếu anh muốn bấm 1 nút là hóa đơn nháp nhảy thẳng vào mục <i>Chờ phát hành</i> trên VNPT (không cần tải/up file Excel): dán file <code>vnpt-gas-proxy.gs</code> vào Google Apps Script của anh, cài tài khoản Webservice VNPT vào <b>Script Properties</b>, rồi điền link Web App vào bên dưới.
          </div>
          <div class="form-grid g2 mb10">
            <div class="form-group">
              <label class="form-label">URL Google Apps Script VNPT Proxy</label>
              <input class="fi" id="vnpt-cfg-proxy" placeholder="https://script.google.com/macros/s/.../exec">
            </div>
            <div class="form-group">
              <label class="form-label">Mã bí mật Proxy (XDV_VNPT_SECRET)</label>
              <input type="password" class="fi mono" id="vnpt-cfg-secret" placeholder="Khớp với Script Properties">
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="closeModal('modal-vnpt-config')">Hủy</button>
          <button class="btn btn-primary" onclick="window.VNPTInvApp.saveConfig()">💾 Lưu cấu hình</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  }

  // ============================================================
  // IN BẢN XEM TRƯỚC HÓA ĐƠN / PHIẾU QUYẾT TOÁN A4
  // ============================================================
  function openPrintablePreview(inv) {
    const calc = computeInvoiceTotals(inv.items);
    const w = window.open('', '_blank', 'width=860,height=920');
    if (!w) return notify('⚠️ Trình duyệt chặn cửa sổ in, hãy cho phép Pop-up', 'warn');
    w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Hóa đơn nháp ${esc(inv.woNumber || inv.fkey)}</title>
      <style>
        body{font-family:Arial,Helvetica,sans-serif;margin:24px;color:#111;font-size:13px;line-height:1.45}
        .hdr{display:flex;justify-content:space-between;border-bottom:2px solid #0b2c68;padding-bottom:10px;margin-bottom:14px}
        .title{text-align:center;font-size:18px;font-weight:700;color:#0b2c68;margin:8px 0 4px}
        .sub{text-align:center;font-size:12px;color:#555;margin-bottom:14px}
        table{width:100%;border-collapse:collapse;margin:12px 0}
        th,td{border:1px solid #bbb;padding:6px 8px}
        th{background:#f1f5f9;text-align:center}
        .r{text-align:right}.c{text-align:center}
        .sign{display:flex;justify-content:space-between;margin-top:32px;text-align:center}
        .sign>div{width:45%}
        .watermark{background:#fef3c7;color:#92400e;border:1px solid #f59e0b;padding:6px 10px;border-radius:6px;font-size:11.5px;margin-bottom:12px}
        @media print{.no-print{display:none}}
      </style></head><body>
      <div class="no-print" style="margin-bottom:12px;text-align:right">
        <button onclick="window.print()" style="padding:7px 14px;background:#0b2c68;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer">🖨️ In / Lưu PDF</button>
      </div>
      <div class="watermark">${inv.status === 'ISSUED' ? `✅ Đã phát hành VNPT-Invoice — Ký hiệu: <b>${esc(inv.vnptSerial || '')}</b> · Số HĐ: <b>${esc(inv.vnptInvNo || '')}</b>` : '📝 BẢN XEM TRƯỚC KIỂM TRA THÔNG TIN TRƯỚC KHI KÝ PHÁT HÀNH TRÊN VNPT-INVOICE'}</div>
      <div class="hdr">
        <div>
          <div style="font-weight:800;font-size:14px;color:#0b2c68">${esc(ST.config.sellerName)}</div>
          ${ST.config.sellerTaxCode ? `<div>MST: <b>${esc(ST.config.sellerTaxCode)}</b></div>` : ''}
          <div>Địa chỉ: ${esc(ST.config.sellerAddress)}</div>
        </div>
        <div style="text-align:right;font-size:12px">
          <div>Mẫu số: <b>${esc(ST.config.pattern || '1')}</b> · Ký hiệu: <b>${esc(inv.vnptSerial || ST.config.serial || '')}</b></div>
          <div>Số HĐ: <b>${esc(inv.vnptInvNo || 'Chờ cấp số VNPT')}</b></div>
          <div>Ngày: ${fmtDate(inv.date)}</div>
        </div>
      </div>
      <div class="title">HÓA ĐƠN GIÁ TRỊ GIA TĂNG (BẢN NHÁP ĐỐI CHIẾU)</div>
      <div class="sub">${inv.woNumber ? `Tham chiếu LSC: ${esc(inv.woNumber)}` : ''}${inv.plate ? ` · Biển số: ${esc(inv.plate)}` : ''}${inv.vin ? ` · VIN: ${esc(inv.vin)}` : ''}</div>
      <div style="margin-bottom:10px">
        <div><b>Đơn vị mua hàng:</b> ${esc(inv.cusName || inv.buyer || 'Khách lẻ')}</div>
        ${inv.buyer ? `<div><b>Họ tên người mua:</b> ${esc(inv.buyer)}</div>` : ''}
        <div><b>Mã số thuế:</b> ${esc(inv.cusTaxCode || '—')} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Hình thức TT:</b> ${esc(inv.paymentMethod || 'TM/CK')}</div>
        <div><b>Địa chỉ:</b> ${esc(inv.cusAddress || '—')}</div>
      </div>
      <table>
        <thead><tr><th style="width:36px">STT</th><th>Tên hàng hóa, dịch vụ</th><th style="width:55px">ĐVT</th><th style="width:50px">SL</th><th style="width:105px">Đơn giá</th><th style="width:110px">Thành tiền</th><th style="width:55px">VAT</th><th style="width:110px">Tổng cộng</th></tr></thead>
        <tbody>
          ${calc.items
            .map(
              (p, i) => `<tr><td class="c">${i + 1}</td><td>${esc(p.name)}</td><td class="c">${esc(p.unit)}</td><td class="c">${p.qty}</td><td class="r">${p.price.toLocaleString('vi-VN')}</td><td class="r">${p.net.toLocaleString('vi-VN')}</td><td class="c">${p.vatRate === -1 ? 'KCT' : p.vatRate + '%'}</td><td class="r"><b>${p.total.toLocaleString('vi-VN')}</b></td></tr>`
            )
            .join('')}
          <tr><td colspan="5" class="r"><b>Cộng tiền hàng (chưa thuế GTGT):</b></td><td colspan="3" class="r"><b>${calc.totalNet.toLocaleString('vi-VN')} đ</b></td></tr>
          <tr><td colspan="5" class="r"><b>Tiền thuế GTGT:</b></td><td colspan="3" class="r"><b>${calc.totalVat.toLocaleString('vi-VN')} đ</b></td></tr>
          <tr><td colspan="5" class="r" style="font-size:14px"><b>TỔNG TIỀN THANH TOÁN:</b></td><td colspan="3" class="r" style="font-size:14px;color:#0b2c68"><b>${calc.grandTotal.toLocaleString('vi-VN')} đ</b></td></tr>
        </tbody>
      </table>
      <div><b>Số tiền viết bằng chữ:</b> <i>${esc(calc.amountInWords)}</i></div>
      <div class="sign">
        <div><b>Khách hàng xác nhận thông tin MST</b><br><span style="font-size:11px;color:#666">(Ký, ghi rõ họ tên)</span></div>
        <div><b>Kế toán lập hóa đơn</b><br><span style="font-size:11px;color:#666">(Ký số USB Token trên VNPT-Invoice)</span></div>
      </div>
    </body></html>`);
    w.document.close();
  }

  // ============================================================
  // ĐẨY HÓA ĐƠN NHÁP QUA GOOGLE APPS SCRIPT PROXY -> VNPT ImportInv
  // ============================================================
  async function pushInvoicesViaProxy(invList) {
    const url = String(ST.config.gasProxyUrl || '').trim();
    if (!url) {
      throw new Error('Chưa cấu hình URL Google Apps Script VNPT Proxy. Hãy bấm ⚙️ Cấu hình VNPT hoặc dùng nút "📥 Lưu & Xuất Excel VNPT".');
    }
    const xmlInvData = buildVnptXml(invList);
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'vnpt_import_draft',
        secret: ST.config.gasSecretKey || '',
        pattern: ST.config.pattern || '1',
        serial: ST.config.serial || '',
        xmlInvData,
      }),
    });
    const text = await resp.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (_) {
      throw new Error('Phản hồi từ GAS Proxy không hợp lệ: ' + text.slice(0, 140));
    }
    if (!json.ok) {
      throw new Error(json.error || json.raw || 'VNPT-Invoice từ chối yêu cầu ImportInv.');
    }
    invList.forEach((inv) => {
      const target = ST.invoices.find((x) => x.id === inv.id);
      if (target) {
        target.status = 'PUSHED_VNPT';
        target.vnptPushResult = json.result || 'OK';
        target.pushedAt = new Date().toISOString();
      }
    });
    persist();
    renderHoaDonVnpt();
    if (window.KT3SApp && typeof window.KT3SApp.renderDmsKeToan === 'function') window.KT3SApp.renderDmsKeToan();
    return json;
  }

  // ============================================================
  // TẠO DRAFT TỰ ĐỘNG TỪ CÁC NGUỒN (WO DMS / WCS / BẢO HIỂM ĐS)
  // ============================================================
  function buildDraftFromDmsWo(wo) {
    const existed = findInvoiceBySource(`dms_wo:${wo.woNumber}`);
    if (existed) return Object.assign({}, existed, { items: existed.items.map((x) => Object.assign({}, x)) });

    const vatRate = Number(wo.vatRatePct ?? ST.config.defaultVat ?? 8);
    const items = [];
    const plateTxt = wo.plate ? ` xe ${wo.plate}` : '';
    const refTxt = ` (LSC ${wo.woNumber})`;
    if (Number(wo.partsAmount) > 0) {
      items.push({
        code: 'PT-VF',
        name: `Phụ tùng thay thế${plateTxt}${refTxt}`,
        unit: 'Gói',
        qty: 1,
        price: Math.round(wo.partsAmount),
        vatRate,
      });
    }
    if (Number(wo.laborAmount) > 0) {
      items.push({
        code: 'NC-DV',
        name: `${wo.category === 'BODY_PAINT' ? 'Nhân công đồng sơn' : wo.category === 'WARRANTY' ? 'Nhân công bảo hành' : 'Nhân công sửa chữa, bảo dưỡng'}${plateTxt}${refTxt}`,
        unit: 'Gói',
        qty: 1,
        price: Math.round(wo.laborAmount),
        vatRate,
      });
    }
    if (!items.length) {
      items.push({
        code: 'DV-XDV',
        name: `Dịch vụ sửa chữa, bảo dưỡng ô tô VinFast${plateTxt}${refTxt}`,
        unit: 'Lần',
        qty: 1,
        price: Math.round(Number(wo.netAmount) || 0),
        vatRate,
      });
    }

    const isWarranty = wo.category === 'WARRANTY';
    const vfPreset = PARTNER_PRESETS.find((p) => p.key === 'VINFAST');
    return {
      id: 'vnpt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      fkey: sanitizeFkey(wo.woNumber),
      sourceType: 'dms_wo',
      sourceKey: `dms_wo:${wo.woNumber}`,
      sourceId: wo.woNumber,
      woNumber: wo.woNumber,
      plate: wo.plate || '',
      vin: wo.vin || '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(wo.date || '')) ? String(wo.date).slice(0, 10) : todayStr(),
      cusCode: isWarranty ? 'VINFAST' : sanitizeCusCode(wo.plate || 'KHACHLE'),
      cusTaxCode: isWarranty ? vfPreset.taxCode : '',
      cusName: isWarranty ? vfPreset.name : `Khách hàng xe ${wo.plate || wo.woNumber}`,
      buyer: '',
      cusAddress: isWarranty ? vfPreset.address : 'Đồng Tháp',
      cusEmail: '',
      cusPhone: '',
      paymentMethod: isWarranty ? 'CK' : 'TM/CK',
      status: 'DRAFT',
      vnptSerial: ST.config.serial || '',
      vnptInvNo: '',
      issuedDate: '',
      cqtCode: '',
      items,
    };
  }

  function buildDraftFromWcs(wcs) {
    const existed = findInvoiceBySource(`dms_wcs:${wcs.wcsNumber}`);
    if (existed) return Object.assign({}, existed, { items: existed.items.map((x) => Object.assign({}, x)) });
    const vfPreset = PARTNER_PRESETS.find((p) => p.key === 'VINFAST');
    const gross = Math.round(Number(wcs.approvedAmount || wcs.totalAmount) || 0);
    const vatRate = Number(ST.config.defaultVat ?? 8);
    const net = Math.round(gross / (1 + vatRate / 100));
    return {
      id: 'vnpt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      fkey: sanitizeFkey(wcs.wcsNumber),
      sourceType: 'dms_wcs',
      sourceKey: `dms_wcs:${wcs.wcsNumber}`,
      sourceId: wcs.wcsNumber,
      woNumber: wcs.wcsNumber,
      plate: '',
      vin: '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(wcs.date || '')) ? String(wcs.date).slice(0, 10) : todayStr(),
      cusCode: 'VINFAST',
      cusTaxCode: vfPreset.taxCode,
      cusName: vfPreset.name,
      buyer: '',
      cusAddress: vfPreset.address,
      cusEmail: '',
      cusPhone: '',
      paymentMethod: 'CK',
      status: 'DRAFT',
      vnptSerial: ST.config.serial || '',
      vnptInvNo: '',
      issuedDate: '',
      cqtCode: '',
      items: [
        {
          code: 'BH-WCS',
          name: `Dịch vụ & phụ tùng bảo hành xe VinFast theo Bảng kê ${wcs.wcsNumber} (${wcs.claimCount || 0} hồ sơ)`,
          unit: 'Bảng kê',
          qty: 1,
          price: net,
          vatRate,
        },
      ],
    };
  }

  function buildDraftFromBaoHiem(bhRec) {
    const existed = findInvoiceBySource(`bh_hd:${bhRec.id}`);
    if (existed) return Object.assign({}, existed, { items: existed.items.map((x) => Object.assign({}, x)) });
    const gross = Math.round(Number(bhRec.gt || bhRec.gtBaoGia || 0));
    const vatRate = Number(ST.config.defaultVat ?? 8);
    const net = Math.round(gross / (1 + vatRate / 100));
    const hangLow = String(bhRec.hangBH || '').toLowerCase();
    const matched = PARTNER_PRESETS.find((p) => hangLow && (p.key !== 'KHACHLE' && hangLow.includes(p.key.toLowerCase())));
    return {
      id: 'vnpt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      fkey: sanitizeFkey(bhRec.wo || bhRec.bienSo || bhRec.id),
      sourceType: 'bh',
      sourceKey: `bh_hd:${bhRec.id}`,
      sourceId: bhRec.id,
      woNumber: bhRec.wo || '',
      plate: bhRec.bienSo || '',
      vin: bhRec.vin || '',
      date: todayStr(),
      cusCode: sanitizeCusCode(bhRec.hangBH || bhRec.bienSo || 'BAOHIEM'),
      cusTaxCode: matched ? matched.taxCode : '',
      cusName: matched ? matched.name : bhRec.hangBH || 'Công ty Bảo hiểm',
      buyer: bhRec.kh || '',
      cusAddress: matched ? matched.address : '',
      cusEmail: '',
      cusPhone: '',
      paymentMethod: 'CK',
      status: 'DRAFT',
      vnptSerial: ST.config.serial || '',
      vnptInvNo: '',
      issuedDate: '',
      cqtCode: '',
      items: [
        {
          code: 'DS-BH',
          name: `Dịch vụ sửa chữa đồng sơn bảo hiểm xe ${bhRec.bienSo || ''}${bhRec.wo ? ` (LSC ${bhRec.wo})` : ''}`,
          unit: 'Gói',
          qty: 1,
          price: net,
          vatRate,
        },
      ],
    };
  }

  // ============================================================
  // PUBLIC CONTROLLER
  // ============================================================
  window.VNPTInvApp = {
    render: renderHoaDonVnpt,
    findInvoiceBySource,
    getStatusBadge,

    setFilter(st) {
      ST.filterStatus = st || 'ALL';
      renderHoaDonVnpt();
    },
    setSearch(q) {
      ST.search = q || '';
      renderHoaDonVnpt();
    },
    toggleSelect(id, checked) {
      if (checked) ST.selectedIds.add(id);
      else ST.selectedIds.delete(id);
      renderHoaDonVnpt();
    },
    toggleSelectAll(checked) {
      ST.selectedIds.clear();
      if (checked) ST.invoices.forEach((x) => ST.selectedIds.add(x.id));
      renderHoaDonVnpt();
    },

    openComposer(invId) {
      if (!canWriteKt()) return notify('👁️ Tài khoản của bạn chỉ được xem mục Kế toán', 'warn');
      ensureComposerModal();
      if (invId) {
        const found = ST.invoices.find((x) => x.id === invId);
        if (!found) return;
        ST.draft = Object.assign({}, found, { items: (found.items || []).map((x) => Object.assign({}, x)) });
      } else {
        ST.draft = {
          id: 'vnpt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          fkey: sanitizeFkey('HD_' + todayStr().replace(/-/g, '') + '_' + (ST.invoices.length + 1)),
          sourceType: 'manual',
          sourceKey: '',
          sourceId: '',
          woNumber: '',
          plate: '',
          vin: '',
          date: todayStr(),
          cusCode: 'KHACHLE',
          cusTaxCode: '',
          cusName: '',
          buyer: '',
          cusAddress: '',
          cusEmail: '',
          cusPhone: '',
          paymentMethod: 'TM/CK',
          status: 'DRAFT',
          vnptSerial: ST.config.serial || '',
          vnptInvNo: '',
          issuedDate: '',
          cqtCode: '',
          items: [{ code: 'DV-01', name: 'Dịch vụ sửa chữa, bảo dưỡng ô tô VinFast', unit: 'Lần', qty: 1, price: 0, vatRate: Number(ST.config.defaultVat ?? 8) }],
        };
      }
      renderComposerBody();
      if (typeof window.openModal === 'function') window.openModal('modal-vnpt-composer');
    },

    openFromDmsWo(woNumber) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền lập hóa đơn', 'warn');
      const dms = window.KT3SApp && window.KT3SApp._kernel ? window.KT3SApp._kernel.getDmsAccountingData() : null;
      const wo = dms && Array.isArray(dms.settledWos) ? dms.settledWos.find((w) => w.woNumber === woNumber) : null;
      if (!wo) return notify(`⚠️ Không tìm thấy WO ${woNumber} trong dữ liệu DMS`, 'warn');
      ensureComposerModal();
      ST.draft = buildDraftFromDmsWo(wo);
      renderComposerBody();
      if (typeof window.openModal === 'function') window.openModal('modal-vnpt-composer');
    },

    openFromDmsWcs(wcsNumber) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền lập hóa đơn', 'warn');
      const dms = window.KT3SApp && window.KT3SApp._kernel ? window.KT3SApp._kernel.getDmsAccountingData() : null;
      const wcs = dms && Array.isArray(dms.wcsSubmissions) ? dms.wcsSubmissions.find((x) => x.wcsNumber === wcsNumber) : null;
      if (!wcs) return notify(`⚠️ Không tìm thấy bảng kê ${wcsNumber}`, 'warn');
      ensureComposerModal();
      ST.draft = buildDraftFromWcs(wcs);
      renderComposerBody();
      if (typeof window.openModal === 'function') window.openModal('modal-vnpt-composer');
    },

    openFromBaoHiem(bhId) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền lập hóa đơn', 'warn');
      const bhRec = window.DB && Array.isArray(window.DB.bh) ? window.DB.bh.find((r) => r.id === bhId) : null;
      if (!bhRec) return notify('⚠️ Không tìm thấy hồ sơ Bảo hiểm', 'warn');
      ensureComposerModal();
      ST.draft = buildDraftFromBaoHiem(bhRec);
      renderComposerBody();
      if (typeof window.openModal === 'function') window.openModal('modal-vnpt-composer');
    },

    applyPreset(key) {
      if (!ST.draft || !key) return;
      const p = PARTNER_PRESETS.find((x) => x.key === key);
      if (!p) return;
      ST.draft.cusCode = p.key;
      ST.draft.cusTaxCode = p.taxCode;
      ST.draft.cusName = p.name;
      if (p.buyer) ST.draft.buyer = p.buyer;
      ST.draft.cusAddress = p.address;
      ST.draft.paymentMethod = p.payment;
      renderComposerBody();
    },

    syncDraftField(field, val) {
      if (!ST.draft) return;
      ST.draft[field] = val;
    },

    updateLine(idx, field, val) {
      if (!ST.draft || !ST.draft.items[idx]) return;
      ST.draft.items[idx][field] = val;
      updateComposerTotalsLive();
    },

    addLine() {
      if (!ST.draft) return;
      ST.draft.items.push({ code: 'DV', name: '', unit: 'Lần', qty: 1, price: 0, vatRate: Number(ST.config.defaultVat ?? 8) });
      renderComposerBody();
    },

    removeLine(idx) {
      if (!ST.draft || ST.draft.items.length <= 1) return;
      ST.draft.items.splice(idx, 1);
      renderComposerBody();
    },

    async lookupMst() {
      const mst = String(ST.draft?.cusTaxCode || document.getElementById('vnpt-mst')?.value || '')
        .replace(/[^0-9-]/g, '')
        .trim();
      if (!mst || mst.length < 10) return notify('⚠️ Nhập đủ Mã số thuế (10 hoặc 13 số) trước khi tra cứu', 'warn');
      const btn = document.getElementById('vnpt-mst-btn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Đang tra...';
      }
      try {
        const res = await fetch(`https://api.vietqr.io/v2/business/${encodeURIComponent(mst)}`);
        const json = await res.json();
        if (json && json.code === '00' && json.data) {
          ST.draft.cusTaxCode = json.data.id || mst;
          ST.draft.cusName = json.data.name || ST.draft.cusName;
          ST.draft.cusAddress = json.data.address || ST.draft.cusAddress;
          ST.draft.cusCode = sanitizeCusCode(mst);
          renderComposerBody();
          notify(`✅ Đã tra MST ${mst}: ${json.data.name}`);
        } else {
          notify(`⚠️ Không tìm thấy doanh nghiệp với MST ${mst}`, 'warn');
        }
      } catch (err) {
        notify('❌ Lỗi tra cứu MST (kiểm tra mạng): ' + err.message, 'err');
      } finally {
        const b2 = document.getElementById('vnpt-mst-btn');
        if (b2) {
          b2.disabled = false;
          b2.textContent = '🔍 Tra MST';
        }
      }
    },

    saveAndExportExcel() {
      try {
        const inv = commitCurrentDraft();
        if (typeof window.closeModal === 'function') window.closeModal('modal-vnpt-composer');
        this.exportSingleExcel(inv.id);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    saveAndExportXml() {
      try {
        const inv = commitCurrentDraft();
        this._downloadXml([inv], `VNPT_Inv_${inv.fkey}.xml`);
        notify(`📄 Đã lưu nháp & tải file XML VNPT (${inv.fkey})!`);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    saveAndPrint() {
      try {
        const inv = commitCurrentDraft();
        openPrintablePreview(inv);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    async saveAndPushApi() {
      let inv = null;
      try {
        inv = commitCurrentDraft();
      } catch (err) {
        return notify('❌ ' + err.message, 'err');
      }
      if (!ST.config.gasProxyUrl) {
        notify('ℹ️ Chưa cài đặt API Proxy VNPT — mở Cấu hình VNPT để dán link GAS Proxy (hoặc bấm "Lưu & Xuất Excel VNPT" để import ngay).', 'warn');
        return this.openConfigModal();
      }
      const btn = document.getElementById('vnpt-btn-push-api');
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Đang đẩy sang VNPT...';
      }
      try {
        await pushInvoicesViaProxy([inv]);
        if (typeof window.closeModal === 'function') window.closeModal('modal-vnpt-composer');
        notify(`🚀 Đã đẩy HĐ nháp ${inv.fkey} sang VNPT-Invoice! Cắm USB Token vào cổng VNPT để ký phát hành.`);
      } catch (err) {
        notify('❌ Lỗi đẩy API VNPT: ' + err.message, 'err');
      } finally {
        const b2 = document.getElementById('vnpt-btn-push-api');
        if (b2) {
          b2.disabled = false;
          b2.textContent = '🚀 Đẩy HĐ Nháp sang VNPT (API)';
        }
      }
    },

    async pushBatchToVnpt() {
      if (!canWriteKt()) return;
      const targets = ST.selectedIds.size > 0
        ? ST.invoices.filter((x) => ST.selectedIds.has(x.id) && x.status !== 'ISSUED')
        : ST.invoices.filter((x) => x.status === 'DRAFT');
      if (!targets.length) return notify('⚠️ Không có hóa đơn nháp nào để đẩy sang VNPT', 'warn');
      try {
        await pushInvoicesViaProxy(targets);
        ST.selectedIds.clear();
        notify(`🚀 Đã đẩy ${targets.length} hóa đơn nháp sang VNPT-Invoice! Mở cổng VNPT cắm USB Token ký phát hành.`);
      } catch (err) {
        notify('❌ ' + err.message, 'err');
      }
    },

    exportSingleExcel(invId) {
      if (typeof window.XLSX === 'undefined') return notify('⚠️ Thư viện Excel chưa sẵn sàng, thử lại sau 2 giây', 'warn');
      const inv = ST.invoices.find((x) => x.id === invId);
      if (!inv) return;
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(buildVnptExcelRows([inv])), 'VNPT_Import');
      window.XLSX.writeFile(wb, `VNPT_HoaDon_${inv.fkey}.xlsx`);
      notify(`✅ Đã tải file Excel chuẩn VNPT (${inv.fkey}) — nhập vào VNPT rồi ký USB Token!`);
    },

    exportBatchExcel() {
      if (typeof window.XLSX === 'undefined') return notify('⚠️ Thư viện Excel chưa sẵn sàng, thử lại sau 2 giây', 'warn');
      const targets = ST.selectedIds.size > 0
        ? ST.invoices.filter((x) => ST.selectedIds.has(x.id))
        : ST.invoices.filter((x) => x.status !== 'ISSUED');
      const finalTargets = targets.length > 0 ? targets : ST.invoices;
      if (!finalTargets.length) return notify('⚠️ Chưa có hóa đơn nào để xuất Excel VNPT', 'warn');
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(buildVnptExcelRows(finalTargets)), 'VNPT_Import');
      window.XLSX.writeFile(wb, `VNPT_LoHoaDon_${todayStr()}_${finalTargets.length}HD.xlsx`);
      notify(`✅ Đã xuất file Excel VNPT gồm ${finalTargets.length} hóa đơn!`);
    },

    exportBatchXml() {
      const targets = ST.selectedIds.size > 0
        ? ST.invoices.filter((x) => ST.selectedIds.has(x.id))
        : ST.invoices.filter((x) => x.status !== 'ISSUED');
      const finalTargets = targets.length > 0 ? targets : ST.invoices;
      if (!finalTargets.length) return notify('⚠️ Chưa có hóa đơn nào để tải XML VNPT', 'warn');
      this._downloadXml(finalTargets, `VNPT_LoHoaDon_${todayStr()}_${finalTargets.length}HD.xml`);
      notify(`📄 Đã tải file XML chuẩn VNPT (${finalTargets.length} hóa đơn)!`);
    },

    _downloadXml(invList, filename) {
      const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + buildVnptXml(invList);
      const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
    },

    printPreviewById(invId) {
      const inv = ST.invoices.find((x) => x.id === invId);
      if (inv) openPrintablePreview(inv);
    },

    openMarkIssuedModal(invId) {
      if (!canWriteKt()) return notify('👁️ Bạn không có quyền cập nhật số hóa đơn', 'warn');
      ensureMarkIssuedModal();
      const inv = ST.invoices.find((x) => x.id === invId);
      if (!inv) return;
      const calc = computeInvoiceTotals(inv.items);
      document.getElementById('vnpt-iss-id').value = inv.id;
      document.getElementById('vnpt-iss-info').innerHTML = `Hóa đơn: <b>${esc(inv.woNumber || inv.fkey)}</b> · ${esc(inv.cusName || 'Khách lẻ')} · Tổng tiền: <b style="color:var(--vf)">${vnd(calc.grandTotal)}</b>`;
      document.getElementById('vnpt-iss-serial').value = inv.vnptSerial || ST.config.serial || '1C26THT';
      document.getElementById('vnpt-iss-no').value = inv.vnptInvNo || '';
      document.getElementById('vnpt-iss-date').value = inv.issuedDate || inv.date || todayStr();
      document.getElementById('vnpt-iss-cqt').value = inv.cqtCode || '';
      if (typeof window.openModal === 'function') window.openModal('modal-vnpt-issued');
    },

    saveMarkIssued() {
      const id = document.getElementById('vnpt-iss-id')?.value;
      const serial = (document.getElementById('vnpt-iss-serial')?.value || '').trim().toUpperCase();
      const invNo = (document.getElementById('vnpt-iss-no')?.value || '').trim();
      const issuedDate = document.getElementById('vnpt-iss-date')?.value || todayStr();
      const cqtCode = (document.getElementById('vnpt-iss-cqt')?.value || '').trim();
      if (!invNo) return notify('⚠️ Vui lòng nhập Số hóa đơn VNPT đã ký phát hành', 'warn');
      const inv = ST.invoices.find((x) => x.id === id);
      if (!inv) return;
      inv.status = 'ISSUED';
      inv.vnptSerial = serial;
      inv.vnptInvNo = invNo;
      inv.issuedDate = issuedDate;
      inv.cqtCode = cqtCode;
      persist();
      syncIssuedToLedgerAndApp(inv);
      if (typeof window.closeModal === 'function') window.closeModal('modal-vnpt-issued');
      renderHoaDonVnpt();
      if (window.KT3SApp && typeof window.KT3SApp.renderAll === 'function') window.KT3SApp.renderAll();
      notify(`✅ Đã ghi nhận HĐ VNPT ${serial ? serial + '-' : ''}${invNo} & tự cập nhật Sổ Cái / VAT 3331!`);
    },

    deleteDraft(invId) {
      if (!canWriteKt()) return;
      const inv = ST.invoices.find((x) => x.id === invId);
      if (!inv || inv.status === 'ISSUED') return notify('⚠️ Không xóa hóa đơn đã phát hành', 'warn');
      if (!confirm(`Xóa hóa đơn nháp ${inv.woNumber || inv.fkey}?`)) return;
      ST.invoices = ST.invoices.filter((x) => x.id !== invId);
      ST.selectedIds.delete(invId);
      persist();
      renderHoaDonVnpt();
      if (window.KT3SApp && typeof window.KT3SApp.renderDmsKeToan === 'function') window.KT3SApp.renderDmsKeToan();
      notify('🗑️ Đã xóa hóa đơn nháp', 'warn');
    },

    openPortal() {
      const url = ST.config.portalUrl || 'https://vnpt-invoice.com.vn/';
      window.open(url, '_blank', 'noopener');
    },

    openConfigModal() {
      ensureConfigModal();
      document.getElementById('vnpt-cfg-seller').value = ST.config.sellerName || '';
      document.getElementById('vnpt-cfg-mst').value = ST.config.sellerTaxCode || '';
      document.getElementById('vnpt-cfg-addr').value = ST.config.sellerAddress || '';
      document.getElementById('vnpt-cfg-portal').value = ST.config.portalUrl || '';
      document.getElementById('vnpt-cfg-pattern').value = ST.config.pattern || '1';
      document.getElementById('vnpt-cfg-serial').value = ST.config.serial || '';
      document.getElementById('vnpt-cfg-proxy').value = ST.config.gasProxyUrl || '';
      document.getElementById('vnpt-cfg-secret').value = ST.config.gasSecretKey || '';
      if (typeof window.openModal === 'function') window.openModal('modal-vnpt-config');
    },

    saveConfig() {
      ST.config.sellerName = (document.getElementById('vnpt-cfg-seller')?.value || '').trim() || DEFAULT_CONFIG.sellerName;
      ST.config.sellerTaxCode = (document.getElementById('vnpt-cfg-mst')?.value || '').trim();
      ST.config.sellerAddress = (document.getElementById('vnpt-cfg-addr')?.value || '').trim();
      ST.config.portalUrl = (document.getElementById('vnpt-cfg-portal')?.value || '').trim();
      ST.config.pattern = (document.getElementById('vnpt-cfg-pattern')?.value || '1').trim();
      ST.config.serial = (document.getElementById('vnpt-cfg-serial')?.value || '').trim().toUpperCase();
      ST.config.gasProxyUrl = (document.getElementById('vnpt-cfg-proxy')?.value || '').trim();
      ST.config.gasSecretKey = (document.getElementById('vnpt-cfg-secret')?.value || '').trim();
      persist();
      if (typeof window.closeModal === 'function') window.closeModal('modal-vnpt-config');
      renderHoaDonVnpt();
      notify('✅ Đã lưu cấu hình Hóa đơn điện tử VNPT-Invoice!');
    },

    // API nội bộ phục vụ kiểm thử tự động
    _kernel: {
      numberToVietnameseWords,
      computeInvoiceTotals,
      buildVnptXml,
      buildVnptExcelRows,
      buildDraftFromDmsWo,
      buildDraftFromWcs,
      buildDraftFromBaoHiem,
      syncIssuedToLedgerAndApp,
      state: ST,
    },
  };
})();
