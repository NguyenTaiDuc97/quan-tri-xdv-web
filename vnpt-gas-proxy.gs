/**
 * ============================================================================
 * GOOGLE APPS SCRIPT PROXY — ĐẨY HÓA ĐƠN NHÁP SANG VNPT-INVOICE (USB TOKEN)
 * ============================================================================
 * Dùng cho XDV VinFast Huy Tiến Dũng Sa Đéc (S42001)
 *
 * Cách cài đặt (1 lần duy nhất, bảo mật tuyệt đối mật khẩu API trên server Google):
 * 1. Mở Google Apps Script (script.google.com) -> Tạo dự án mới (hoặc thêm file vào dự án hiện có).
 * 2. Dán toàn bộ code file này vào -> Lưu.
 * 3. Vào Project Settings (bánh răng) -> Script Properties -> Thêm 6 khóa sau:
 *    - VNPT_SERVICE_URL : https://<MST>-admin.vnpt-invoice.com.vn/PublishService.asmx
 *    - VNPT_ACCOUNT     : Tài khoản quản trị VNPT (Account)
 *    - VNPT_ACPASS      : Mật khẩu quản trị VNPT (ACpass)
 *    - VNPT_USERNAME    : Tài khoản Webservice VNPT (do kỹ thuật VNPT cấp)
 *    - VNPT_PASSWORD    : Mật khẩu Webservice VNPT
 *    - XDV_VNPT_SECRET  : Chuỗi bí mật tự đặt (vd: S42001-KT-2026) để khớp với App 3S
 * 4. Bấm Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy URL Web App (.../exec) dán vào App Quản trị XDV 3S -> Kế toán -> Hóa Đơn VNPT -> ⚙️ Cấu hình VNPT.
 *
 * Lưu ý: Hàm ImportInv / ImportInvByPattern CHỈ tạo hóa đơn nháp (mục "Hóa đơn mới tạo lập"
 * trên cổng VNPT-Invoice) — chưa ký số, chưa gửi CQT. Kế toán cắm USB Token trên cổng VNPT
 * kiểm tra lại và bấm Phát hành hàng loạt.
 */

function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    if (body.action !== 'vnpt_import_draft') {
      return _vnptJson({ ok: false, error: 'Unsupported action: ' + body.action });
    }
    return _vnptJson(handleVnptImportDraft_(body));
  } catch (err) {
    return _vnptJson({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function handleVnptImportDraft_(body) {
  const props = PropertiesService.getScriptProperties();
  const expectedSecret = props.getProperty('XDV_VNPT_SECRET') || '';
  if (expectedSecret && String(body.secret || '') !== expectedSecret) {
    return { ok: false, error: 'Sai mã bí mật XDV_VNPT_SECRET.' };
  }

  const serviceUrl = props.getProperty('VNPT_SERVICE_URL') || '';
  const account = props.getProperty('VNPT_ACCOUNT') || '';
  const acpass = props.getProperty('VNPT_ACPASS') || '';
  const username = props.getProperty('VNPT_USERNAME') || '';
  const password = props.getProperty('VNPT_PASSWORD') || '';

  if (!serviceUrl || !account || !acpass || !username || !password) {
    return {
      ok: false,
      error: 'Thiếu cấu hình Script Properties (VNPT_SERVICE_URL / VNPT_ACCOUNT / VNPT_ACPASS / VNPT_USERNAME / VNPT_PASSWORD).',
    };
  }

  const xmlInvData = String(body.xmlInvData || '').trim();
  if (!xmlInvData || xmlInvData.indexOf('<Invoices>') === -1) {
    return { ok: false, error: 'Thiếu dữ liệu xmlInvData chuẩn VNPT.' };
  }

  const pattern = String(body.pattern || '').trim();
  const serial = String(body.serial || '').trim();
  const usePattern = Boolean(pattern && serial);
  const methodName = usePattern ? 'ImportInvByPattern' : 'ImportInv';

  const soapBody = usePattern
    ? `<ImportInvByPattern xmlns="http://tempuri.org/">
        <Account>${_xmlEsc(account)}</Account>
        <ACpass>${_xmlEsc(acpass)}</ACpass>
        <xmlInvData>${_xmlEsc(xmlInvData)}</xmlInvData>
        <username>${_xmlEsc(username)}</username>
        <password>${_xmlEsc(password)}</password>
        <pattern>${_xmlEsc(pattern)}</pattern>
        <serial>${_xmlEsc(serial)}</serial>
        <convert>0</convert>
      </ImportInvByPattern>`
    : `<ImportInv xmlns="http://tempuri.org/">
        <Account>${_xmlEsc(account)}</Account>
        <ACpass>${_xmlEsc(acpass)}</ACpass>
        <xmlInvData>${_xmlEsc(xmlInvData)}</xmlInvData>
        <username>${_xmlEsc(username)}</username>
        <password>${_xmlEsc(password)}</password>
        <convert>0</convert>
      </ImportInv>`;

  const envelope =
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
    'xmlns:xsd="http://www.w3.org/2001/XMLSchema" ' +
    'xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
    '<soap:Body>' +
    soapBody +
    '</soap:Body></soap:Envelope>';

  const resp = UrlFetchApp.fetch(serviceUrl, {
    method: 'post',
    contentType: 'text/xml; charset=utf-8',
    headers: {
      SOAPAction: 'http://tempuri.org/' + methodName,
    },
    payload: envelope,
    muteHttpExceptions: true,
  });

  const code = resp.getResponseCode();
  const text = resp.getContentText('UTF-8') || '';
  const match = text.match(new RegExp('<' + methodName + 'Result>([\\s\\S]*?)</' + methodName + 'Result>'));
  const result = match ? match[1].trim() : '';

  if (code >= 200 && code < 300 && result && result.indexOf('OK:') === 0) {
    return { ok: true, method: methodName, result: result };
  }
  return {
    ok: false,
    httpStatus: code,
    method: methodName,
    error: result || 'VNPT trả về HTTP ' + code,
    raw: text.slice(0, 400),
  };
}

function _xmlEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function _vnptJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
