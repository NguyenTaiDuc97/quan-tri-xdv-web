/* ==========================================================================
   S42001 DMS DIRECT ENGINE — Kết nối trực tiếp VinFast DMS (CHỈ ĐỌC GET)
   Đóng gói từ các module lõi của tro-ly-duyet-cap-1-s42001 (không chứa UI panel)
   và chạy qua cầu nối dms-bridge.user.js (GM_xmlhttpRequest, giữ cookie DMS).
   ========================================================================== */
(function () {
  "use strict";

const CONFIG = {
  "_meta": {
    "version": "0.1.0-step0",
    "note": "Mọi ngưỡng, đơn giá và hệ số nằm tại đây để tự cập nhật khi VinFast đổi chính sách. Các mục null là CHỜ XÁC NHẬN từ QLV/XDV, tuyệt đối không tự đặt số."
  },
  "dealer": {
    "code": "S42001",
    "name": "XDV VinFast Huy Tiến Dũng Sa Đéc",
    "address": "48 QL80, Sa Đéc, Đồng Tháp",
    "googleMapsDestination": "VinFast Huy Tiến Dũng - Sa Đéc, 48 QL80, Sa Đéc",
    "qlv": "Trần Quốc Toản"
  },
  "api": {
    "baseUrl": "https://dealer-portal-api.vinfast.com/api/",
    "pageLimit": 50,
    "maxConcurrency": 5,
    "readOnlyStrict": true
  },
  "wc": {
    "policyReferences": [
      "VF_HM13.1 Quy trình hoạt động bảo hành TTVN",
      "Thông báo điều chỉnh VF_HM13.01 (06/05/2026, hiệu lực 07/05/2026)",
      "260415 Danh mục hậu kiểm bảo hành tại đại lý"
    ],
    "approvalThresholdVnd": 5000000,
    "approvalThresholdEffectiveFrom": "2026-05-07",
    "deadlines": {
      "firstSubmitDays": 7,
      "resubmitDays": 3,
      "maxRejectPerLevel": 3,
      "gddvApproveDays": 3,
      "urgentRemainingDays": 1,
      "onTimeTargetPercent": 95
    },
    "duplicateCheckWindowDays": 90,
    "partRetentionDays": {
      "default": 60,
      "battery12V": 30
    },
    "recallPartKeywords": [
      "pin lithium",
      "pin cao áp",
      "hv battery",
      "túi khí",
      "airbag",
      "động cơ",
      "motor",
      "pdu",
      "bộ sạc",
      "obc",
      "charger"
    ],
    "dtcRelatedKeywords": [
      "dtc",
      "mã lỗi",
      "chẩn đoán",
      "hệ thống điện",
      "pin",
      "bms",
      "ecu",
      "vcu",
      "cảm biến",
      "sensor",
      "cảnh báo lỗi"
    ],
    "commercialVehicleIndicators": [
      "gsm",
      "xanh sm",
      "biển vàng",
      "kinh doanh vận tải",
      "taxi",
      "dịch vụ"
    ],
    "postAudit": {
      "minSamplePercent": 5,
      "monthlyDeadlineDay": 26,
      "hoRejectRateTargetPercent": 1
    }
  },
  "wt": {
    "policyReferences": [
      "VF_HM57 Quy trình cứu hộ ô tô (đào tạo 08/2026)",
      "Check trước khi gửi đề xuất cứu hộ (WT) lên phê duyệt cấp 2 — S42001"
    ],
    "rsaCodeLength": 12,
    "rsaBackfillKeyword": "RSA tạo bù",
    "nearestDealerNotePattern": "+ĐL gần nhất",
    "kmTolerancePercent": 2,
    "costDiffToleranceVnd": 1000,
    "vatPercent": 8,
    "pricing": {
      "baseFee10KmVnd": 850000,
      "baseIncludedKm": 10,
      "extraKmUnitPriceVnd": null,
      "_extraKmUnitPriceNote": "A1 - CHỜ XÁC NHẬN từ QLV (không tự đặt số)",
      "maxPullFeeVnd": 1000000,
      "maxCraneFeeVnd": 3000000,
      "rollerUnitPriceVnd": 100000,
      "allowedExtraCosts": null,
      "_allowedExtraCostsNote": "CHỜ XÁC NHẬN danh mục chi phí phát sinh được phép tính",
      "disallowedExtraCostKeywords": [
        "câu bình",
        "kích bình có phí"
      ]
    },
    "multipliers": {
      "normal": 1,
      "peak": 1.5,
      "night": 2,
      "holiday": 2,
      "dispatch": 1.15
    },
    "timeWindows": {
      "peak": [
        ["07:00", "09:00"],
        ["16:00", "19:00"]
      ],
      "night": [
        ["21:00", "07:00"]
      ]
    },
    "holidays": null,
    "_holidaysNote": "CHỜ XÁC NHẬN danh sách ngày lễ áp dụng hệ số D = 2 (ví dụ YYYY-MM-DD)",
    "arrivalTime": {
      "effectiveFrom": "2026-03-04",
      "realtimeRsaAppFrom": "2026-06-04",
      "baseKm": 30,
      "baseMinutes": 60,
      "extraBlockKm": 10,
      "extraBlockMinutes": 10
    },
    "requiredAttachmentChecklist": [
      { "id": 1, "code": "VEHICLE_DOCS", "label": "Giấy tờ xe (xe GSM/biển vàng bắt buộc đăng ký xe)" },
      { "id": 2, "code": "RSA_INCIDENT", "label": "Ảnh sự vụ trên RSA (giờ tạo, mã RSA, xe, vị trí)" },
      { "id": 3, "code": "GMAPS_KM", "label": "Ảnh km Google Maps" },
      { "id": 4, "code": "ODO_PHOTO", "label": "Ảnh ODO (đúng ODO, không phải Trip A/B, rõ nét)" },
      { "id": 5, "code": "DEFECT_MEDIA", "label": "Ảnh/video hiện trạng lỗi (thấy đồng thời thông tin xe và lỗi)" },
      { "id": 6, "code": "TOWING_MEDIA", "label": "Ảnh/video thực hiện cứu hộ (xe nằm trên xe cứu hộ)" },
      { "id": 7, "code": "ARRIVAL_DEALER", "label": "Ảnh xe về tới xưởng thấy nhận diện XDV" },
      { "id": 8, "code": "HANDOVER_RECORD", "label": "Biên bản giao nhận đủ 3 chữ ký (KH – XDV – ĐV cứu hộ)" },
      { "id": 9, "code": "EXTRA_COST_PROOF", "label": "Ảnh công việc phát sinh chi phí (cẩu, kéo hầm, con lăn... nếu có)" }
    ]
  },
  "tier2Lessons": {
    "defaultScanMonths": 6,
    "keywordGroups": [
      { "group": "Sai loại hình bảo hành / chiến dịch", "keywords": ["sai loại hình", "chiến dịch", "fam", "bhtc"], "ruleId": "WC-03" },
      { "group": "Thiếu báo cáo DTC thời điểm lỗi", "keywords": ["dtc", "chẩn đoán", "mã lỗi", "xóa lỗi"], "ruleId": "WC-07" },
      { "group": "Ảnh / thông số ODO không đạt", "keywords": ["odo", "trip", "số km bảo hành"], "ruleId": "WT-05 / WC-10" },
      { "group": "Sai km / tính sai phần > 10 km", "keywords": ["km", ">10 km", "đường sửa", "đi vòng", "vị trí", "google maps"], "ruleId": "WT-02 / WT-07" },
      { "group": "Không đạt thời gian tiếp cận nhưng tính phụ phí", "keywords": ["thời gian tiếp cận", "điều phối", "cao điểm", "đêm", "phụ phí", "lùi giờ"], "ruleId": "WT-06 / WT-12" },
      { "group": "Chi phí con lăn nhập sai ô / sai quy cách", "keywords": ["con lăn", "nhập sai ô"], "ruleId": "WT-08" },
      { "group": "Chi phí câu bình / phát sinh không hợp lệ", "keywords": ["câu bình", "phát sinh", "cẩu", "kéo"], "ruleId": "WT-09" },
      { "group": "Thiếu ảnh / video / biên bản / chữ ký", "keywords": ["ảnh", "video", "biên bản", "chữ ký", "quyết toán", "bckt", "báo cáo kỹ thuật"], "ruleId": "WC-07 / WT-10 / WT-11" },
      { "group": "Sai mã CCC / mã phụ tùng / giờ công", "keywords": ["ccc", "mã phụ tùng", "giờ công", "stp"], "ruleId": "WC-05 / WC-06 / WC-11" },
      { "group": "Quá hạn nộp / nộp lại", "keywords": ["quá hạn", "khóa", "trễ hạn"], "ruleId": "WC-02" }
    ],
    "seededCases": [
      {
        "type": "WC",
        "codes": ["WC-S42001-26-11-17-39-0001", "WC-S42001-26-11-14-48-0001", "WC-S42001-26-11-14-07-0001"],
        "issue": "BHTC: sai loại hình bảo hành (càng chữ I thuộc chiến dịch, kẹt bảng kê WCS-26-11-0001)",
        "ruleId": "WC-03 / WC-15"
      },
      {
        "type": "WC",
        "codes": ["WC-S42001-26-27-26-0001"],
        "issue": "Bổ sung DTC thời điểm lỗi",
        "ruleId": "WC-07"
      },
      {
        "type": "WT",
        "codes": ["WT-26-10-0022", "WT-26-10-0036", "WT-26-09-0040", "WT-26-09-0035", "WT-26-09-0020", "WT-26-09-0018", "WT-26-09-0017", "WT-26-09-0013", "WT-26-08-0002"],
        "issue": "Không đạt thời gian tiếp cận nhưng vẫn tính phụ phí điều phối / cao điểm / đêm",
        "ruleId": "WT-06"
      },
      {
        "type": "WT",
        "codes": ["WT-26-10-0031", "WT-26-09-0047", "WT-26-09-0039", "WT-26-09-0009", "WT-26-11-0007"],
        "issue": "Tính sai tiền phần km thứ 11 trở đi / khai km cao hơn thực tế",
        "ruleId": "WT-02 / WT-07"
      },
      {
        "type": "WT",
        "codes": ["WT-26-09-0049"],
        "issue": "Km khai lệch lớn so với vị trí RSA, nghi sai vị trí (Tân Quới – Vĩnh Long vs Tân Long – Đồng Tháp)",
        "ruleId": "WT-02 / WT-03"
      },
      {
        "type": "WT",
        "codes": ["WT-26-09-0013"],
        "issue": "Chi phí con lăn nhập sai ô",
        "ruleId": "WT-08"
      },
      {
        "type": "WT",
        "codes": ["WT-26-08-0002"],
        "issue": "Bị từ chối chi phí câu bình",
        "ruleId": "WT-09"
      },
      {
        "type": "WT",
        "codes": ["WT-26-11-0030"],
        "issue": "Check số km bảo hành",
        "ruleId": "WT-05"
      },
      {
        "type": "WT",
        "codes": ["WT-26-12-0001", "WT-26-11-0040", "WT-26-11-0037"],
        "issue": "Ảnh ODO không đạt; lệch km > ±2%; lùi giờ không có bằng chứng khách đồng ý",
        "ruleId": "WT-05 / WT-02 / WT-06"
      }
    ]
  },
  "opsControl": {
    "woScanMaxPages": 4,
    "woMissingWcLookbackDays": 30,
    "woMissingWcWarnDays": 0,
    "woMissingWcUrgentRemainingDays": 2,
    "woMissingWcMaxHydrate": 100,
    "woAgingWarnDays": 3,
    "woAgingRedDays": 5,
    "woAgingCriticalDays": 10,
    "returnedUrgentRemainingDays": 1,
    "retentionLookbackDays": 90,
    "kpiDefaultDays": 30
  },
  "parts": {
    "customOrderEndpoint": "purchase-orders",
    "customInventoryEndpoint": "",
    "candidateOrderEndpoints": [
      "purchase-orders",
      "parts/orders",
      "part-orders",
      "spare-parts/orders",
      "inventory/purchase-orders",
      "orders/parts"
    ],
    "candidateInventoryEndpoints": [
      "parts/inventory",
      "inventory/parts",
      "spare-parts/inventory",
      "parts/stock"
    ],
    "statusCodeMap": {},
    "activeEtaWindowDays": 21,
    "cutoffTime": {
      "vor": "14:30",
      "urgentVor": "15:30",
      "stock": "16:30"
    },
    "maxWaitDays": {
      "urgentVor": 2,
      "vor": 4,
      "stock": 10
    },
    "receivedUninstalledWarnDays": 2,
    "receivedUninstalledRedDays": 4,
    "duplicateWindowDays": 14,
    "routineMaintenanceKeywords": [
      "lọc gió",
      "lọc điều hòa",
      "gạt mưa",
      "nước rửa kính",
      "dầu phanh",
      "nước làm mát",
      "bảo dưỡng định kỳ"
    ]
  },
  "revenueReport": {
    "titlePrefix": "BÁO CÁO DỊCH VỤ PHỤ TÙNG XE VINFAST SADEC",
    "defaultVatMode": "excl_tax",
    "vatRate": 0.08,
    "woScanMaxPages": 20,
    "monthlyTargets": {
      "visitsTotal": 600,
      "visitsWarranty": 250,
      "visitsUpdatePm": null,
      "visitsRepair": 300,
      "visitsBodyPaint": 50,
      "revTotal": 1570000000,
      "revWarranty": 600000000,
      "revWarrantyParts": 500000000,
      "revWarrantyLabor": 100000000,
      "revUpdatePm": null,
      "revRepair": 300000000,
      "revRepairParts": 160000000,
      "revRepairLabor": 140000000,
      "revBodyPaint": 630000000,
      "revBodyPaintParts": 460000000,
      "revBodyPaintLabor": 170000000,
      "revInternal": 30000000,
      "revAccessories": 10000000,
      "revTires": null,
      "revCarcare": null
    },
    "cvdvPresets": [
      { "key": "chanh", "matchKeywords": ["chánh", "chanh"], "displayLabel": "DT CVDV Chánh", "monthlyTarget": 500000000 },
      { "key": "y", "matchKeywords": [" ý", "như ý", "văn ý", "minh ý", "quốc ý"], "displayLabel": "DT CVDV Ý", "monthlyTarget": 400000000 },
      { "key": "hoang_phuc", "matchKeywords": ["hoàng phúc", "hoang phuc"], "displayLabel": "DT CVDV Nguyễn Hoàng Phúc", "monthlyTarget": 250000000 },
      { "key": "thien", "matchKeywords": ["thiện", "thien"], "displayLabel": "DT CVDV Thiện", "monthlyTarget": 250000000 },
      { "key": "duy", "matchKeywords": ["duy"], "displayLabel": "DT CVDV Duy", "monthlyTarget": 250000000 }
    ],
    "keywords": {
      "updatePm": ["update", "cập nhật phần mềm", "cap nhat phan mem", "phần mềm", "software", "nâng cấp pm", "update pm", "ota", "mhu", "tbox", "ecu flash"],
      "bodyPaint": ["đồng sơn", "dong son", "body", "paint", "b&p", "bp", "sơn ", "gò ", "nắn ", "vật tư sơn", "bảo hiểm", "tai nạn", "va chạm", "trầy xước", "đánh bóng thân"],
      "internal": ["nội bộ", "noi bo", "internal", "pdi", "demo", "xe trưng bày", "xe công ty"],
      "accessories": ["phụ kiện", "phu kien", "accessory", "thảm lót", "camera hành trình", "bệ bước", "ốp trang trí", "bọc ghế", "dán phim"],
      "tires": ["vỏ xe", "vo xe", "lốp xe", "lop xe", "lốp ", "tire", "tyre", "michelin", "bridgestone", "kumho", "hankook", "goodyear", "continental"],
      "carcare": ["carcare", "car care", "chăm sóc xe", "phủ gầm", "phủ ceramic", "ceramic", "vệ sinh khoang máy", "vệ sinh nội thất", "rửa xe cao cấp", "khử mùi"]
    }
  },
  "vehicleStock": {
    "customInventoryEndpoint": "",
    "customOrderEndpoint": "",
    "customReceivableEndpoint": "",
    "maxPages": 10,
    "candidateInventoryEndpoints": [
      "sales/vehicle-inventory",
      "sales/vehicles",
      "sales/inventory",
      "sales/stock",
      "vehicle-inventory",
      "vehicles/inventory",
      "vehicles/stock",
      "inventory/vehicles",
      "dealer-vehicles",
      "sales/dealer-vehicles",
      "vehicles"
    ],
    "candidateOrderEndpoints": [
      "sales/vehicle-orders",
      "sales/orders",
      "sales/dealer-orders",
      "sales/wholesale-orders",
      "sales/allocations",
      "vehicle-orders",
      "dealer-orders",
      "wholesale-orders",
      "vehicle-purchase-orders"
    ],
    "candidateReceivableEndpoints": [
      "sales/receivable-reconciliations",
      "receivable-reconciliations",
      "sales/reconciliations",
      "dealer/sales/receivable-reconciliations",
      "finance/receivable-reconciliations"
    ]
  }
};

// === src/config.js ===
/**
 * Configuration constants & helpers.
 * Trong Node, đọc từ config/rules.json; khi build userscript, scripts/build.js nhúng CONFIG trực tiếp.
 */
const MISSING_DATA_LABEL = 'KHÔNG ĐỌC ĐƯỢC – cần kiểm tra tay';
const VERDICT = Object.freeze({
  OK: 'ĐỦ',
  NOT_OK: 'CHƯA ĐỦ',
  NEED_PHOTO: 'CẦN XEM ẢNH',
});
const SEVERITY = Object.freeze({
  RED: 'RED',
  YELLOW: 'YELLOW',
  GREEN: 'GREEN',
  INFO: 'INFO',
});
const DEFAULT_API_CONFIG = Object.freeze({
  baseUrl: 'https://dealer-portal-api.vinfast.com/api/',
  pageLimit: 50,
  maxConcurrency: 5,
  readOnlyStrict: true,
});
function normalizeBaseUrl(baseUrl) {
  const raw = String(baseUrl || DEFAULT_API_CONFIG.baseUrl).trim();
  return raw.endsWith('/') ? raw : `${raw}/`;
}

// === src/api.js ===
/**
 * DMS Read-Only API Client (CHỈ ĐỌC – GET ONLY).
 *
 * Ràng buộc bắt buộc:
 * 1. Chỉ cho phép phương thức GET. Mọi phương thức ghi (POST/PUT/PATCH/DELETE) đều bị chặn và ném lỗi.
 * 2. Không lưu, không nhập mật khẩu. Sử dụng cookie phiên đăng nhập qua fetch(..., { credentials: 'include' }).
 * 3. Đọc danh sách linh hoạt (data / data.items / items / rows / content).
 * 4. Phân trang đến hết (không dừng sớm ở 600 dòng), có chống lặp vô hạn nếu API bỏ qua tham số page.
 * 5. Giới hạn 5–6 request song song để tránh quá tải DMS.
 */

const FORBIDDEN_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);

/**
 * Xây dựng URL đầy đủ kèm query string.
 */
function buildApiUrl(baseUrl, endpoint, query = {}) {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanPath = String(endpoint || '').replace(/^\/+/, '');
  const url = new URL(cleanPath, cleanBase);

  for (const [key, value] of Object.entries(query || {})) {
    if (value === undefined || value === null || value === '') continue;
    url.searchParams.set(key, String(value));
  }

  return url.toString();
}

/**
 * Trích xuất mảng items và thông tin phân trang từ nhiều cấu trúc JSON khác nhau của DMS.
 */
function extractList(payload) {
  if (!payload) {
    return { items: [], total: null, totalPages: null, page: null, limit: null, shape: 'empty' };
  }

  if (Array.isArray(payload)) {
    return {
      items: payload,
      total: payload.length,
      totalPages: 1,
      page: 1,
      limit: payload.length,
      shape: 'root_array',
    };
  }

  const metaCandidates = [
    payload.meta,
    payload.pagination,
    payload.pageInfo,
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data.meta : null,
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data.pagination : null,
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : null,
    payload,
  ].filter(Boolean);

  const pickNumber = (keys) => {
    for (const src of metaCandidates) {
      for (const k of keys) {
        const val = src[k];
        if (typeof val === 'number' && Number.isFinite(val)) return val;
        if (typeof val === 'string' && /^\d+$/.test(val.trim())) return Number(val.trim());
      }
    }
    return null;
  };

  let items = null;
  let shape = 'unknown';

  if (Array.isArray(payload.data)) {
    items = payload.data;
    shape = 'data';
  } else if (payload.data && typeof payload.data === 'object') {
    if (Array.isArray(payload.data.items)) {
      items = payload.data.items;
      shape = 'data.items';
    } else if (Array.isArray(payload.data.rows)) {
      items = payload.data.rows;
      shape = 'data.rows';
    } else if (Array.isArray(payload.data.content)) {
      items = payload.data.content;
      shape = 'data.content';
    } else if (Array.isArray(payload.data.results)) {
      items = payload.data.results;
      shape = 'data.results';
    } else if (Array.isArray(payload.data.data)) {
      items = payload.data.data;
      shape = 'data.data';
    }
  }

  if (!items) {
    if (Array.isArray(payload.items)) {
      items = payload.items;
      shape = 'items';
    } else if (Array.isArray(payload.rows)) {
      items = payload.rows;
      shape = 'rows';
    } else if (Array.isArray(payload.content)) {
      items = payload.content;
      shape = 'content';
    } else if (Array.isArray(payload.results)) {
      items = payload.results;
      shape = 'results';
    }
  }

  const total = pickNumber(['total', 'totalItems', 'totalElements', 'totalCount', 'count']);
  const totalPages = pickNumber(['totalPages', 'pageCount', 'lastPage']);
  const page = pickNumber(['page', 'currentPage', 'pageNumber']);
  const limit = pickNumber(['limit', 'pageSize', 'perPage', 'size']);

  return {
    items: items || [],
    total,
    totalPages,
    page,
    limit,
    shape,
  };
}

function apiSleep(ms) {
  if (!ms || ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Chạy các tác vụ bất đồng bộ với giới hạn song song (mặc định 5, tối đa 6) và tùy chọn giãn nhịp giữa các lần gọi.
 */
async function mapWithConcurrency(
  items,
  worker,
  concurrency = DEFAULT_API_CONFIG.maxConcurrency,
  delayMs = 0
) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return [];

  const safeLimit = Math.max(1, Math.min(6, Number(concurrency) || 5));
  const results = new Array(list.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < list.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(list[current], current);
      if (delayMs > 0 && nextIndex < list.length) {
        await apiSleep(delayMs);
      }
    }
  }

  const workers = Array.from({ length: Math.min(safeLimit, list.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

/**
 * Tạo chữ ký ngắn của 1 trang để chống lặp vô hạn nếu API không hỗ trợ tham số page.
 */
function pageFingerprint(items) {
  if (!Array.isArray(items) || items.length === 0) return 'empty';
  const getId = (item) => {
    if (!item || typeof item !== 'object') return String(item);
    return String(
      item.id ??
      item._id ??
      item.claimNumber ??
      item.towingNumber ??
      item.workOrderNumber ??
      item.code ??
      item.number ??
      JSON.stringify(Object.keys(item).slice(0, 4))
    );
  };
  return `${items.length}:${getId(items[0])}:${getId(items[items.length - 1])}`;
}

/**
 * Tạo DMS API client chỉ đọc (GET-only), có tự động chờ & thử lại khi DMS giới hạn tốc độ (HTTP 429).
 */
function createDmsClient(options = {}) {
  const baseUrl = normalizeBaseUrl(options.baseUrl || DEFAULT_API_CONFIG.baseUrl);
  const defaultLimit = Number(options.pageLimit) || DEFAULT_API_CONFIG.pageLimit;
  const maxConcurrency = Math.max(1, Math.min(6, Number(options.maxConcurrency) || DEFAULT_API_CONFIG.maxConcurrency));
  const isCustomFetch = typeof options.fetchFn === 'function';
  const fetchFn = options.fetchFn || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  const retry429Max = Number(options.retry429Max ?? 3);
  const retry429BaseDelayMs = Number(options.retry429BaseDelayMs ?? (isCustomFetch ? 10 : 2500));
  const defaultPageDelayMs = Number(options.pageDelayMs ?? (isCustomFetch ? 0 : 350));

  if (!fetchFn) {
    throw new Error('Không tìm thấy hàm fetch(). Hãy chạy trong trình duyệt hoặc truyền fetchFn khi test.');
  }

  async function get(endpoint, query = {}, reqOptions = {}) {
    const requestedMethod = String(reqOptions.method || 'GET').toUpperCase();
    if (requestedMethod !== 'GET' || FORBIDDEN_METHODS.has(requestedMethod)) {
      throw new Error(`VI PHẠM RÀNG BUỘC CHỈ ĐỌC: Không được phép gọi phương thức ${requestedMethod} lên DMS.`);
    }

    const url = buildApiUrl(baseUrl, endpoint, query);
    const maxAttempts = 1 + Math.max(0, Number(reqOptions.retry429Max ?? retry429Max));
    const onRateLimitWait = typeof reqOptions.onRateLimitWait === 'function' ? reqOptions.onRateLimitWait : null;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const response = await fetchFn(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          ...(reqOptions.headers || {}),
        },
        signal: reqOptions.signal,
      });

      if (response.status === 429 && attempt < maxAttempts) {
        let waitMs = retry429BaseDelayMs * Math.pow(2, attempt - 1);
        const retryAfterRaw =
          response.headers && typeof response.headers.get === 'function' ? response.headers.get('retry-after') : null;
        if (retryAfterRaw && /^\d+$/.test(String(retryAfterRaw).trim())) {
          const parsedSec = Number(String(retryAfterRaw).trim());
          if (parsedSec > 0 && parsedSec <= 30) {
            waitMs = isCustomFetch ? Math.min(waitMs, 50) : parsedSec * 1000;
          }
        }
        if (onRateLimitWait) {
          onRateLimitWait({ endpoint, attempt, maxAttempts: maxAttempts - 1, waitMs });
        }
        await apiSleep(waitMs);
        continue;
      }

      if (!response.ok) {
        let bodyHint = '';
        try {
          const text = await response.text();
          bodyHint = text ? text.slice(0, 180).replace(/\s+/g, ' ') : '';
        } catch (_) {
          bodyHint = '';
        }
        const err = new Error(`DMS GET ${endpoint} thất bại (HTTP ${response.status})${bodyHint ? `: ${bodyHint}` : ''}`);
        err.status = response.status;
        err.endpoint = endpoint;
        err.url = url;
        throw err;
      }

      const contentType = response.headers && typeof response.headers.get === 'function'
        ? (response.headers.get('content-type') || '')
        : 'application/json';

      if (contentType.includes('application/json') || typeof response.json === 'function') {
        return response.json();
      }
      return response.text();
    }
  }

  /**
   * Phân trang toàn bộ danh sách cho tới khi hết dữ liệu, có giãn nhịp chống HTTP 429
   * và hỗ trợ trả về phần dữ liệu đã đọc được nếu DMS vẫn chặn 429 sau các lần thử lại.
   */
  async function getAllPages(endpoint, query = {}, opts = {}) {
    const limit = Number(opts.limit || query.limit || defaultLimit);
    const startPage = Number(opts.startPage || 1);
    const maxPages = opts.maxPages === undefined ? Infinity : Number(opts.maxPages);
    const pageDelayMs = Number(opts.pageDelayMs ?? defaultPageDelayMs);
    const stopOnRateLimit = Boolean(opts.stopOnRateLimit);
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
    const shouldStop = typeof opts.shouldStop === 'function' ? opts.shouldStop : null;

    const allItems = [];
    let page = startPage;
    let prevFingerprint = null;
    let lastMeta = null;
    let firstRawPayload = null;
    let rateLimited = false;

    while (page - startPage < maxPages) {
      if (page > startPage && pageDelayMs > 0) {
        await apiSleep(pageDelayMs);
      }
      let payload;
      try {
        payload = await get(endpoint, { ...query, page, limit }, opts);
      } catch (err) {
        if (err?.status === 429 && stopOnRateLimit && allItems.length > 0) {
          rateLimited = true;
          break;
        }
        throw err;
      }
      if (page === startPage) firstRawPayload = payload;

      const parsed = extractList(payload);
      lastMeta = parsed;

      if (parsed.items.length === 0) break;

      const fp = pageFingerprint(parsed.items);
      if (prevFingerprint && fp === prevFingerprint) {
        break;
      }
      prevFingerprint = fp;

      allItems.push(...parsed.items);

      if (onProgress) {
        onProgress({ endpoint, page, fetchedPageCount: parsed.items.length, totalCollected: allItems.length, meta: parsed });
      }

      if (shouldStop && shouldStop({ items: allItems, page, lastPageItems: parsed.items, meta: parsed })) {
        break;
      }

      if (parsed.totalPages !== null && page >= parsed.totalPages) break;
      if (parsed.total !== null && allItems.length >= parsed.total) break;
      if (parsed.items.length < limit) break;

      page += 1;
    }

    return {
      items: allItems,
      pagesFetched: page - startPage + (allItems.length > 0 ? 1 : 0),
      lastMeta,
      firstRawPayload,
      rateLimited,
    };
  }

  return {
    baseUrl,
    maxConcurrency,
    get,
    getAllPages,
    mapWithConcurrency: (items, worker, limit = maxConcurrency, delayMs = 0) =>
      mapWithConcurrency(items, worker, limit, delayMs),

    // Endpoints DMS đã xác nhận
    getWarrantyClaimsPage: (query = {}) => get('warranty/claims', { limit: defaultLimit, ...query }),
    getAllWarrantyClaims: (query = {}, opts = {}) => getAllPages('warranty/claims', query, opts),
    getWarrantyClaimDetail: (id) => get(`warranty/claims/${encodeURIComponent(id)}`),

    getTechnicianReportDetail: (id) => get(`detail-technician-reports/${encodeURIComponent(id)}`),

    getClaimSubmissionsPage: (query = {}) => get('warranty/claim-submissions', { limit: defaultLimit, ...query }),
    getAllClaimSubmissions: (query = {}, opts = {}) => getAllPages('warranty/claim-submissions', query, opts),
    getClaimSubmissionDetail: (id) => get(`warranty/claim-submissions/${encodeURIComponent(id)}`),

    getTowingsPage: (query = {}) => get('warranty/towings', { limit: defaultLimit, ...query }),
    getAllTowings: (query = {}, opts = {}) => getAllPages('warranty/towings', query, opts),
    getTowingDetail: (id) => get(`warranty/towings/${encodeURIComponent(id)}`),

    getWorkOrders: (query = {}) => get('work-orders', { limit: defaultLimit, ...query }),
    getAllWorkOrders: (query = {}, opts = {}) => getAllPages('work-orders', query, opts),
    getWorkOrderDetail: (id) => get(`work-orders/${encodeURIComponent(id)}`),

    getAssetsByVin: (vin) => get('assets', { search: vin }),
  };
}

// === src/dump-sample.js ===
/**
 * BƯỚC 0 – KHÁM PHÁ DỮ LIỆU DMS (dumpSample)
 *
 * Chức năng:
 * 1. Lấy 3 WC và 3 WT (mỗi loại cố gắng chọn đủ: 1 đã duyệt, 1 chờ cấp 1, 1 bị trả về).
 * 2. Lấy thêm 1 mẫu dữ liệu liên kết: WO, Báo cáo kỹ thuật, Asset (theo VIN), Bảng kê WCS.
 * 3. Sinh cây key / kiểu dữ liệu (schema tree) đã ẩn toàn bộ thông tin cá nhân (SĐT, CCCD, email, tên KH, địa chỉ, URL có token).
 * 4. Thống kê các giá trị enum trạng thái / loại hình / cấp duyệt thực tế để lập bảng mapping chính xác.
 *
 * Tuyệt đối CHỈ ĐỌC (GET), không tải file/ảnh.
 */

const PII_KEY_PATTERNS = [
  /phone/i,
  /mobile/i,
  /\btel\b/i,
  /telephone/i,
  /\bsdt\b/i,
  /hotline/i,
  /fax/i,
  /cccd/i,
  /cmnd/i,
  /idcard/i,
  /id_card/i,
  /identity/i,
  /citizen/i,
  /passport/i,
  /email/i,
  /address/i,
  /diachi/i,
  /dia_chi/i,
  /street/i,
  /bank/i,
  /accountnumber/i,
  /account_number/i,
  /taxcode/i,
  /tax_code/i,
  /\bmst\b/i,
  /customername/i,
  /customer_name/i,
  /ownername/i,
  /owner_name/i,
  /drivername/i,
  /driver_name/i,
  /contactname/i,
  /contact_name/i,
  /callername/i,
  /caller_name/i,
  /receivername/i,
  /receiver_name/i,
  /buyername/i,
  /buyer_name/i,
  /fullname/i,
  /full_name/i,
  /token/i,
  /secret/i,
  /password/i,
  /signature/i,
];

const PERSON_OR_NOTE_KEY_PATTERNS = [
  /advisorname/i,
  /advisor_name/i,
  /approvername/i,
  /approver_name/i,
  /createdby/i,
  /created_by/i,
  /updatedby/i,
  /updated_by/i,
  /username/i,
  /user_name/i,
  /technicianname/i,
  /technician_name/i,
  /comment/i,
  /note/i,
  /remark/i,
  /reason/i,
  /description/i,
  /customerrequest/i,
  /customer_request/i,
  /location/i,
  /pickup/i,
  /dropoff/i,
];

const SAFE_ENUM_KEY_PATTERNS = [
  /status$/i,
  /^status/i,
  /state$/i,
  /^state/i,
  /type$/i,
  /^type/i,
  /level$/i,
  /step$/i,
  /stage$/i,
  /action$/i,
  /role$/i,
  /category$/i,
  /currency$/i,
  /unit$/i,
  /method$/i,
  /source$/i,
  /mimetype/i,
  /contenttype/i,
  /filetype/i,
  /documenttype/i,
  /approval/i,
];

const VIN_KEY_PATTERN = /(^|_)vin$/i;
const PLATE_KEY_PATTERN = /(license_?plate|plate_?number|plateNo|bien_?so)/i;
const URL_KEY_PATTERN = /(url|link|href|path|src|fileUrl|attachmentUrl|downloadUrl)/i;

const VN_PHONE_REGEX = /(?:\+?84|0)(?:3|5|7|8|9)\d{7,8}\b/;
const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const ID_NUMBER_REGEX = /\b\d{9}\b|\b\d{12}\b/;
const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DMY_DATE_REGEX = /^\d{1,2}\/\d{1,2}\/\d{4}/;
const URL_VALUE_REGEX = /^https?:\/\//i;
const VIN_VALUE_REGEX = /^[A-HJ-NPR-Z0-9]{17}$/i;
function isPiiKey(key) {
  if (!key) return false;
  return PII_KEY_PATTERNS.some((re) => re.test(String(key)));
}
function isSafeEnumKey(key) {
  if (!key) return false;
  if (isPiiKey(key)) return false;
  if (/name$|comment|note|reason|description|date|time|at$|id$|url|path/i.test(String(key))) {
    return false;
  }
  return SAFE_ENUM_KEY_PATTERNS.some((re) => re.test(String(key)));
}
function containsSensitivePattern(text) {
  const s = String(text || '');
  return VN_PHONE_REGEX.test(s) || EMAIL_REGEX.test(s) || ID_NUMBER_REGEX.test(s);
}

/**
 * Ẩn dữ liệu cá nhân, chỉ giữ kiểu / khuôn dạng để lập mapping.
 */
function describeSafeValue(key, value) {
  if (value === null) return { type: 'null', sample: null };
  if (value === undefined) return { type: 'undefined', sample: undefined };

  const jsType = typeof value;
  if (jsType === 'boolean') return { type: 'boolean', sample: value };

  if (jsType === 'number') {
    if (isPiiKey(key)) return { type: 'number', sample: '[REDACTED_NUMBER]' };
    if (value > 1e12 && value < 2e13) return { type: 'number(epoch_ms)', sample: '<EPOCH_MS>' };
    if (isSafeEnumKey(key) && Number.isInteger(value) && value >= -10 && value <= 100) {
      return { type: 'number', sample: value, isEnum: true };
    }
    return { type: 'number', sample: Number.isInteger(value) ? '<int>' : '<float>' };
  }

  if (jsType !== 'string') {
    return { type: jsType, sample: `<${jsType}>` };
  }

  const trimmed = value.trim();
  if (trimmed === '') return { type: 'string', sample: '<empty>' };

  if (isPiiKey(key)) {
    return { type: 'string', sample: '[REDACTED_PII]' };
  }

  if (VIN_KEY_PATTERN.test(key) || VIN_VALUE_REGEX.test(trimmed)) {
    return { type: 'string(vin)', sample: `<VIN:${trimmed.length}>` };
  }

  if (PLATE_KEY_PATTERN.test(key)) {
    return { type: 'string(plate)', sample: `<PLATE:${trimmed.length}>` };
  }

  if (URL_KEY_PATTERN.test(key) || URL_VALUE_REGEX.test(trimmed)) {
    const extMatch = trimmed.split('?')[0].match(/(\.[a-z0-9]{2,5})$/i);
    return { type: 'string(url)', sample: extMatch ? `<URL ext=${extMatch[1].toLowerCase()}>` : '<URL>' };
  }

  if (ISO_DATETIME_REGEX.test(trimmed)) {
    return { type: 'string(iso_datetime)', sample: '<ISO_DATETIME>' };
  }

  if (DATE_ONLY_REGEX.test(trimmed)) {
    return { type: 'string(date_ymd)', sample: '<YYYY-MM-DD>' };
  }

  if (DMY_DATE_REGEX.test(trimmed)) {
    return { type: 'string(date_dmy)', sample: '<DD/MM/YYYY>' };
  }

  if (containsSensitivePattern(trimmed)) {
    return { type: 'string', sample: '[REDACTED_PATTERN]' };
  }

  if (PERSON_OR_NOTE_KEY_PATTERNS.some((re) => re.test(String(key)))) {
    return { type: 'string', sample: `<TEXT len=${trimmed.length}>` };
  }

  if (isSafeEnumKey(key) && trimmed.length <= 60) {
    return { type: 'string', sample: trimmed, isEnum: true };
  }

  // Mã nghiệp vụ (WC-, WT-, WO-, RSA, FAM, CCC, mã phụ tùng) -> chỉ giữ pattern, không giữ số cụ thể nhạy cảm
  if (/^(WC|WT|WCS|WO|S42001)/i.test(trimmed)) {
    const prefix = trimmed.split('-').slice(0, 2).join('-');
    return { type: 'string(code)', sample: `${prefix}-*** (len=${trimmed.length})` };
  }

  return { type: 'string', sample: `<STRING len=${trimmed.length}>` };
}

/**
 * Hợp nhất schema từ nhiều mẫu JSON thành 1 cây key/kiểu dữ liệu duy nhất.
 */
function buildSchemaTree(samples, options = {}) {
  const maxDepth = Number(options.maxDepth || 8);
  const maxArrayScan = Number(options.maxArrayScan || 10);

  function mergeNode(target, key, value, depth) {
    if (!target) {
      target = { types: new Set(), count: 0 };
    }
    target.count += 1;

    if (value === null) {
      target.types.add('null');
      return target;
    }

    if (Array.isArray(value)) {
      target.types.add('array');
      target.minLen = target.minLen === undefined ? value.length : Math.min(target.minLen, value.length);
      target.maxLen = target.maxLen === undefined ? value.length : Math.max(target.maxLen, value.length);

      if (depth < maxDepth && value.length > 0) {
        const slice = value.slice(0, maxArrayScan);
        for (const item of slice) {
          target.items = mergeNode(target.items, `${key}[]`, item, depth + 1);
        }
      }
      return target;
    }

    if (typeof value === 'object') {
      target.types.add('object');
      if (depth < maxDepth) {
        if (!target.properties) target.properties = {};
        for (const [childKey, childVal] of Object.entries(value)) {
          target.properties[childKey] = mergeNode(target.properties[childKey], childKey, childVal, depth + 1);
        }
      }
      return target;
    }

    const desc = describeSafeValue(key, value);
    target.types.add(desc.type);
    if (desc.isEnum) {
      if (!target.enumSamples) target.enumSamples = new Set();
      if (target.enumSamples.size < 25) target.enumSamples.add(desc.sample);
    } else if (desc.sample !== undefined && desc.sample !== null) {
      if (!target.formats) target.formats = new Set();
      if (target.formats.size < 4) target.formats.add(String(desc.sample));
    }
    return target;
  }

  function finalizeNode(node, parentCount) {
    if (!node) return null;
    const types = Array.from(node.types).sort();
    const out = {
      type: types.length === 1 ? types[0] : types,
    };

    if (parentCount && node.count < parentCount) {
      out.presentIn = `${node.count}/${parentCount}`;
    }

    if (node.enumSamples && node.enumSamples.size > 0) {
      out.enumSamples = Array.from(node.enumSamples);
    } else if (node.formats && node.formats.size > 0) {
      const arr = Array.from(node.formats);
      out.format = arr.length === 1 ? arr[0] : arr;
    }

    if (node.types.has('array')) {
      out.arrayLength = { min: node.minLen ?? 0, max: node.maxLen ?? 0 };
      if (node.items) {
        out.items = finalizeNode(node.items, null);
      }
    }

    if (node.properties) {
      out.properties = {};
      const sortedKeys = Object.keys(node.properties).sort();
      for (const k of sortedKeys) {
        out.properties[k] = finalizeNode(node.properties[k], node.count);
      }
    }

    return out;
  }

  const validSamples = (samples || []).filter((s) => s !== undefined && s !== null);
  if (validSamples.length === 0) return null;

  let root = null;
  for (const sample of validSamples) {
    root = mergeNode(root, 'root', sample, 0);
  }
  return finalizeNode(root, validSamples.length);
}

/**
 * Gỡ wrapper { data: ... } của API detail nếu có, đồng thời ghi lại top-level keys.
 */
function unwrapDetail(payload) {
  if (!payload || typeof payload !== 'object') {
    return { topLevelKeys: [], record: payload };
  }
  const topLevelKeys = Object.keys(payload);
  if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
    return { topLevelKeys, record: payload.data };
  }
  if (payload.item && typeof payload.item === 'object' && !Array.isArray(payload.item)) {
    return { topLevelKeys, record: payload.item };
  }
  return { topLevelKeys, record: payload };
}

/**
 * Trích xuất các chuỗi trạng thái / cấp duyệt trên 1 bản ghi để phân loại bucket.
 */
function collectStatusText(record) {
  if (!record || typeof record !== 'object') return '';
  const parts = [];
  for (const [k, v] of Object.entries(record)) {
    if (v === null || v === undefined) continue;
    if (/status|state|level|step|stage|approval/i.test(k)) {
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        parts.push(`${k}:${v}`);
      } else if (typeof v === 'object' && !Array.isArray(v)) {
        for (const [ck, cv] of Object.entries(v)) {
          if (typeof cv === 'string' || typeof cv === 'number') parts.push(`${k}.${ck}:${cv}`);
        }
      }
    }
  }
  if (Array.isArray(record.approvalHistory)) {
    for (const h of record.approvalHistory) {
      if (h && typeof h === 'object') {
        for (const [hk, hv] of Object.entries(h)) {
          if (/status|action|decision|level|step/i.test(hk) && (typeof hv === 'string' || typeof hv === 'number')) {
            parts.push(`hist.${hk}:${hv}`);
          }
        }
      }
    }
  }
  return parts.join(' | ').toLowerCase();
}

/**
 * Phân loại 1 bản ghi vào 1 trong 3 nhóm Bước 0:
 * - approved (đã duyệt)
 * - pendingLevel1 (chờ duyệt cấp 1)
 * - rejected (bị trả về / từ chối / khóa)
 */
function classifyRecordBucket(record) {
  const text = collectStatusText(record);
  if (!text) return 'other';

  const isRejected =
    /(reject|return|declin|rework|revision|locked|cancel|trả về|tra_ve|từ chối|tu_choi|khóa|khoa)/i.test(text);
  if (isRejected) return 'rejected';

  const isPendingL1 =
    /(pending.*(1|l1|tier1|level_?1|dealer|cap_?1)|waiting.*(1|l1|dealer|approval)|level_?1|tier_?1|cap_?1|cấp 1|chờ duyệt cấp 1|dealer_review|dealer_pending|submitted|in_review|pending_approval|waiting_approval)/i.test(
      text
    );
  if (isPendingL1) return 'pendingLevel1';

  const isApproved =
    /(approved|completed|settled|paid|closed|accepted|đã duyệt|da_duyet|hoàn thành|hoan_thanh)/i.test(text);
  if (isApproved) return 'approved';

  if (/pending|waiting|open|new|draft|chờ/i.test(text)) {
    return 'pendingLevel1';
  }

  return 'other';
}

/**
 * Chọn 3 mẫu tiêu biểu: 1 approved, 1 pendingLevel1, 1 rejected.
 * Nếu thiếu bucket nào, bù bằng các bản ghi có status khác biệt để luôn lấy đủ tối đa 3 mẫu đa dạng.
 */
function selectThreeSamples(items) {
  const buckets = {
    approved: null,
    pendingLevel1: null,
    rejected: null,
  };

  for (const item of items || []) {
    const bucket = classifyRecordBucket(item);
    if (bucket in buckets && !buckets[bucket]) {
      buckets[bucket] = item;
    }
    if (buckets.approved && buckets.pendingLevel1 && buckets.rejected) break;
  }

  const selected = [];
  const usedIds = new Set();
  const seenStatusTexts = new Set();

  const getKeyId = (item) => item?.id ?? item?._id ?? item?.claimNumber ?? item?.towingNumber ?? item?.code ?? JSON.stringify(item).slice(0, 80);

  for (const bucketName of ['approved', 'pendingLevel1', 'rejected']) {
    const rec = buckets[bucketName];
    if (rec) {
      const id = getKeyId(rec);
      if (!usedIds.has(id)) {
        usedIds.add(id);
        seenStatusTexts.add(collectStatusText(rec));
        selected.push({ bucket: bucketName, exactMatch: true, record: rec });
      }
    }
  }

  // Fallback: nếu thiếu bucket, lấy thêm mẫu có status khác nhau
  for (const item of items || []) {
    if (selected.length >= 3) break;
    const id = getKeyId(item);
    if (usedIds.has(id)) continue;
    const st = collectStatusText(item);
    if (!seenStatusTexts.has(st) || selected.length < 3) {
      usedIds.add(id);
      seenStatusTexts.add(st);
      selected.push({ bucket: 'fallback_diverse', exactMatch: false, record: item });
    }
  }

  return {
    selected,
    bucketCoverage: {
      approved: Boolean(buckets.approved),
      pendingLevel1: Boolean(buckets.pendingLevel1),
      rejected: Boolean(buckets.rejected),
    },
  };
}

/**
 * Thống kê toàn bộ giá trị enum của các trường status / type / level trên danh sách đã quét.
 */
function collectDistinctEnums(items) {
  const map = {};
  for (const item of items || []) {
    if (!item || typeof item !== 'object') continue;
    for (const [key, value] of Object.entries(item)) {
      if (!isSafeEnumKey(key)) continue;
      if (value === null || value === undefined) continue;
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') continue;
      if (typeof value === 'string' && (value.length > 60 || containsSensitivePattern(value))) continue;
      if (!map[key]) map[key] = new Set();
      if (map[key].size < 40) map[key].add(value);
    }
  }

  const out = {};
  for (const key of Object.keys(map).sort()) {
    out[key] = Array.from(map[key]);
  }
  return out;
}

/**
 * Tìm ID thực tế của một bản ghi WC/WT/WCS/WO để gọi endpoint detail.
 */
function pickRecordId(record) {
  if (!record || typeof record !== 'object') return null;
  for (const key of ['id', '_id', 'claimId', 'towingId', 'workOrderId', 'submissionId', 'uuid']) {
    if (record[key] !== undefined && record[key] !== null && String(record[key]).trim() !== '') {
      return record[key];
    }
  }
  return null;
}

/**
 * Tìm sâu 1 giá trị khớp danh sách tên key ưu tiên (dùng để lấy liên kết WO / BCKT / VIN).
 */
function findFirstField(obj, candidateKeys, maxDepth = 4) {
  const keySet = new Set(candidateKeys.map((k) => k.toLowerCase()));
  const queue = [{ node: obj, depth: 0 }];
  while (queue.length > 0) {
    const { node, depth } = queue.shift();
    if (!node || typeof node !== 'object' || depth > maxDepth) continue;
    if (Array.isArray(node)) {
      for (const el of node.slice(0, 5)) queue.push({ node: el, depth: depth + 1 });
      continue;
    }
    for (const [k, v] of Object.entries(node)) {
      if (keySet.has(k.toLowerCase()) && v !== null && v !== undefined && String(v).trim() !== '') {
        if (typeof v === 'string' || typeof v === 'number') return v;
      }
      if (v && typeof v === 'object') {
        queue.push({ node: v, depth: depth + 1 });
      }
    }
  }
  return null;
}

/**
 * Chạy Bước 0: dumpSample()
 *
 * @param {object} options
 * @param {object} [options.client] - DMS client tạo từ createDmsClient()
 * @param {string} [options.baseUrl] - Base URL API DMS
 * @param {Function} [options.fetchFn] - Fetch function (dùng cho unit test)
 * @param {number} [options.maxScanPages=5] - Số trang tối đa quét khi tìm đủ 3 bucket
 * @param {Function} [options.onLog] - Callback log tiến độ
 */
async function dumpSample(options = {}) {
  const client = options.client || createDmsClient({
    baseUrl: options.baseUrl,
    fetchFn: options.fetchFn,
    maxConcurrency: options.maxConcurrency || 5,
  });
  const maxScanPages = Number(options.maxScanPages || 5);
  const log = typeof options.onLog === 'function' ? options.onLog : (msg) => console.log(`[Step0] ${msg}`);
  const errors = [];

  async function inspectEntity(label, listFetcher, detailFetcher) {
    log(`Đang quét danh sách ${label} (tối đa ${maxScanPages} trang để tìm đủ 3 nhóm trạng thái)...`);
    let listRes;
    try {
      listRes = await listFetcher({
        maxPages: maxScanPages,
        shouldStop: ({ items }) => {
          const { bucketCoverage } = selectThreeSamples(items);
          return bucketCoverage.approved && bucketCoverage.pendingLevel1 && bucketCoverage.rejected;
        },
        onProgress: ({ page, totalCollected }) => {
          log(`${label}: đã đọc trang ${page} (${totalCollected} bản ghi)`);
        },
      });
    } catch (err) {
      errors.push({ step: `${label}_list`, message: err.message, status: err.status || null });
      return { error: err.message, status: err.status || null };
    }

    const items = listRes.items || [];
    const { selected, bucketCoverage } = selectThreeSamples(items);
    const distinctEnums = collectDistinctEnums(items);

    log(
      `${label}: chọn ${selected.length} mẫu (approved=${bucketCoverage.approved}, pendingLevel1=${bucketCoverage.pendingLevel1}, rejected=${bucketCoverage.rejected}). Đang tải chi tiết...`
    );

    const detailResults = await client.mapWithConcurrency(selected, async (entry) => {
      const id = pickRecordId(entry.record);
      if (!id) {
        errors.push({ step: `${label}_detail`, message: 'Không tìm thấy trường id trên bản ghi danh sách.' });
        return { bucket: entry.bucket, exactMatch: entry.exactMatch, detail: null, topLevelKeys: [] };
      }
      try {
        const raw = await detailFetcher(id);
        const unwrapped = unwrapDetail(raw);
        return {
          bucket: entry.bucket,
          exactMatch: entry.exactMatch,
          topLevelKeys: unwrapped.topLevelKeys,
          detail: unwrapped.record,
        };
      } catch (err) {
        errors.push({ step: `${label}_detail`, message: err.message, status: err.status || null });
        return { bucket: entry.bucket, exactMatch: entry.exactMatch, detail: null, error: err.message };
      }
    });

    const detailRecords = detailResults.map((r) => r.detail).filter(Boolean);

    return {
      listMeta: {
        scannedCount: items.length,
        pagesFetched: listRes.pagesFetched,
        listPayloadShape: listRes.lastMeta?.shape || 'unknown',
        rawTopLevelKeys: listRes.firstRawPayload && typeof listRes.firstRawPayload === 'object'
          ? Object.keys(listRes.firstRawPayload)
          : [],
        paginationInfo: {
          total: listRes.lastMeta?.total ?? null,
          totalPages: listRes.lastMeta?.totalPages ?? null,
          limit: listRes.lastMeta?.limit ?? null,
        },
        distinctEnums,
      },
      selectedBuckets: bucketCoverage,
      sampleBucketsDetail: detailResults.map((r) => ({
        bucket: r.bucket,
        exactMatch: r.exactMatch,
        detailLoaded: Boolean(r.detail),
        detailWrapperKeys: r.topLevelKeys || [],
        error: r.error || null,
      })),
      listItemSchema: buildSchemaTree(selected.map((s) => s.record)),
      detailSchema: buildSchemaTree(detailRecords),
      _rawDetailsForLinking: detailRecords,
    };
  }

  const wc = await inspectEntity(
    'WC (warranty/claims)',
    (opts) => client.getAllWarrantyClaims({}, opts),
    (id) => client.getWarrantyClaimDetail(id)
  );

  const wt = await inspectEntity(
    'WT (warranty/towings)',
    (opts) => client.getAllTowings({}, opts),
    (id) => client.getTowingDetail(id)
  );

  // Khám phá 1 mẫu cho các endpoint liên kết (WO, BCKT, Asset, WCS)
  const linked = {
    workOrder: null,
    technicianReport: null,
    asset: null,
    claimSubmission: null,
  };

  const allDetails = [
    ...(wc._rawDetailsForLinking || []),
    ...(wt._rawDetailsForLinking || []),
  ];

  // 1. Work Order liên kết
  const sampleWoId = findFirstField(allDetails, ['workOrderId', 'woId', 'work_order_id']);
  const sampleWoNumber = findFirstField(allDetails, ['workOrderNumber', 'woNumber', 'work_order_number']);
  if (sampleWoId || sampleWoNumber) {
    try {
      log('Đang kiểm tra 1 mẫu Work Order liên kết...');
      if (sampleWoId) {
        const raw = await client.getWorkOrderDetail(sampleWoId);
        const unwrapped = unwrapDetail(raw);
        linked.workOrder = {
          source: 'work-orders/{id}',
          topLevelKeys: unwrapped.topLevelKeys,
          schema: buildSchemaTree([unwrapped.record]),
        };
      } else {
        const raw = await client.getWorkOrders({ search: sampleWoNumber, limit: 5 });
        const parsed = extractList(raw);
        linked.workOrder = {
          source: 'work-orders?search=',
          listShape: parsed.shape,
          schema: buildSchemaTree(parsed.items.slice(0, 1)),
        };
      }
    } catch (err) {
      errors.push({ step: 'linked_workOrder', message: err.message, status: err.status || null });
    }
  }

  // 2. Báo cáo kỹ thuật (DTR) liên kết
  let sampleTechReportId = findFirstField(wc._rawDetailsForLinking || [], [
    'dealerTechnicianReportId',
    'detailTechnicianReportId',
    'detailTechnicalReportId',
    'technicianReportId',
    'techReportId',
    'technicalReportId',
    'bcktId',
  ]);
  if (!sampleTechReportId) {
    for (const d of wc._rawDetailsForLinking || []) {
      if (d?.detailTechnicalReport?.id) {
        sampleTechReportId = d.detailTechnicalReport.id;
        break;
      }
    }
  }
  if (sampleTechReportId) {
    try {
      log(`Đang kiểm tra 1 mẫu Báo cáo kỹ thuật DTR (${sampleTechReportId})...`);
      const raw = await client.getTechnicianReportDetail(sampleTechReportId);
      const unwrapped = unwrapDetail(raw);
      linked.technicianReport = {
        source: 'detail-technician-reports/{id}',
        topLevelKeys: unwrapped.topLevelKeys,
        schema: buildSchemaTree([unwrapped.record]),
      };
    } catch (err) {
      errors.push({ step: 'linked_technicianReport', message: err.message, status: err.status || null });
    }
  } else {
    linked.technicianReport = { note: 'Chưa thấy key dealerTechnicianReportId trong 3 WC mẫu.' };
  }

  // 3. Asset theo VIN
  const sampleVin = findFirstField(allDetails, ['vin', 'vehicleVin', 'chassisNumber']);
  if (sampleVin && typeof sampleVin === 'string') {
    try {
      log('Đang kiểm tra 1 mẫu Asset theo VIN...');
      const raw = await client.getAssetsByVin(sampleVin);
      const parsed = extractList(raw);
      const unwrapped = parsed.items.length > 0 ? parsed.items.slice(0, 1) : [unwrapDetail(raw).record];
      linked.asset = {
        source: 'assets?search=VIN',
        listShape: parsed.shape,
        schema: buildSchemaTree(unwrapped),
      };
    } catch (err) {
      errors.push({ step: 'linked_asset', message: err.message, status: err.status || null });
    }
  }

  // 4. Bảng kê WCS
  try {
    log('Đang kiểm tra 1 mẫu Bảng kê WCS (warranty/claim-submissions)...');
    const rawList = await client.getClaimSubmissionsPage({ page: 1, limit: 5 });
    const parsed = extractList(rawList);
    const firstWcs = parsed.items[0] || null;
    let detailSchema = null;
    let detailTopKeys = [];
    if (firstWcs) {
      const wcsId = pickRecordId(firstWcs);
      if (wcsId) {
        const rawDetail = await client.getClaimSubmissionDetail(wcsId);
        const unwrapped = unwrapDetail(rawDetail);
        detailTopKeys = unwrapped.topLevelKeys;
        detailSchema = buildSchemaTree([unwrapped.record]);
      }
    }
    linked.claimSubmission = {
      source: 'warranty/claim-submissions',
      listShape: parsed.shape,
      scannedCount: parsed.items.length,
      distinctEnums: collectDistinctEnums(parsed.items),
      listItemSchema: buildSchemaTree(parsed.items.slice(0, 2)),
      detailTopLevelKeys: detailTopKeys,
      detailSchema,
    };
  } catch (err) {
    errors.push({ step: 'linked_claimSubmission', message: err.message, status: err.status || null });
  }

  // Xóa dữ liệu thô tạm trước khi trả ra báo cáo
  delete wc._rawDetailsForLinking;
  delete wt._rawDetailsForLinking;

  const report = {
    meta: {
      project: 'tro-ly-duyet-cap-1-s42001',
      dealerCode: 'S42001',
      step: 'Step 0 - Data Discovery (dumpSample)',
      generatedAt: new Date().toISOString(),
      apiBase: client.baseUrl,
      readOnlyGetOnly: true,
      piiRedacted: true,
    },
    wc,
    wt,
    linked,
    errors,
  };

  log('Hoàn tất dumpSample() Bước 0! Toàn bộ dữ liệu nhạy cảm đã được ẩn.');
  return report;
}

// === src/normalize.js ===
/**
 * Bộ chuẩn hóa dữ liệu DMS (đã ánh xạ theo JSON thực tế của VinFast S42001 từ Bước 0 dumpSample).
 *
 * Nguyên tắc:
 * - Ưu tiên chính xác các key thật của VinFast DMS (warrantyClaimNumber, dealerTechnicianReportId,
 *   detailTechnicalReport.id, wtCode, rsaNumber, rsaCreatedDate, rescuerArrivalTime, distanceTraveled,
 *   documents[].sourceUrl, approvalDetails[], ...), vẫn giữ fallback linh hoạt.
 * - Không bao giờ viết tắt họ tên CVDV.
 * - Trường không đọc được trả về null để Rule Engine ghi rõ "KHÔNG ĐỌC ĐƯỢC – cần kiểm tra tay".
 */
function pickFirst(obj, paths) {
  if (!obj || typeof obj !== 'object') return null;
  for (const path of paths) {
    const parts = path.split('.');
    let cur = obj;
    let found = true;
    for (const part of parts) {
      if (cur && typeof cur === 'object' && part in cur && cur[part] !== undefined && cur[part] !== null && cur[part] !== '') {
        cur = cur[part];
      } else {
        found = false;
        break;
      }
    }
    if (found) return cur;
  }
  return null;
}
function toNumberOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/[^\d.,-]/g, '').replace(/,/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}
function toDateOrNull(val) {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  if (typeof val === 'number') {
    const d = new Date(val > 1e12 ? val : val * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(val).trim();
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (dmy) {
    const [, dd, mm, yyyy, hh = '00', mi = '00'] = dmy;
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(mi));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Chuẩn hóa lịch sử duyệt:
 * - WC dùng `approvalHistory[]` ({ action, approvalSequence, approverName, createdAt, reason, status, submittedByName })
 * - WT dùng `approvalDetails[]` ({ actionBy, actionSource, actionTimestamp, approvalLevel, approvalSequence, approvedBy, newStatus, previousStatus, remarks })
 */
function normalizeApprovalHistory(rawRecord) {
  const arr =
    pickFirst(rawRecord, [
      'approvalHistory',
      'approvalDetails',
      'approvalHistories',
      'approval_history',
      'histories',
      'history',
    ]) || [];
  if (!Array.isArray(arr)) return [];

  return arr.map((h) => ({
    actor:
      pickFirst(h, ['approverName', 'approvedBy', 'actionBy', 'submittedByName', 'actorName', 'userName', 'createdByName']) ||
      null,
    level: pickFirst(h, ['approvalLevel', 'approvalSequence', 'level', 'step', 'stage', 'tier']) ?? null,
    action: String(pickFirst(h, ['action', 'newStatus', 'status', 'decision', 'type']) || '').trim(),
    status: String(pickFirst(h, ['newStatus', 'status']) || '').trim(),
    previousStatus: pickFirst(h, ['previousStatus']) || null,
    comment: String(pickFirst(h, ['reason', 'remarks', 'comment', 'note', 'rejectReason', 'returnReason']) || '').trim(),
    timestamp: toDateOrNull(pickFirst(h, ['actionTimestamp', 'createdAt', 'updatedAt', 'actionDate', 'timestamp'])),
    raw: h,
  }));
}

/**
 * Kiểm tra xem 1 bản ghi WC/WT có đang ở trạng thái CHỜ DUYỆT CẤP 1 hay không.
 * Enum thật trên VinFast DMS: "PENDING_LEVEL_1_APPROVAL" (cấp 2 là "PENDING_LEVEL_2_APPROVAL").
 */
function isPendingLevel1(rawRecord) {
  if (!rawRecord || typeof rawRecord !== 'object') return false;

  const primaryStatus = String(
    pickFirst(rawRecord, ['status', 'claimStatus', 'towingStatus', 'approvalStatus', 'state']) || ''
  ).trim();
  const upper = primaryStatus.toUpperCase();

  // Khớp trực tiếp enum thật của VinFast DMS
  if (upper === 'PENDING_LEVEL_1_APPROVAL') return true;
  if (
    upper === 'PENDING_LEVEL_2_APPROVAL' ||
    upper === 'PENDING_LEVEL_3_APPROVAL' ||
    upper === 'APPROVED' ||
    upper === 'DRAFT' ||
    upper === 'CANCELLED' ||
    upper === 'CLOSED' ||
    upper === 'LEVEL_1_RETURNED' ||
    upper === 'LEVEL_2_RETURNED'
  ) {
    return false;
  }

  const levelVal = pickFirst(rawRecord, ['currentApprovalLevel', 'approvalLevel', 'currentLevel', 'level', 'tier']);
  const joined = primaryStatus.toLowerCase();

  if (/(approved|completed|paid|settled|closed|cancelled|canceled|locked|draft|returned|rejected|nháp|đã duyệt|hoàn thành|đã hủy|khóa)/i.test(joined)) {
    return false;
  }
  if (/(level_?2|tier_?2|cap_?2|cấp 2|vinfast_review|vf_pending|ho_review|pending_vf|waiting_vf)/i.test(joined)) {
    return false;
  }
  if (levelVal !== null && /^(2|3|l2|tier_?2|level_?2|vf|ho)$/i.test(String(levelVal).trim())) {
    return false;
  }

  if (
    /(pending.*(1|l1|tier_?1|level_?1|dealer|cap_?1)|waiting.*(1|l1|dealer|approval)|dealer_review|dealer_pending|cap_?1|cấp 1|chờ duyệt cấp 1|pending_approval|waiting_approval)/i.test(
      joined
    )
  ) {
    return true;
  }

  if (/(pending|waiting|chờ duyệt)/i.test(joined)) {
    if (levelVal === null || /^(1|l1|tier_?1|level_?1|dealer)$/i.test(String(levelVal).trim())) {
      return true;
    }
  }

  return false;
}

/**
 * Chuẩn hóa danh sách file đính kèm trên WC / WT / DTR.
 */
function normalizeAttachments(rawRecord, techReport = null) {
  const buckets = [
    pickFirst(rawRecord, ['documents']),
    pickFirst(rawRecord, ['attachments']),
    pickFirst(rawRecord, ['files']),
    pickFirst(rawRecord, ['images']),
    pickFirst(rawRecord, ['media']),
    techReport ? pickFirst(techReport, ['documents', 'attachments', 'files', 'images', 'media']) : null,
  ];

  const list = [];
  for (const b of buckets) {
    if (Array.isArray(b)) {
      for (const item of b) {
        if (!item) continue;
        if (typeof item === 'string') {
          list.push({ name: item.split('/').pop().split('?')[0], docType: '', category: '', mimeType: '', url: item });
        } else if (typeof item === 'object') {
          list.push({
            name: String(pickFirst(item, ['fileName', 'name', 'originalName', 'title', 'label']) || ''),
            docType: String(pickFirst(item, ['docType', 'documentType', 'category', 'type', 'attachmentType']) || ''),
            category: String(pickFirst(item, ['docType', 'category', 'documentType', 'type', 'group', 'fieldName']) || ''),
            mimeType: String(pickFirst(item, ['mimeType', 'contentType', 'fileType']) || ''),
            fileId: pickFirst(item, ['fileId', 'id']) || null,
            url: String(pickFirst(item, ['sourceUrl', 'documentUrl', 'url', 'fileUrl', 'downloadUrl', 'path', 'link']) || ''),
          });
        }
      }
    }
  }
  return list;
}

/**
 * Chuẩn hóa 1 Đề xuất bảo hành (WC) theo đúng schema thật của VinFast DMS S42001.
 */
function normalizeWcRecord(rawWc, context = {}) {
  const wo = context.workOrder || rawWc.workOrder || null;
  const asset = context.asset || rawWc.asset || rawWc.vehicle || null;
  const techReport = context.technicianReport || rawWc.technicianReport || null;

  const id = pickFirst(rawWc, ['id', '_id', 'claimId']);
  const code =
    pickFirst(rawWc, ['warrantyClaimNumber', 'claimNumber', 'code', 'number']) ||
    (id ? String(id) : MISSING_DATA_LABEL);
  const workOrderId = pickFirst(rawWc, ['workOrderId', 'woId', 'workOrder.id']);
  const workOrderNumber =
    pickFirst(wo, ['workOrderNumber', 'number', 'code']) ||
    pickFirst(rawWc, ['workOrderNumber', 'woNumber', 'workOrder.workOrderNumber']) ||
    MISSING_DATA_LABEL;

  // Giữ nguyên họ tên đầy đủ CVDV (không bao giờ viết tắt)
  const cvdvFullName =
    pickFirst(wo, ['assignedServiceAdvisorName', 'serviceAdvisorName', 'advisorName']) ||
    pickFirst(rawWc, [
      'assignedServiceAdvisorName',
      'submittedByName',
      'createdByName',
      'responsibleUserName',
      'serviceAdvisorName',
      'updatedByName',
    ]) ||
    MISSING_DATA_LABEL;

  const vin =
    pickFirst(rawWc, ['vin', 'vehicleVin']) ||
    pickFirst(wo, ['vin']) ||
    pickFirst(asset, ['vinNumber', 'vin']) ||
    MISSING_DATA_LABEL;

  const licensePlate =
    pickFirst(wo, ['licensePlate']) ||
    pickFirst(rawWc, ['licensePlate', 'plateNumber']) ||
    pickFirst(asset, ['licensePlate']) ||
    MISSING_DATA_LABEL;

  const totalAmount = toNumberOrNull(
    pickFirst(rawWc, [
      'totalRequestedAmountInclTax',
      'totalRequestedAmountExclTax',
      'totalAmount',
      'totalClaimAmount',
      'claimAmount',
      'grandTotal',
      'amount',
    ])
  );
  const totalAmountExclTax = toNumberOrNull(pickFirst(rawWc, ['totalRequestedAmountExclTax']));

  const warrantyType = String(pickFirst(rawWc, ['warrantyType', 'claimType', 'type']) || '').trim();
  const requestType = String(pickFirst(rawWc, ['requestType', 'typeOfWarranty']) || '').trim();
  const warrantyTypeLabelVi = String(pickFirst(rawWc, ['warrantyTypeLabels.labelVi', 'requestTypeLabels.labelVi']) || '').trim();
  const claimType = [warrantyType, requestType, warrantyTypeLabelVi].filter(Boolean).join(' / ');

  const workOrderLineItems = pickFirst(rawWc, ['workOrderLineItems', 'laborLineItems', 'labors']) || [];
  const partLineItems = pickFirst(rawWc, ['partLineItems', 'parts', 'claimParts']) || [];

  // Tìm FAM / Campaign No trên WC hoặc trên line items hoặc trên WO
  const lineCampaigns = [];
  if (Array.isArray(workOrderLineItems)) {
    for (const li of workOrderLineItems) {
      if (Array.isArray(li?.campaigns)) {
        for (const c of li.campaigns) lineCampaigns.push(c);
      }
    }
  }
  const famNo =
    pickFirst(rawWc, ['serviceCampaignNo', 'famNo', 'famNumber', 'campaignCode', 'campaignNo']) ||
    (lineCampaigns[0]?.campaignNumber || null) ||
    pickFirst(asset, ['famNo', 'activeCampaignCode']) ||
    null;

  const woNotAppliedCampaigns = Array.isArray(wo?.notAppliedProductServiceCampaignItem)
    ? wo.notAppliedProductServiceCampaignItem
    : [];
  const openCampaigns = [
    ...lineCampaigns,
    ...(Array.isArray(rawWc.openCampaigns) ? rawWc.openCampaigns : []),
    ...(Array.isArray(asset?.openCampaigns) ? asset.openCampaigns : []),
    ...woNotAppliedCampaigns.map((idStr) => ({ pscId: idStr, notAppliedOnWo: true })),
  ];

  const mainPartCode =
    pickFirst(rawWc, ['mainPartName', 'mainPart', 'mainPartCode', 'causalPartCode', 'primaryPartCode']) || null;
  const mainLaborCode =
    pickFirst(rawWc, ['mainServiceName', 'mainService', 'mainLaborCode', 'primaryLaborCode']) || null;

  const cccParts = [
    pickFirst(rawWc, ['failureCode1']),
    pickFirst(rawWc, ['failureCode2']),
    pickFirst(rawWc, ['failureCode3']),
    pickFirst(rawWc, ['conditionCode']),
  ].filter(Boolean);
  const cccCode =
    cccParts.length > 0
      ? cccParts.join('-')
      : pickFirst(rawWc, ['cccCode', 'ccc', 'causalCode', 'symptomCode']) || null;

  const odoWc = toNumberOrNull(pickFirst(rawWc, ['currentOdo', 'odo', 'mileage']));
  const odoWo = toNumberOrNull(pickFirst(wo, ['currentOdo', 'odo', 'mileage']));
  const previousOdo = toNumberOrNull(
    pickFirst(wo, ['lastMaintenanceMileage']) ?? pickFirst(asset, ['previousOdo', 'lastOdo']) ?? context.previousOdo
  );

  const serviceEndTime = toDateOrNull(
    pickFirst(wo, ['serviceEndTime', 'invoicedDate', 'readyForInvoicingTime']) ||
    pickFirst(rawWc, ['serviceEndTime', 'repairCompletedDate', 'repairOrderOpenedAt'])
  );

  const submittedAt = toDateOrNull(
    pickFirst(rawWc, ['submitedAt', 'submittedAt', 'submittedDate', 'createdAt'])
  );
  const returnedAt = toDateOrNull(pickFirst(rawWc, ['returnedAt']));

  const warrantyStartDate = toDateOrNull(
    pickFirst(rawWc, ['warrantyStartDate']) || pickFirst(wo, ['warrantyStartDate']) || pickFirst(asset, ['warrantyStartDate'])
  );
  const warrantyEndDate = toDateOrNull(
    pickFirst(rawWc, ['warrantyExpirationDate', 'warrantyEndDate']) ||
    pickFirst(wo, ['warrantyEndDate']) ||
    pickFirst(asset, ['warrantyEndDate'])
  );
  const warrantyExpirationMileage = toNumberOrNull(pickFirst(rawWc, ['warrantyExpirationMileage']));

  // Key DTR thật trên VinFast DMS: dealerTechnicianReportId & detailTechnicalReport.id
  const technicianReportId =
    pickFirst(rawWc, [
      'dealerTechnicianReportId',
      'detailTechnicalReport.id',
      'detailTechnicianReportId',
      'technicianReportId',
      'techReportId',
    ]) || null;
  const dtrNumber = pickFirst(rawWc, ['detailTechnicalReport.dtrNumber']) || null;

  const wcsCode =
    pickFirst(rawWc, ['linkedWcsNumber', 'claimSubmissionNumber', 'submissionNumber', 'wcsNumber']) ||
    context.wcsCode ||
    null;

  const customerRequest = String(
    pickFirst(wo, ['customerRequest']) ||
    pickFirst(rawWc, ['damageVerification', 'customerRequest', 'dealerResponseToVf', 'description']) ||
    ''
  ).trim();

  const dtcCodes =
    pickFirst(techReport, ['dtcCodes', 'dtcs', 'faultCodes', 'dtcCode']) ||
    pickFirst(rawWc, ['dtcCodes', 'dtcs', 'faultCodes']) ||
    [];

  const isGsm = Boolean(wo?.isGsm);
  const vehicleUsageText = [
    isGsm ? 'GSM' : '',
    pickFirst(wo, ['usage']),
    pickFirst(asset, ['usage', 'usageType']),
    licensePlate,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    entityType: 'WC',
    id,
    code,
    status: String(pickFirst(rawWc, ['status', 'claimStatus']) || ''),
    workOrderId,
    workOrderNumber,
    cvdvFullName,
    vin,
    licensePlate,
    totalAmount,
    totalAmountExclTax,
    warrantyType,
    requestType,
    claimType,
    famNo,
    openCampaigns,
    mainPartCode,
    mainLaborCode,
    cccCode,
    partLineItems: Array.isArray(partLineItems) ? partLineItems : [],
    workOrderLineItems: Array.isArray(workOrderLineItems) ? workOrderLineItems : [],
    woLineItems: Array.isArray(wo?.lineItems) ? wo.lineItems : [],
    odoWc,
    odoWo,
    previousOdo,
    serviceEndTime,
    submittedAt,
    returnedAt,
    recordReopen: rawWc.recordReopen || null,
    recordUnlock: rawWc.recordUnlock || null,
    isResubmissionLocked: Boolean(rawWc.isResubmissionLocked || rawWc.recordUnlock?.isLocked),
    isAudit: Boolean(rawWc.isAudit),
    warrantyStartDate,
    warrantyEndDate,
    warrantyExpirationMileage,
    technicianReportId,
    dtrNumber,
    hasTechnicianReport: Boolean(techReport || technicianReportId),
    techReport,
    attachments: normalizeAttachments(rawWc, techReport),
    approvalHistory: normalizeApprovalHistory(rawWc),
    wcsCode,
    customerRequest,
    dtcCodes: Array.isArray(dtcCodes) ? dtcCodes : dtcCodes ? [String(dtcCodes)] : [],
    isGsm,
    vehicleUsageText,
    raw: rawWc,
  };
}

/**
 * Chuẩn hóa 1 Đề xuất cứu hộ (WT) theo đúng schema thật của VinFast DMS S42001.
 */
function normalizeWtRecord(rawWt, context = {}) {
  const listItem = context.listItem || {};
  const wo = context.workOrder || rawWt.workOrder || null;
  const asset = context.asset || rawWt.asset || rawWt.vehicle || null;

  const id = pickFirst(rawWt, ['id', '_id', 'towingId']) || pickFirst(listItem, ['id']);
  const code =
    pickFirst(rawWt, ['wtCode', 'towingNumber', 'claimNumber', 'code', 'number']) ||
    pickFirst(listItem, ['wtCode']) ||
    (id ? String(id) : MISSING_DATA_LABEL);
  const workOrderId = pickFirst(rawWt, ['workOrderId', 'woId', 'workOrder.id']);
  const workOrderNumber =
    pickFirst(wo, ['workOrderNumber', 'number', 'code']) ||
    pickFirst(rawWt, ['workOrderNumber', 'woNumber']) ||
    MISSING_DATA_LABEL;

  // Tìm người nộp từ approvalDetails[] (actionBy khi chuyển sang PENDING_LEVEL_1_APPROVAL hoặc bước đầu)
  const approvalDetailsArr = Array.isArray(rawWt.approvalDetails) ? rawWt.approvalDetails : [];
  const submitStep =
    approvalDetailsArr.find((a) => a && a.newStatus === 'PENDING_LEVEL_1_APPROVAL' && a.actionBy && a.actionSource !== 'System') ||
    approvalDetailsArr.find((a) => a && a.actionBy && a.actionSource !== 'System');
  const submitterFromHistory = submitStep ? submitStep.actionBy : null;

  // Giữ nguyên họ tên đầy đủ CVDV (trên list WT là submittedBy, trên detail là approvalDetails.actionBy / userName / updatedByName)
  const cvdvFullName =
    pickFirst(wo, ['assignedServiceAdvisorName']) ||
    pickFirst(listItem, ['submittedBy']) ||
    pickFirst(rawWt, ['submittedBy', 'assignedServiceAdvisorName', 'createdByName']) ||
    submitterFromHistory ||
    pickFirst(rawWt, ['userName', 'updatedByName']) ||
    MISSING_DATA_LABEL;

  const vin =
    pickFirst(rawWt, ['vin', 'vehicleVin']) ||
    pickFirst(wo, ['vin']) ||
    pickFirst(asset, ['vinNumber', 'vin']) ||
    MISSING_DATA_LABEL;

  const licensePlate =
    pickFirst(rawWt, ['plateNumber', 'licensePlate']) ||
    pickFirst(wo, ['licensePlate']) ||
    MISSING_DATA_LABEL;

  const plateMatchesAsset = rawWt.plateMatchesAsset !== undefined ? Boolean(rawWt.plateMatchesAsset) : null;

  const rsaCode =
    String(pickFirst(rawWt, ['rsaNumber', 'rsaCode', 'rsaCaseNumber', 'caseCode']) || '').trim() || null;
  const rsaCreatedAt = toDateOrNull(
    pickFirst(rawWt, ['rsaCreatedDate', 'rsaCreatedAt', 'rsaCreatedTime', 'rsaStartTime'])
  );
  const chvArrivedAt = toDateOrNull(
    pickFirst(rawWt, ['rescuerArrivalTime', 'arrivedAt', 'arrivalTime', 'chvArrivedAt'])
  );

  const kmApp = toNumberOrNull(pickFirst(rawWt, ['kmApp', 'appKm', 'rsaKm', 'rsaDistance']));
  const kmDms = toNumberOrNull(
    pickFirst(rawWt, ['distanceTraveled', 'kmDms', 'dmsKm', 'distance', 'towingDistance', 'billableKm', 'km'])
  );

  const locationLat = pickFirst(rawWt, ['latitude', 'lat', 'pickupLat']);
  const locationLng = pickFirst(rawWt, ['longitude', 'lng', 'lon', 'pickupLng']);
  const locationAddress = String(
    pickFirst(rawWt, ['customerAddress', 'location', 'pickupLocation', 'pickupAddress', 'incidentAddress', 'address']) || ''
  ).trim();
  const locationForMaps =
    locationLat !== null && locationLng !== null
      ? `${locationLat},${locationLng}`
      : locationAddress || null;

  const totalAmount = toNumberOrNull(
    pickFirst(rawWt, ['totalProposedAmount', 'totalAmountBeforeTax', 'subTotal', 'totalAmount', 'totalCost', 'amount'])
  );

  const rescueCostUnder10km = toNumberOrNull(pickFirst(rawWt, ['rescueCostUnder10km'])) || 0;
  const rescueCostOver10km = toNumberOrNull(pickFirst(rawWt, ['rescueCostOver10km'])) || 0;
  const pullFee = toNumberOrNull(pickFirst(rawWt, ['towingCost', 'pullFee', 'winchFee', 'pullingCost'])) || 0;
  const craneFee = toNumberOrNull(pickFirst(rawWt, ['craneCost', 'craneFee'])) || 0;
  const rollerFee = toNumberOrNull(pickFirst(rawWt, ['rollerCost', 'rollerFee', 'dollyFee'])) || 0;
  const rollerCount =
    toNumberOrNull(pickFirst(rawWt, ['rollerCount', 'rollerQty', 'dollyCount'])) ??
    (rollerFee > 0 ? Math.round(rollerFee / 100000) : 0);
  const tollFee = toNumberOrNull(pickFirst(rawWt, ['tollCost', 'tollFee', 'ferryFee'])) || 0;
  const batteryJumpFee = toNumberOrNull(pickFirst(rawWt, ['jumpStartFee', 'batteryJumpFee', 'cauBinhFee'])) || 0;

  const peakHourSurcharge = toNumberOrNull(pickFirst(rawWt, ['peakHourSurcharge'])) || 0;
  const nightSurcharge = toNumberOrNull(pickFirst(rawWt, ['nightSurcharge'])) || 0;
  const rescueCostHoliday = toNumberOrNull(pickFirst(rawWt, ['rescueCostHoliday'])) || 0;
  const dispatchSurcharge = toNumberOrNull(pickFirst(rawWt, ['dispatchSurcharge'])) || 0;

  const costNote = String(
    pickFirst(rawWt, ['dealerNote', 'dealerResponseToVf', 'costNote', 'cpchNote', 'note']) || ''
  ).trim();
  const towingReason = String(
    pickFirst(rawWt, ['causeOfRescue', 'towingReason', 'rescueReason', 'reason']) || ''
  ).trim();
  const customerNote = String(
    pickFirst(rawWt, ['vinfastAgentNote', 'customerNote', 'customerRemark']) || ''
  ).trim();

  const odoWt = toNumberOrNull(pickFirst(rawWt, ['odoMeter', 'odo', 'currentOdo', 'mileage']));
  const odoWo = toNumberOrNull(pickFirst(wo, ['currentOdo', 'odo', 'mileage']));
  const previousOdo = toNumberOrNull(
    pickFirst(wo, ['lastMaintenanceMileage']) ?? pickFirst(asset, ['previousOdo', 'lastOdo']) ?? context.previousOdo
  );

  const submittedAt = toDateOrNull(pickFirst(rawWt, ['submitAt', 'submittedAt', 'createdAt']));
  const warrantyStartDate = toDateOrNull(pickFirst(rawWt, ['warrantyStartDate']));
  const warrantyEndDate = toDateOrNull(pickFirst(rawWt, ['warrantyExpirationDate', 'warrantyEndDate']));
  const warrantyExpirationMileage = toNumberOrNull(pickFirst(rawWt, ['warrantyExpirationMileage']));

  const isRescueBatteryDead = Boolean(rawWt.isRescueBatteryDead);
  const isRescue12VBattery = Boolean(rawWt.isRescue12VBattery);
  const purposeOfUse = String(pickFirst(rawWt, ['purposeOfUse']) || '').trim();
  const isGsm = Boolean(wo?.isGsm) || /gsm|taxi|kinh doanh|dịch vụ|c/i.test(purposeOfUse);

  const vehicleUsageText = [
    wo?.isGsm ? 'GSM' : '',
    purposeOfUse,
    pickFirst(wo, ['usage']),
    licensePlate,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    entityType: 'WT',
    id,
    code,
    status: String(pickFirst(rawWt, ['status', 'towingStatus']) || ''),
    method: String(pickFirst(rawWt, ['method']) || ''),
    workOrderId,
    workOrderNumber,
    cvdvFullName,
    vin,
    licensePlate,
    plateMatchesAsset,
    rsaCode,
    rsaCreatedAt,
    chvArrivedAt,
    kmApp,
    kmDms,
    locationAddress,
    locationForMaps,
    totalAmount,
    rescueCostUnder10km,
    rescueCostOver10km,
    pullFee,
    craneFee,
    rollerFee,
    rollerCount,
    tollFee,
    batteryJumpFee,
    peakHourSurcharge,
    nightSurcharge,
    rescueCostHoliday,
    dispatchSurcharge,
    costNote,
    towingReason,
    customerNote,
    solutionRescue: String(pickFirst(rawWt, ['solutionRescue']) || '').trim(),
    isRescueBatteryDead,
    isRescue12VBattery,
    purposeOfUse,
    isGsm,
    odoWt,
    odoWo,
    previousOdo,
    submittedAt,
    warrantyStartDate,
    warrantyEndDate,
    warrantyExpirationMileage,
    isSubmissionLocked: Boolean(rawWt.isSubmissionLocked || rawWt.recordUnlock?.isLocked),
    recordReopen: rawWt.recordReopen || null,
    recordUnlock: rawWt.recordUnlock || null,
    attachments: normalizeAttachments(rawWt),
    approvalHistory: normalizeApprovalHistory(rawWt),
    vehicleUsageText,
    raw: rawWt,
  };
}

// === src/media.js ===
/**
 * Module quản lý Ảnh/Video trong WC, DTR (Báo cáo kỹ thuật) & WT:
 * 1. Quét sâu (recursive) toàn bộ ảnh/video/PDF trong WC, WT và DTR (giữ nguyên tên ô/mục gốc).
 * 2. Danh sách Quick-Tick lỗi ảnh/video phổ biến -> tự động cộng thẳng vào Comment DMS & tin nhắn Zalo.
 * 3. Tùy chọn "AI soi ảnh (Gemini API)" bằng API key người dùng tự nhập (lưu localStorage).
 *    Theo mục 8: kết quả AI CHỈ mang tính 🟡 gợi ý, tuyệt đối không tự kết luận ĐỦ.
 */

const IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp|gif|bmp|heic|heif)(\?|$)/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|mkv|avi|m4v|3gp)(\?|$)/i;
const PDF_EXT_RE = /\.pdf(\?|$)/i;
const URL_RE = /^https?:\/\//i;
const QUICK_PHOTO_DEFECTS = Object.freeze({
  WC: [
    {
      id: 'wc_missing_dtc_photo',
      ruleId: 'WC-07',
      label: 'Thiếu / mờ báo cáo DTC tại thời điểm lỗi (trước xóa lỗi, có VIN & ngày giờ)',
      fixText: 'Bổ sung file/ảnh đọc lỗi DTC lúc chưa xóa lỗi (nhớ thấy rõ số VIN với ngày giờ) giúp a nha.',
    },
    {
      id: 'wc_blurry_defect_media',
      ruleId: 'WC-07',
      label: 'Ảnh/video hiện tượng lỗi mờ hoặc không thấy đồng thời thông tin xe',
      fixText: 'Chụp/quay lại hiện tượng lỗi cho rõ nét, thấy được biển số hoặc VIN xe giúp a nha.',
    },
    {
      id: 'wc_missing_settlement_sign',
      ruleId: 'WC-07',
      label: 'Quyết toán thiếu chữ ký khách hàng hoặc đại lý',
      fixText: 'Quyết toán còn thiếu chữ ký khách hàng/đại lý, bổ sung ký đủ rồi up lại nha.',
    },
    {
      id: 'wc_missing_dtr_after_photo',
      ruleId: 'WC-08',
      label: 'DTR thiếu ảnh hạng mục sau thay thế / ảnh phiên bản phần mềm sau cập nhật',
      fixText: 'Bổ sung thêm ảnh sau khi thay thế hoặc ảnh phiên bản phần mềm sau cập nhật lên DTR giúp a nha.',
    },
    {
      id: 'wc_bad_odo_photo',
      ruleId: 'WC-10',
      label: 'Ảnh ODO mờ / chụp nhầm Trip A-B / không khớp WO',
      fixText: 'Chụp lại ảnh ODO cho rõ nha (lưu ý đúng ODO chứ không phải Trip A/B, khớp với số trên WO).',
    },
  ],
  WT: [
    {
      id: 'wt_bad_odo_photo',
      ruleId: 'WT-05',
      label: 'Ảnh ODO không đạt (mờ / chụp Trip A-B / sai số ODO)',
      fixText: 'Chụp lại ảnh ODO cho rõ nha (đúng số ODO chứ không phải Trip A/B, khớp WO với biên bản).',
    },
    {
      id: 'wt_missing_3_signatures',
      ruleId: 'WT-11',
      label: 'Biên bản giao nhận thiếu đủ 3 chữ ký (KH – XDV – ĐV cứu hộ)',
      fixText: 'Biên bản giao nhận chưa đủ 3 chữ ký (khách hàng, XDV với cứu hộ), bổ sung đủ rồi up lại nha.',
    },
    {
      id: 'wt_missing_rsa_photo',
      ruleId: 'WT-10',
      label: 'Thiếu ảnh sự vụ RSA (giờ tạo, mã RSA, xe, vị trí)',
      fixText: 'Bổ sung ảnh sự vụ trên app RSA thấy rõ giờ tạo, mã RSA, thông tin xe với vị trí nha.',
    },
    {
      id: 'wt_missing_gmaps_photo',
      ruleId: 'WT-10',
      label: 'Thiếu ảnh tuyến km Google Maps ngắn nhất',
      fixText: 'Chụp bổ sung ảnh đo km tuyến ngắn nhất trên Google Maps về xưởng giúp a nha.',
    },
    {
      id: 'wt_missing_defect_media',
      ruleId: 'WT-10',
      label: 'Thiếu ảnh/video hiện trạng lỗi thấy đồng thời xe và lỗi',
      fixText: 'Bổ sung ảnh/video hiện trạng lỗi thấy được thông tin xe với lỗi giúp a nha.',
    },
    {
      id: 'wt_missing_towing_arrival_photo',
      ruleId: 'WT-10',
      label: 'Thiếu ảnh xe trên xe cứu hộ hoặc ảnh về tới xưởng thấy nhận diện XDV',
      fixText: 'Bổ sung ảnh xe nằm trên xe cứu hộ với ảnh xe về tới xưởng thấy bảng hiệu xưởng mình nha.',
    },
    {
      id: 'wt_missing_extra_cost_proof',
      ruleId: 'WT-09',
      label: 'Thiếu ảnh chứng minh chi phí phát sinh (cẩu, kéo hầm, con lăn...)',
      fixText: 'Bổ sung ảnh chứng minh chi phí phát sinh (cẩu/kéo/con lăn thấy rõ xe) giúp a nha.',
    },
    {
      id: 'wt_missing_delay_proof',
      ruleId: 'WT-06',
      label: 'Khách hẹn lùi giờ nhưng thiếu bằng chứng khách đồng ý (tin nhắn / ghi âm)',
      fixText: 'Khách hẹn lùi giờ thì chụp tin nhắn hoặc file ghi âm khách đồng ý up lên nha, không có thì bỏ hết phụ phí ra.',
    },
    {
      id: 'wt_missing_vehicle_reg',
      ruleId: 'WT-10',
      label: 'Thiếu giấy tờ xe / ảnh đăng ký xe (bắt buộc với xe GSM, biển vàng)',
      fixText: 'Bổ sung ảnh giấy tờ/đăng ký xe nha (xe GSM với biển vàng bắt buộc phải có đăng ký xe).',
    },
  ],
});
const WT_DOC_TYPE_LABELS = Object.freeze({
  vehicleRegistrationImages: '(1) Giấy tờ / Đăng ký xe',
  rsaIncidentImages: '(2) Ảnh sự vụ RSA',
  googleMapsImages: '(3) Ảnh km Google Maps',
  odoImages: '(4) Ảnh ODO',
  faultConditionImages: '(5) Ảnh/video hiện trạng lỗi',
  rescueSceneImages: '(6) Ảnh/video thực hiện cứu hộ',
  vehicleAtWorkshopImages: '(7) Ảnh xe về tới xưởng (nhận diện XDV)',
  handoverReportImages: '(8) Biên bản giao nhận',
  additionalCostImages: '(9) Ảnh công việc phát sinh chi phí',
});
const DTR_SECTION_LABELS = Object.freeze({
  odoImageFiles: 'Ảnh ODO (DTR)',
  newPartSerialNumberFiles: 'Ảnh QR / Serial phụ tùng mới (DTR)',
  oldPartSerialNumberFiles: 'Ảnh QR / Serial phụ tùng cũ (DTR)',
  oldPartSoftwareDamageFiles: 'Ảnh hư hỏng / Phần mềm cũ (DTR)',
  newPartSoftwareFiles: 'Ảnh sau thay thế / Phần mềm mới (DTR)',
  dtcFiles: 'Báo cáo chẩn đoán DTC (DTR)',
  diagnosticFiles: 'File chẩn đoán / DTC (DTR)',
  vinImageFiles: 'Ảnh số VIN / Biển số (DTR)',
  symptomFiles: 'Ảnh / Video hiện tượng lỗi (DTR)',
  videoFiles: 'Video hiện tượng lỗi (DTR)',
  afterRepairFiles: 'Ảnh sau sửa chữa (DTR)',
  finalResultFiles: 'Ảnh / Video kết quả sau sửa chữa (DTR)',
  reusablePartImageFiles: 'Ảnh phụ tùng tái sử dụng (DTR)',
  vehicleRegistrationFiles: 'Ảnh giấy tờ / Đăng ký xe (DTR)',
  accidentOrFloodFiles: 'Ảnh xác minh không tai nạn / ngập nước (DTR)',
  damageDetailFiles: 'Ảnh chi tiết hư hỏng (DTR)',
  damageOverviewFiles: 'Ảnh / Video tổng quan hư hỏng (DTR)',
  settlementFiles: 'Quyết toán / Biên bản (DTR)',
});
function detectMediaKind(url, mimeType = '', name = '') {
  const mime = String(mimeType || '').toLowerCase();
  const target = `${name || ''} ${url || ''}`;
  if (mime.startsWith('image/') || IMAGE_EXT_RE.test(target)) return 'image';
  if (mime.startsWith('video/') || VIDEO_EXT_RE.test(target)) return 'video';
  if (mime.includes('pdf') || PDF_EXT_RE.test(target)) return 'pdf';
  return 'file';
}

function formatSectionLabel(rawCategory, pathKey) {
  const cat = String(rawCategory || '').trim();
  if (cat && WT_DOC_TYPE_LABELS[cat]) return WT_DOC_TYPE_LABELS[cat];
  if (cat && DTR_SECTION_LABELS[cat]) return DTR_SECTION_LABELS[cat];

  const path = String(pathKey || '').trim();
  const lastSeg = path.split('.').pop();
  if (lastSeg && DTR_SECTION_LABELS[lastSeg]) return DTR_SECTION_LABELS[lastSeg];
  if (lastSeg && WT_DOC_TYPE_LABELS[lastSeg]) return WT_DOC_TYPE_LABELS[lastSeg];

  return cat || path || 'Đính kèm chung';
}

function describeRawFileUrlShape(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val !== 'string') return typeof val;
  const s = val.trim();
  if (!s) return 'empty';
  if (/^https?:\/\//i.test(s)) return 'http';
  if (s.startsWith('/')) {
    const segs = s.split('/').filter(Boolean).slice(0, 3).join('/');
    return `relative:/${segs}`;
  }
  const segs = s.split('/').filter(Boolean).slice(0, 2).join('/');
  return `path:${segs}`;
}

/**
 * Quét đệ quy toàn bộ ảnh/video/file trong 1 object JSON (WC, WT hoặc DTR).
 * Ưu tiên URL đã ký (presignedUrl / signedUrl / previewUrl / url / downloadUrl) trước sourceUrl gốc.
 */
function extractMediaItems(rawObject, sourceLabel = 'WC', maxDepth = 6) {
  if (!rawObject || typeof rawObject !== 'object') return [];

  const found = [];
  const seenKeys = new Set();

  function addItem({
    url,
    rawFileUrl = '',
    rawFileUrlShape = 'none',
    fallbackUrls = [],
    fileId,
    recordItemId = null,
    sourceRepairMediaFileId = null,
    name,
    category,
    mimeType,
    section,
    rawKeys = [],
  }) {
    const cleanUrl = String(url || '').trim();
    const cleanFileId = String(fileId || '').trim();
    const cleanRawFileUrl = String(rawFileUrl || '').trim();
    if (!cleanUrl && !cleanFileId && !cleanRawFileUrl) return;

    const dedupeKey = cleanUrl || (cleanFileId ? `fileId:${cleanFileId}` : `raw:${cleanRawFileUrl}`);
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const fileName = String(
      name || (cleanUrl ? cleanUrl.split('/').pop().split('?')[0] : '') || cleanFileId || 'file'
    ).trim();
    const kind = detectMediaKind(cleanUrl || cleanRawFileUrl, mimeType, fileName);

    found.push({
      id: `${sourceLabel}_${found.length + 1}`,
      source: sourceLabel,
      docType: String(category || '').trim(),
      section: formatSectionLabel(category, section),
      rawSection: String(section || ''),
      name: fileName,
      fileId: cleanFileId || null,
      recordItemId: recordItemId || null,
      sourceRepairMediaFileId: sourceRepairMediaFileId || null,
      mimeType: String(mimeType || ''),
      kind,
      url: cleanUrl,
      rawFileUrl: cleanRawFileUrl,
      rawFileUrlShape,
      fallbackUrls: Array.from(new Set(fallbackUrls.filter((u) => u && u !== cleanUrl))),
      rawKeys,
    });
  }

  function walk(node, pathKey, depth) {
    if (!node || depth > maxDepth) return;

    if (typeof node === 'string') {
      if (
        URL_RE.test(node) &&
        (IMAGE_EXT_RE.test(node) ||
          VIDEO_EXT_RE.test(node) ||
          PDF_EXT_RE.test(node) ||
          /(file|image|video|photo|media|attach|doc|upload|source|s3|cdn|storage)/i.test(pathKey))
      ) {
        addItem({ url: node, section: pathKey });
      }
      return;
    }

    if (Array.isArray(node)) {
      for (const el of node) {
        walk(el, pathKey, depth + 1);
      }
      return;
    }

    if (typeof node === 'object') {
      // Ưu tiên URL có chữ ký / preview trước sourceUrl thô (tránh S3 403)
      const urlFields = [
        node.presignedUrl,
        node.signedUrl,
        node.previewUrl,
        node.viewUrl,
        node.downloadUrl,
        node.thumbnailUrl,
        node.fileUrl,
        node.documentUrl,
        node.url,
        node.mediaUrl,
        node.imageUrl,
        node.videoUrl,
        node.src,
        node.link,
        node.sourceUrl,
        typeof node.filePath === 'string' && URL_RE.test(node.filePath) ? node.filePath : null,
      ].filter((u) => typeof u === 'string' && URL_RE.test(u.trim()));

      const rawRelativeCandidate = [node.fileUrl, node.url, node.filePath, node.path, node.sourceUrl].find(
        (u) => typeof u === 'string' && u.trim() && !URL_RE.test(u.trim())
      );

      const candidateUrl = urlFields[0] || '';
      const candidateFileId = node.fileId || ((node.docType || node.fileName || node.mimeType) && node.id ? node.id : null);
      const hasFileMeta = Boolean(
        candidateUrl ||
          rawRelativeCandidate ||
          (candidateFileId && (node.fileName || node.mimeType || node.docType || node.fieldCode))
      );

      if (hasFileMeta) {
        addItem({
          url: candidateUrl,
          rawFileUrl: rawRelativeCandidate || '',
          rawFileUrlShape: 'fileUrl' in node ? describeRawFileUrlShape(node.fileUrl) : 'none',
          fallbackUrls: urlFields.slice(1),
          fileId: candidateFileId,
          recordItemId: node.id || null,
          sourceRepairMediaFileId: node.sourceRepairMediaFileId || null,
          name: node.fileName || node.originalName || node.name || node.title || '',
          category: node.docType || node.fieldCode || node.category || node.documentType || node.attachmentType || node.groupName || node.fieldName || node.type || '',
          mimeType: node.mimeType || node.contentType || node.fileType || '',
          section: pathKey,
          rawKeys: Object.keys(node),
        });
        // Đã thu thập đối tượng file này rồi, không cần duyệt lặp các URL con bên trong nó
        return;
      }

      for (const [k, v] of Object.entries(node)) {
        if (!v || typeof v === 'number' || typeof v === 'boolean') continue;
        if (k === 'approvalHistory' || k === 'approvalDetails' || k === 'partLineItems' || k === 'workOrderLineItems') continue;
        const nextPath = pathKey ? `${pathKey}.${k}` : k;
        walk(v, nextPath, depth + 1);
      }
    }
  }

  walk(rawObject, '', 0);
  return found;
}

/**
 * Gom toàn bộ media của 1 đề xuất (WC + DTR hoặc WT) và thống kê số lượng ảnh/video/PDF.
 */
function collectClaimMedia(evalResult) {
  if (!evalResult) return { items: [], summary: { total: 0, images: 0, videos: 0, pdfs: 0, bySource: {} } };

  const items = [];
  const seen = new Set();
  const pushUnique = (list) => {
    for (const it of list) {
      const k = it.url || (it.fileId ? `fileId:${it.fileId}` : it.id);
      if (seen.has(k)) continue;
      seen.add(k);
      items.push(it);
    }
  };

  if (evalResult.entityType === 'WC') {
    if (evalResult.record?.techReport) {
      pushUnique(extractMediaItems(evalResult.record.techReport, 'DTR'));
    }
    if (evalResult.record?.raw) {
      pushUnique(extractMediaItems(evalResult.record.raw, 'WC'));
    }
  } else {
    if (evalResult.record?.raw) {
      pushUnique(extractMediaItems(evalResult.record.raw, 'WT'));
    }
  }

  const bySource = {};
  let images = 0;
  let videos = 0;
  let pdfs = 0;
  for (const it of items) {
    bySource[it.source] = (bySource[it.source] || 0) + 1;
    if (it.kind === 'image') images += 1;
    else if (it.kind === 'video') videos += 1;
    else if (it.kind === 'pdf') pdfs += 1;
  }

  return {
    items,
    summary: {
      total: items.length,
      images,
      videos,
      pdfs,
      bySource,
    },
  };
}

/**
 * Cộng các lỗi ảnh/video người duyệt đã tick tay (hoặc chọn từ gợi ý AI) vào kết quả đánh giá
 * để tự động cập nhật Kết luận, Comment trả về DMS và Tin nhắn Zalo cho CVDV.
 */
function applyManualMediaDefects(evalResult, manualState = {}) {
  if (!evalResult) return evalResult;

  const defectIds = Array.isArray(manualState.defectIds) ? manualState.defectIds : [];
  const customNotes = Array.isArray(manualState.customNotes) ? manualState.customNotes.filter(Boolean) : [];
  const freeNote = String(manualState.freeNote || '').trim();

  // Loại bỏ các finding manual cũ trước khi gắn lại để tránh nhân đôi
  const baseFindings = (evalResult.findings || []).filter((f) => !f.isManualMedia);
  const catalog = QUICK_PHOTO_DEFECTS[evalResult.entityType] || [];
  const addedFindings = [];

  for (const id of defectIds) {
    const def = catalog.find((c) => c.id === id);
    if (!def) continue;
    addedFindings.push({
      ruleId: def.ruleId,
      severity: SEVERITY.RED,
      message: `[Kiểm tra ảnh/DTR] ${def.label}`,
      action: def.fixText,
      commentItem: def.fixText,
      isManualMedia: true,
    });
  }

  for (const note of customNotes) {
    addedFindings.push({
      ruleId: evalResult.entityType === 'WC' ? 'WC-07' : 'WT-10',
      severity: SEVERITY.RED,
      message: `[Kiểm tra ảnh/DTR] ${note}`,
      action: note,
      commentItem: note,
      isManualMedia: true,
    });
  }

  if (freeNote) {
    addedFindings.push({
      ruleId: evalResult.entityType === 'WC' ? 'WC-07' : 'WT-10',
      severity: SEVERITY.RED,
      message: `[Ghi chú duyệt ảnh] ${freeNote}`,
      action: freeNote,
      commentItem: freeNote,
      isManualMedia: true,
    });
  }

  const findings = [...baseFindings, ...addedFindings];
  const hasRed = findings.some((f) => f.severity === SEVERITY.RED);
  const hasYellow = findings.some((f) => f.severity === SEVERITY.YELLOW);
  const verdict = hasRed ? VERDICT.NOT_OK : hasYellow ? VERDICT.NEED_PHOTO : VERDICT.OK;

  return {
    ...evalResult,
    findings,
    verdict,
  };
}

/**
 * Tạo prompt chuẩn yêu cầu Gemini soi ảnh WC/DTR hoặc WT và trả JSON có cấu trúc.
 * Kết quả AI chỉ là gợi ý cảnh báo 🟡, tuyệt đối không tự kết luận ĐỦ.
 */
function buildGeminiInspectionPrompt(evalResult, inspectedImages = []) {
  const rec = evalResult.record || {};
  const odoExpected = rec.odoWo ?? rec.odoWc ?? rec.odoWt ?? 'Chưa rõ';
  const listDesc = inspectedImages.map((img, i) => `Ảnh ${i + 1}: [${img.source} / ${img.section}] ${img.name}`).join('\n');

  const memoryHints = Array.isArray(evalResult.tier2Reminders) && evalResult.tier2Reminders.length > 0
    ? `\nBÀI HỌC CẤP 2 S42001 ĐÃ GHI NHỚ (đặc biệt soi kỹ các lỗi này để không bị trả về cấp 2 lần nữa):\n${evalResult.tier2Reminders
        .slice(0, 5)
        .map((m, i) => `- (${i + 1}) ${m.title}: ${m.reminderText}`)
        .join('\n')}`
    : '';

  if (evalResult.entityType === 'WT') {
    return `Bạn là chuyên viên bảo hành VinFast hỗ trợ kiểm tra nhanh ảnh đính kèm Đề xuất cứu hộ (WT) cho XDV S42001.
Thông tin đối chiếu:
- Mã WT: ${evalResult.code} | Biển số: ${evalResult.licensePlate} | VIN: ${evalResult.vin}
- ODO trên WO/WT: ${odoExpected} km | Km DMS khai: ${rec.kmDms ?? 'Chưa rõ'} km | Mã RSA: ${rec.rsaCode || 'Chưa rõ'}
Danh sách ảnh gửi kèm:
${listDesc}${memoryHints}

Hãy kiểm tra kỹ các ảnh và CHỈ trả về JSON hợp lệ (không thêm văn bản ngoài JSON) theo đúng cấu trúc:
{
  "summary": "Tóm tắt ngắn gọn các ảnh nhìn thấy (1-2 câu tiếng Việt)",
  "odoReadFromPhoto": "Số ODO đọc được hoặc null nếu không thấy ảnh ODO",
  "isTripInsteadOfOdo": false,
  "signaturesCount": null,
  "warnings": [
    {
      "ruleId": "WT-05|WT-10|WT-11|WT-09|WT-06|MEM-C2",
      "issue": "Mô tả ngắn vấn đề nghi ngờ thấy trong ảnh",
      "suggestedFix": "Câu hướng dẫn sửa ngắn gọn để nhắc CVDV"
    }
  ]
}
Ưu tiên soi: (1) Ảnh ODO có bị mờ hay chụp nhầm Trip A/B không, số ODO có khớp ${odoExpected} không; (2) Biên bản giao nhận có đủ 3 chữ ký (KH - XDV - ĐV cứu hộ) không; (3) Ảnh sự vụ RSA / ảnh Google Maps / ảnh xe nằm trên xe cứu hộ / ảnh nhận diện XDV có thiếu hay mờ không. Không tự kết luận ĐỦ.`;
  }

  return `Bạn là chuyên viên bảo hành VinFast hỗ trợ kiểm tra nhanh ảnh/PDF đính kèm Đề xuất bảo hành (WC) & Báo cáo kỹ thuật (DTR) cho XDV S42001.
Thông tin đối chiếu:
- Mã WC: ${evalResult.code} | Biển số: ${evalResult.licensePlate} | VIN: ${evalResult.vin}
- Loại hình: ${rec.claimType || 'Chưa rõ'} | ODO trên WO/WC: ${odoExpected} km
Danh sách file gửi kèm:
${listDesc}${memoryHints}

Hãy kiểm tra kỹ các ảnh/PDF và CHỈ trả về JSON hợp lệ (không thêm văn bản ngoài JSON) theo đúng cấu trúc:
{
  "summary": "Tóm tắt ngắn gọn các ảnh/PDF nhìn thấy trong WC/DTR (1-2 câu tiếng Việt)",
  "odoReadFromPhoto": "Số ODO đọc được hoặc null nếu không thấy",
  "isTripInsteadOfOdo": false,
  "dtcPhotoHasVinAndDate": null,
  "signaturesCount": null,
  "warnings": [
    {
      "ruleId": "WC-07|WC-08|WC-10|MEM-C2",
      "issue": "Mô tả ngắn vấn đề nghi ngờ thấy trong ảnh/DTR",
      "suggestedFix": "Câu hướng dẫn sửa ngắn gọn để nhắc CVDV"
    }
  ]
}
Ưu tiên soi: (1) File/ảnh báo cáo DTC có thấy rõ mã lỗi, VIN và ngày giờ không; (2) Ảnh ODO có mờ hay chụp Trip A/B không; (3) Quyết toán có đủ chữ ký khách hàng và đại lý không; (4) Ảnh hiện tượng có mờ hoặc thiếu thông tin xe không. Không tự kết luận ĐỦ.`;
}

/**
 * Parse phản hồi JSON từ Gemini API, luôn gắn nhãn 🟡 AI gợi ý (không tự kết luận ĐỦ).
 */
function parseGeminiInspectionResponse(apiResponse) {
  const rawText =
    apiResponse?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n')
      .trim() || '';

  if (!rawText) {
    throw new Error('Gemini không trả về nội dung phân tích.');
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (_) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      parsed = JSON.parse(cleaned.slice(start, end + 1));
    } else {
      throw new Error('Không đọc được JSON từ phản hồi AI.');
    }
  }

  const warnings = Array.isArray(parsed.warnings)
    ? parsed.warnings
        .filter((w) => w && (w.issue || w.suggestedFix))
        .map((w) => ({
          ruleId: String(w.ruleId || 'AI-CHECK'),
          severity: SEVERITY.YELLOW, // Bắt buộc luôn là 🟡 gợi ý theo mục 8
          issue: String(w.issue || '').trim(),
          suggestedFix: String(w.suggestedFix || w.issue || '').trim(),
        }))
    : [];

  return {
    advisoryOnly: true,
    severityLabel: '🟡 Gợi ý AI – người duyệt xác nhận (không tự kết luận ĐỦ)',
    summary: String(parsed.summary || '').trim(),
    odoReadFromPhoto: parsed.odoReadFromPhoto ?? null,
    isTripInsteadOfOdo: Boolean(parsed.isTripInsteadOfOdo),
    dtcPhotoHasVinAndDate: parsed.dtcPhotoHasVinAndDate ?? null,
    signaturesCount: parsed.signaturesCount ?? null,
    warnings,
  };
}

function getGmXhrFn() {
  if (typeof GM_xmlhttpRequest === 'function') return GM_xmlhttpRequest;
  if (typeof globalThis.GM_xmlhttpRequest === 'function') return globalThis.GM_xmlhttpRequest;
  if (typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function') return GM.xmlHttpRequest.bind(GM);
  if (typeof globalThis.GM !== 'undefined' && typeof globalThis.GM.xmlHttpRequest === 'function') {
    return globalThis.GM.xmlHttpRequest.bind(globalThis.GM);
  }
  return null;
}

function parseContentTypeFromHeaders(rawHeaders = '') {
  const m = String(rawHeaders || '').match(/^content-type:\s*([^\r\n;]+)/im);
  return m ? m[1].trim().toLowerCase() : '';
}

function fetchBlobViaGmXhr(url, isVinfast = false) {
  const gmXhr = getGmXhrFn();
  if (!gmXhr) return Promise.reject(new Error('Không có GM_xmlhttpRequest'));
  return new Promise((resolve, reject) => {
    try {
      gmXhr({
        method: 'GET',
        url,
        responseType: 'blob',
        anonymous: !isVinfast,
        timeout: 25000,
        onload: (resp) => {
          if (resp.status >= 200 && resp.status < 300 && resp.response) {
            const ct = parseContentTypeFromHeaders(resp.responseHeaders);
            if (resp.response instanceof Blob) {
              resolve(resp.response);
            } else {
              resolve(new Blob([resp.response], { type: ct || 'application/octet-stream' }));
            }
          } else {
            reject(new Error(`GM_XHR HTTP ${resp.status || 'ERR'}`));
          }
        },
        onerror: () => reject(new Error('GM_XHR network error')),
        ontimeout: () => reject(new Error('GM_XHR timeout')),
      });
    } catch (err) {
      reject(err);
    }
  });
}

function isVinfastHost(url) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return h === 'vinfast.com' || h.endsWith('.vinfast.com');
  } catch (_) {
    return false;
  }
}

/**
 * Đọc dữ liệu Blob từ URL ảnh/PDF DMS hoặc kho lưu trữ S3/CDN (CHỈ ĐỌC GET).
 * 1. blob: URL -> fetch nội bộ.
 * 2. S3/CDN ngoài vinfast.com -> thử fetch(credentials: 'omit') trước (tránh lỗi CORS wildcard + credentials).
 * 3. Nếu trình duyệt vẫn chặn CORS -> tự động dùng GM_xmlhttpRequest (hỗ trợ cả Stay iOS và Tampermonkey).
 */
async function fetchMediaBlobSmart(url) {
  const strUrl = String(url || '').trim();
  if (!strUrl) throw new Error('URL rỗng');

  if (strUrl.startsWith('blob:')) {
    const res = await fetch(strUrl, { method: 'GET' });
    if (!res.ok) throw new Error(`Blob HTTP ${res.status}`);
    return res.blob();
  }

  const vinfast = isVinfastHost(strUrl);
  const fetchModes = vinfast ? ['include', 'omit'] : ['omit'];
  let lastErr = null;

  for (const cred of fetchModes) {
    try {
      const res = await fetch(strUrl, { method: 'GET', credentials: cred });
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 0) return blob;
        lastErr = new Error('EMPTY_BLOB');
      } else {
        lastErr = new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      lastErr = err;
    }
  }

  // Fallback qua GM_xmlhttpRequest khi kho ảnh S3/CDN chặn CORS của Safari/Chrome
  if (getGmXhrFn()) {
    try {
      const blob = await fetchBlobViaGmXhr(strUrl, vinfast);
      if (blob && blob.size > 0) return blob;
    } catch (gmErr) {
      lastErr = gmErr;
    }
  }

  throw lastErr || new Error('Không đọc được dữ liệu file');
}

/**
 * Chuyển 1 URL ảnh hoặc PDF DMS (bao gồm blob: URL và S3 signed URL) sang base64 trong bộ nhớ trình duyệt (không tải xuống máy).
 */
async function fetchImageAsBase64InBrowser(url, maxDim = 1280) {
  const blob = await fetchMediaBlobSmart(url);
  const isPdf = (blob.type || '').toLowerCase().includes('pdf') || /\.pdf(\?|$)/i.test(String(url || ''));

  if (!isPdf && typeof createImageBitmap === 'function' && typeof document !== 'undefined') {
    try {
      const bitmap = await createImageBitmap(blob);
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      return { mimeType: 'image/jpeg', data: dataUrl.split(',')[1] };
    } catch (_) {
      // Fallback sang FileReader nếu browser không hỗ trợ bitmap định dạng này
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const parts = dataUrl.split(',');
      resolve({ mimeType: blob.type || (isPdf ? 'application/pdf' : 'image/jpeg'), data: parts[1] || '' });
    };
    reader.onerror = () => reject(new Error('Không chuyển được file sang base64'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Gọi Gemini API để soi tối đa 6 ảnh/PDF (kể cả báo cáo DTC PDF trên DTR) được chọn của 1 đề xuất WC/DTR hoặc WT.
 */
async function runGeminiImageInspection({
  apiKey,
  model = 'gemini-3.5-flash-lite',
  evalResult,
  imageItems,
  maxImages = 6,
  fetchFn = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null,
  imageToBase64Fn = fetchImageAsBase64InBrowser,
}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    throw new Error('Chưa nhập Gemini API Key. Hãy nhập key của anh ở tab ⚙️ Cấu hình.');
  }
  if (!fetchFn) {
    throw new Error('Thiếu hàm fetch() để gọi Gemini API.');
  }

  const inspectable = (imageItems || [])
    .filter((it) => (it.kind === 'image' || it.kind === 'pdf') && Boolean(it.resolvedBlobUrl || it.resolvedUrl || it.url))
    .slice(0, maxImages);
  if (inspectable.length === 0) {
    throw new Error('Không có ảnh hoặc PDF nào tải được dữ liệu để AI phân tích.');
  }

  const encodedParts = [];
  const loadedItems = [];
  const skipped = [];

  for (const img of inspectable) {
    const targetUrl = img.resolvedBlobUrl || img.resolvedUrl || img.url;
    try {
      const b64 = await imageToBase64Fn(targetUrl);
      if (b64 && b64.data) {
        encodedParts.push({ inline_data: { mime_type: b64.mimeType, data: b64.data } });
        loadedItems.push(img);
      }
    } catch (err) {
      skipped.push({ name: img.name, reason: err.message });
    }
  }

  if (loadedItems.length === 0) {
    const detail = skipped[0]?.reason ? ` (${skipped[0].reason})` : '';
    throw new Error(`Trình duyệt không đọc được dữ liệu ảnh từ DMS${detail}. Hãy cập nhật Userscript v1.3.6 (bật quyền GM_xmlhttpRequest trong Stay) hoặc xem trực tiếp trên lưới ảnh.`);
  }

  const promptText = buildGeminiInspectionPrompt(evalResult, loadedItems);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  // Truyền key qua header x-goog-api-key theo chuẩn mới của Google AI Studio (hỗ trợ cả key AQ. mới và AIza cũ)
  const response = await fetchFn(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: promptText }, ...encodedParts],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API lỗi HTTP ${response.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`);
  }

  const data = await response.json();
  const parsed = parseGeminiInspectionResponse(data);
  return {
    ...parsed,
    inspectedCount: loadedItems.length,
    skipped,
  };
}

// === src/rules_wc.js ===
/**
 * Rule Engine – Đề xuất bảo hành ô tô (WC: WC-01 .. WC-15)
 *
 * Căn cứ:
 * - VF_HM13.1 Quy trình hoạt động bảo hành TTVN
 * - Thông báo điều chỉnh VF_HM13.01 (06/05/2026, hiệu lực 07/05/2026)
 * - 260415 Danh mục hậu kiểm bảo hành tại đại lý
 */

const MS_PER_DAY = 86400000;

/**
 * WC-01: Phân quyền phê duyệt theo ngưỡng 5.000.000đ (hiệu lực 07/05/2026).
 */
function getWcApprovalAuthority(totalAmount, config = {}) {
  const threshold = Number(config?.wc?.approvalThresholdVnd ?? 5000000);
  if (totalAmount === null || totalAmount === undefined || !Number.isFinite(Number(totalAmount))) {
    return {
      label: MISSING_DATA_LABEL,
      requiresVfApproval: null,
      threshold,
    };
  }
  const amount = Number(totalAmount);
  if (amount >= threshold) {
    return {
      label: 'Thẩm định – VF duyệt',
      requiresVfApproval: true,
      threshold,
    };
  }
  return {
    label: 'GĐDV phê duyệt',
    requiresVfApproval: false,
    threshold,
  };
}

/**
 * WC-02: Tính thời hạn nộp lần đầu (≤ 7 ngày từ ngày hoàn thành LSC)
 * hoặc nộp lại (≤ 3 ngày từ ngày bị trả về), đếm số lần trả về mỗi cấp (tối đa 3).
 */
function calcWcDeadline(
  { serviceEndTime, lastReturnedAt, referenceDate = new Date(), rejectCountAtCurrentLevel = 0 },
  config = {}
) {
  const firstDays = Number(config?.wc?.deadlines?.firstSubmitDays ?? 7);
  const resubmitDays = Number(config?.wc?.deadlines?.resubmitDays ?? 3);
  const maxReject = Number(config?.wc?.deadlines?.maxRejectPerLevel ?? 3);
  const urgentThreshold = Number(config?.wc?.deadlines?.urgentRemainingDays ?? 1);

  const isResubmit = Boolean(lastReturnedAt);
  const baseDate = isResubmit ? new Date(lastReturnedAt) : serviceEndTime ? new Date(serviceEndTime) : null;

  if (!baseDate || Number.isNaN(baseDate.getTime())) {
    return {
      mode: isResubmit ? 'resubmit' : 'first',
      limitDays: isResubmit ? resubmitDays : firstDays,
      elapsedDays: null,
      remainingDays: null,
      isExpired: false,
      isUrgent: false,
      rejectCount: rejectCountAtCurrentLevel,
      exceededMaxReject: rejectCountAtCurrentLevel >= maxReject,
      deadlineDate: null,
    };
  }

  const ref = new Date(referenceDate);
  const limitDays = isResubmit ? resubmitDays : firstDays;
  const elapsedDays = Math.floor((ref.getTime() - baseDate.getTime()) / MS_PER_DAY);
  const remainingDays = limitDays - elapsedDays;
  const deadlineDate = new Date(baseDate.getTime() + limitDays * MS_PER_DAY);

  return {
    mode: isResubmit ? 'resubmit' : 'first',
    limitDays,
    elapsedDays,
    remainingDays,
    isExpired: remainingDays < 0,
    isUrgent: remainingDays >= 0 && remainingDays <= urgentThreshold,
    rejectCount: rejectCountAtCurrentLevel,
    exceededMaxReject: rejectCountAtCurrentLevel >= maxReject,
    deadlineDate,
  };
}

function isCampaignType(claimType) {
  return /(chiến dịch|chien_?dich|campaign|recall|cải tiến|cai_?tien|service_?campaign|continuous_?improvement|con_?improve|fam)/i.test(
    String(claimType || '')
  );
}

function isOtherWarrantyType(claimType) {
  if (!claimType) return false;
  if (isCampaignType(claimType)) return false;
  return /(bảo hành khác|bao_?hanh_?khac|other|normal|standard|cust_?veh|customer_?vehicle|regular|warranty)/i.test(
    String(claimType)
  );
}

function isSupport50Type(claimType) {
  return /(50%|hỗ trợ 50|ho_?tro_?50|goodwill|support_?50)/i.test(String(claimType || ''));
}

function hasAttachmentMatching(attachments, regex) {
  return (attachments || []).some((a) => regex.test(`${a.name || ''} ${a.docType || ''} ${a.category || ''} ${a.url || ''}`));
}

/**
 * Đánh giá toàn bộ 15 rule WC-01 .. WC-15 cho 1 đề xuất bảo hành đã chuẩn hóa.
 */
function evaluateWcClaim(wc, context = {}, config = {}) {
  const findings = [];
  const add = (ruleId, severity, message, action = '', commentItem = '') => {
    findings.push({ ruleId, severity, message, action, commentItem: commentItem || action });
  };

  // WC-01: Phân quyền 5 triệu
  const authority = getWcApprovalAuthority(wc.totalAmount, config);
  if (authority.requiresVfApproval === null) {
    add('WC-01', SEVERITY.YELLOW, `Số tiền đề xuất: ${MISSING_DATA_LABEL}.`, 'Kiểm tra lại tổng tiền WC để xác định phân quyền duyệt.');
  } else if (authority.requiresVfApproval) {
    add('WC-01', SEVERITY.INFO, `${authority.label} (≥ ${authority.threshold.toLocaleString('vi-VN')}đ).`, 'Xuất bảng đối chiếu riêng (LSC/WC – CVDV – vấn đề cần đối chiếu).');
  } else {
    add('WC-01', SEVERITY.INFO, `${authority.label} (< ${authority.threshold.toLocaleString('vi-VN')}đ).`);
  }

  // WC-02: Thời hạn 7 ngày / 3 ngày & số lần trả về (ưu tiên dữ liệu trực tiếp từ recordReopen của DMS)
  const returnEvents = (wc.approvalHistory || []).filter((h) =>
    /(return|reject|trả về|từ chối|rework)/i.test(`${h.action} ${h.status || ''} ${h.comment}`)
  );
  const lastReturnedAt = wc.returnedAt || (returnEvents.length > 0 ? returnEvents[returnEvents.length - 1].timestamp : null);
  const rejectCount =
    wc.recordReopen && typeof wc.recordReopen.level1ReturnCount === 'number'
      ? Math.max(wc.recordReopen.level1ReturnCount, returnEvents.length)
      : returnEvents.length;

  const deadline = calcWcDeadline(
    {
      serviceEndTime: wc.serviceEndTime,
      lastReturnedAt,
      referenceDate: context.now || new Date(),
      rejectCountAtCurrentLevel: rejectCount,
    },
    config
  );

  if (wc.isResubmissionLocked) {
    add(
      'WC-02',
      SEVERITY.RED,
      'Đề xuất đang bị KHÓA nộp lại trên DMS (isResubmissionLocked).',
      'Kiểm tra yêu cầu mở khóa (recordUnlock) trước khi xử lý.',
      'Đề xuất đang bị khóa nộp lại trên DMS.'
    );
  }

  if (deadline.remainingDays === null) {
    add('WC-02', SEVERITY.YELLOW, `Ngày hoàn thành LSC / ngày trả về: ${MISSING_DATA_LABEL}.`, 'Kiểm tra hạn nộp 7 ngày (lần đầu) hoặc 3 ngày (nộp lại) trên DMS.');
  } else if (deadline.isExpired) {
    add(
      'WC-02',
      SEVERITY.RED,
      `Quá hạn ${Math.abs(deadline.remainingDays)} ngày (${deadline.mode === 'resubmit' ? 'nộp lại ≤ 3 ngày, nguy cơ bị khóa' : 'nộp lần đầu ≤ 7 ngày'}).`,
      'Kiểm tra tình trạng khóa trên DMS và xử lý giải trình/nộp gấp.',
      `Hồ sơ bị trễ hạn ${Math.abs(deadline.remainingDays)} ngày rồi (quy định ${deadline.limitDays} ngày), check gấp kẻo bị khóa nha.`
    );
  } else if (deadline.isUrgent) {
    add(
      'WC-02',
      SEVERITY.YELLOW,
      `Sắp quá hạn: còn ${deadline.remainingDays} ngày (${deadline.mode === 'resubmit' ? 'nộp lại' : 'nộp lần đầu'}).`,
      'Ưu tiên rà soát và xử lý trong ngày.'
    );
  }

  if (deadline.exceededMaxReject) {
    add(
      'WC-02',
      SEVERITY.RED,
      `Đã bị trả về ${deadline.rejectCount} lần (mỗi cấp tối đa 3 lần trả về).`,
      'Kiểm tra kỹ toàn bộ hồ sơ trước khi gửi lại để tránh bị khóa vĩnh viễn.',
      `Hồ sơ bị trả về ${deadline.rejectCount} lần rồi, check kỹ hết lại nha kẻo nộp sai lần nữa bị khóa luôn đó.`
    );
  }

  // WC-03: Đúng loại hình bảo hành (bài học càng chữ I)
  const directCampaigns = (wc.openCampaigns || []).filter((c) => !c.notAppliedOnWo);
  const woUnappliedCampaigns = (wc.openCampaigns || []).filter((c) => c.notAppliedOnWo);
  const hasDirectCampaign = Boolean(wc.famNo) || directCampaigns.length > 0;

  if (hasDirectCampaign && !isCampaignType(wc.claimType)) {
    const campaignLabel =
      wc.famNo || directCampaigns[0]?.campaignNumber || directCampaigns[0]?.code || directCampaigns[0]?.name || 'chiến dịch mở';
    add(
      'WC-03',
      SEVERITY.RED,
      `Xe có chiến dịch / FAM No (${campaignLabel}) nhưng chọn loại hình "${wc.claimType || MISSING_DATA_LABEL}" thay vì loại hình chiến dịch.`,
      'Đổi loại hình bảo hành sang Bảo hành chiến dịch và làm BCKT theo đúng bản tin chiến dịch.',
      `Xe này có chiến dịch (${campaignLabel}), đổi qua loại hình Chiến dịch rồi làm BCKT theo bản tin giúp a nha.`
    );
  } else if (woUnappliedCampaigns.length > 0 && !isCampaignType(wc.claimType)) {
    add(
      'WC-03',
      SEVERITY.YELLOW,
      `Xe có ${woUnappliedCampaigns.length} chiến dịch chưa áp dụng trên WO (notAppliedProductServiceCampaignItem).`,
      'Check xem lỗi này có nằm trong chiến dịch đang mở không nha, có thì phải chọn loại hình Chiến dịch.'
    );
  } else if (!wc.claimType) {
    add('WC-03', SEVERITY.YELLOW, `Loại hình bảo hành: ${MISSING_DATA_LABEL}.`, 'Kiểm tra loại hình bảo hành và đối chiếu FAM No / chiến dịch của VIN.');
  }

  // WC-04: Một đề xuất = một hư hỏng
  const distinctRepairTypes = new Set(
    (wc.workOrderLineItems || [])
      .map((l) => l.warrantyType || l.claimType || l.repairType)
      .filter(Boolean)
      .map((s) => String(s).trim().toLowerCase())
  );
  if (distinctRepairTypes.size > 1) {
    add(
      'WC-04',
      SEVERITY.RED,
      `Phát hiện ${distinctRepairTypes.size} loại hình/nhóm công việc trộn trong cùng 1 WC.`,
      'Tách mỗi hư hỏng độc lập hoặc mỗi loại hình bảo hành thành 1 đề xuất WC riêng.',
      'Hồ sơ đang gộp nhiều loại hình/lỗi chung 1 WC, tách riêng mỗi lỗi 1 WC giúp a nha.'
    );
  }

  // WC-05: Mã phụ tùng chính & mã công việc chính
  if (!wc.mainPartCode && (wc.partLineItems || []).length > 0) {
    add(
      'WC-05',
      SEVERITY.RED,
      'Thiếu mã phụ tùng chính (causal/main part code) dù đề xuất có phụ tùng.',
      'Chọn đúng mã phụ tùng hư hỏng chính trên WC.',
      'Chọn bổ sung đúng mã phụ tùng chính giúp a nha.'
    );
  }
  if (!wc.mainLaborCode && (wc.workOrderLineItems || []).length > 0) {
    add(
      'WC-05',
      SEVERITY.RED,
      'Thiếu mã công việc chính (main labor code).',
      'Chọn đúng mã công việc chính tương ứng phụ tùng thay/sửa.',
      'Chọn bổ sung đúng mã công việc chính giúp a nha.'
    );
  }

  // WC-06: Mã CCC
  if (!wc.cccCode) {
    add(
      'WC-06',
      SEVERITY.YELLOW,
      `Mã CCC: ${MISSING_DATA_LABEL} hoặc chưa điền.`,
      'Check lại mã CCC cho khớp hiện tượng trên WO với BCKT nha.'
    );
  }

  // WC-07 & WC-08: Hồ sơ đính kèm (Bảo hành khác vs Chiến dịch)
  const attachments = wc.attachments || [];
  const hasDtcKeywordText = `${wc.customerRequest || ''} ${wc.claimType || ''} ${JSON.stringify(wc.partLineItems || [])} ${JSON.stringify(wc.workOrderLineItems || [])}`.toLowerCase();
  const dtcKeywords = config?.wc?.dtcRelatedKeywords || ['dtc', 'mã lỗi', 'điện', 'pin', 'bms', 'ecu', 'vcu', 'cảm biến'];
  const isDtcRelated =
    (wc.dtcCodes && wc.dtcCodes.length > 0) ||
    Boolean(wc.techReport?.hasDtc) ||
    dtcKeywords.some((kw) => hasDtcKeywordText.includes(String(kw).toLowerCase()));

  const hasDtcAttachment =
    Boolean(wc.hasDtcReportAttached) ||
    hasAttachmentMatching(attachments, /(dtc|chẩn đoán|chan_?doan|diagnos|scan|fault_?report)/i);
  const hasBcktAttachment =
    wc.hasTechnicianReport ||
    hasAttachmentMatching(attachments, /(bckt|kỹ thuật|ky_?thuat|tech_?report|technical)/i);

  if (isCampaignType(wc.claimType)) {
    // WC-08: Bảo hành chiến dịch
    if (attachments.length === 0) {
      add(
        'WC-08',
        SEVERITY.RED,
        'Bảo hành chiến dịch chưa có file đính kèm (quyết toán có chữ ký, ảnh sau điều chỉnh/cập nhật phần mềm).',
        'Đính kèm quyết toán có chữ ký, ảnh hạng mục sau điều chỉnh và ảnh phụ tùng mới (nếu có).',
        'Thiếu hồ sơ chiến dịch (quyết toán đủ chữ ký, ảnh sau thay thế/cập nhật phần mềm), up bổ sung giúp a nha.'
      );
    } else {
      add(
        'WC-08',
        SEVERITY.YELLOW,
        `Chiến dịch có ${attachments.length} file đính kèm – cần xem ảnh kiểm tra quyết toán có chữ ký & ảnh sau điều chỉnh.`,
        'Mở xem ảnh xác nhận đủ chữ ký và ảnh phiên bản phần mềm / sau thay thế.'
      );
    }
  } else {
    // WC-07: Bảo hành khác
    if (!hasBcktAttachment) {
      add(
        'WC-07',
        SEVERITY.RED,
        'Thiếu Báo cáo kỹ thuật (BCKT) đính kèm.',
        'Lập và đính kèm đầy đủ Báo cáo kỹ thuật (BCKT) trước khi duyệt.',
        'Thiếu Báo cáo kỹ thuật (DTR/BCKT), tạo rồi đính kèm lên giúp a nha.'
      );
    }
    if (isDtcRelated && !hasDtcAttachment) {
      add(
        'WC-07',
        SEVERITY.RED,
        'Lỗi liên quan hệ thống điện / pin / có mã DTC nhưng thiếu Báo cáo DTC đọc tại thời điểm lỗi.',
        'Đính kèm báo cáo/ảnh chẩn đoán DTC đọc tại thời điểm lỗi (trước khi xóa lỗi), thấy rõ VIN và ngày giờ.',
        'Thiếu file đọc lỗi DTC lúc chưa xóa lỗi (nhớ có đủ VIN với ngày giờ), up bổ sung lên giúp a nha.'
      );
    }
    if (attachments.length === 0) {
      add(
        'WC-07',
        SEVERITY.RED,
        'Không tìm thấy ảnh/video hiện tượng hoặc quyết toán đính kèm.',
        'Bổ sung quyết toán có chữ ký KH + ĐL và ảnh/video hiện tượng thấy thông tin xe.',
        'Chưa thấy ảnh/video hiện tượng với quyết toán đủ chữ ký, up bổ sung lên giúp a nha.'
      );
    } else {
      add(
        'WC-07',
        SEVERITY.YELLOW,
        `Có ${attachments.length} file đính kèm – cần người duyệt xem chất lượng ảnh/video và chữ ký quyết toán.`,
        'Kiểm tra tay: quyết toán đủ chữ ký KH + ĐL, ảnh/video rõ nét thấy thông tin xe.'
      );
    }
  }

  // WC-09: Xe còn hạn bảo hành & xe dịch vụ
  if (wc.serviceEndTime && wc.warrantyStartDate && wc.warrantyEndDate) {
    if (wc.serviceEndTime < wc.warrantyStartDate || wc.serviceEndTime > wc.warrantyEndDate) {
      add(
        'WC-09',
        SEVERITY.RED,
        `Ngày hoàn thành sửa chữa (${wc.serviceEndTime.toISOString().slice(0, 10)}) nằm ngoài hạn bảo hành (${wc.warrantyStartDate.toISOString().slice(0, 10)} – ${wc.warrantyEndDate.toISOString().slice(0, 10)}).`,
        'Kiểm tra lại hạn bảo hành của xe/phụ tùng hoặc chuyển sang hình thức phù hợp.',
        'Xe này hết hạn bảo hành rồi, check lại ngày bảo hành giúp a nha.'
      );
    }
  } else {
    add('WC-09', SEVERITY.YELLOW, `Thời hạn bảo hành (warrantyStartDate/EndDate): ${MISSING_DATA_LABEL}.`, 'Kiểm tra tay hạn bảo hành & giới hạn km trên hồ sơ xe.');
  }

  const activeOdoForWarranty = wc.odoWc ?? wc.odoWo;
  if (
    activeOdoForWarranty !== null &&
    wc.warrantyExpirationMileage !== null &&
    wc.warrantyExpirationMileage > 0 &&
    activeOdoForWarranty > wc.warrantyExpirationMileage
  ) {
    add(
      'WC-09',
      SEVERITY.RED,
      `Số ODO (${activeOdoForWarranty.toLocaleString('vi-VN')} km) vượt giới hạn bảo hành (${wc.warrantyExpirationMileage.toLocaleString('vi-VN')} km).`,
      'Kiểm tra lại điều kiện bảo hành theo km của xe/phụ tùng.',
      `Số km (${activeOdoForWarranty.toLocaleString('vi-VN')} km) vượt quá giới hạn bảo hành (${wc.warrantyExpirationMileage.toLocaleString('vi-VN')} km) rồi, check lại giúp a nha.`
    );
  }

  const commercialKeywords = config?.wc?.commercialVehicleIndicators || ['gsm', 'xanh sm', 'biển vàng', 'taxi', 'dịch vụ'];
  const usageLower = String(wc.vehicleUsageText || '').toLowerCase();
  if (wc.isGsm || commercialKeywords.some((kw) => usageLower.includes(kw))) {
    add(
      'WC-09',
      SEVERITY.YELLOW,
      'Phát hiện xe dịch vụ (GSM / biển vàng / kinh doanh).',
      'Đối chiếu điều kiện bảo hành riêng dành cho xe dịch vụ trước khi duyệt.'
    );
  }

  // WC-10: Trùng khớp ODO / WO / không tụt ODO
  if (wc.odoWc !== null && wc.odoWo !== null && wc.odoWc !== wc.odoWo) {
    add(
      'WC-10',
      SEVERITY.RED,
      `ODO trên WC (${wc.odoWc} km) không khớp ODO trên WO (${wc.odoWo} km).`,
      `Đồng bộ lại số ODO giữa WC, WO và quyết toán (${wc.odoWo} km).`,
      `Số ODO trên WC (${wc.odoWc}) đang lệch với WO (${wc.odoWo}), sửa lại cho khớp giúp a nha.`
    );
  }
  const activeOdo = wc.odoWc ?? wc.odoWo;
  if (activeOdo !== null && wc.previousOdo !== null && activeOdo < wc.previousOdo) {
    add(
      'WC-10',
      SEVERITY.RED,
      `ODO hiện tại (${activeOdo} km) nhỏ hơn ODO lần vào xưởng trước (${wc.previousOdo} km).`,
      'Kiểm tra lại ảnh ODO thực tế và sửa đúng số ODO.',
      `Số ODO (${activeOdo} km) đang nhỏ hơn lần vào xưởng trước (${wc.previousOdo} km), check lại ảnh ODO rồi sửa lại nha.`
    );
  }

  // WC-11: Giờ công vs STP
  add(
    'WC-11',
    SEVERITY.YELLOW,
    'Chưa có bảng định mức STP tự động.',
    'Đối chiếu giờ công trên WC với định mức STP của VinFast.'
  );

  // WC-12: Trùng lặp cùng VIN + mã phụ tùng chính trong 90 ngày
  const dupWindowDays = Number(config?.wc?.duplicateCheckWindowDays ?? 90);
  if (Array.isArray(context.historicalWcs) && wc.vin && wc.vin !== MISSING_DATA_LABEL && wc.mainPartCode) {
    const refTime = (wc.serviceEndTime || wc.submittedAt || new Date()).getTime();
    const dup = context.historicalWcs.find((other) => {
      if (!other || other.code === wc.code) return false;
      if (String(other.vin || '').toUpperCase() !== String(wc.vin).toUpperCase()) return false;
      if (String(other.mainPartCode || '').toUpperCase() !== String(wc.mainPartCode).toUpperCase()) return false;
      const otherTime = (other.serviceEndTime || other.submittedAt)?.getTime();
      if (!otherTime) return false;
      const diffDays = Math.abs(refTime - otherTime) / MS_PER_DAY;
      return diffDays <= dupWindowDays;
    });
    if (dup) {
      add(
        'WC-12',
        SEVERITY.YELLOW,
        `Nghi sửa lặp / trùng đề xuất với ${dup.code} (cùng VIN & mã phụ tùng chính ${wc.mainPartCode} trong ${dupWindowDays} ngày).`,
        'Kiểm tra lịch sử sửa chữa, đảm bảo không nộp trùng hoặc cần giải trình sửa lặp.'
      );
    }
  }

  // WC-13: Phụ tùng thu hồi & thời gian lưu kho
  const recallKeywords = config?.wc?.recallPartKeywords || ['pin lithium', 'túi khí', 'động cơ', 'pdu', 'bộ sạc'];
  const partsBlob = JSON.stringify(wc.partLineItems || []).toLowerCase() + ' ' + String(wc.mainPartCode || '').toLowerCase();
  if (recallKeywords.some((kw) => partsBlob.includes(kw))) {
    add(
      'WC-13',
      SEVERITY.INFO,
      'Phụ tùng diện thu hồi (pin lithium / túi khí / động cơ / PDU / bộ sạc).',
      'Lưu kho nguyên trạng, KHÔNG HỦY, chờ VinFast thu hồi.'
    );
  } else if (/(ắc quy|ac quy|12v|battery 12v)/i.test(partsBlob)) {
    add('WC-13', SEVERITY.INFO, 'Ắc quy 12V: lưu kho tối thiểu 30 ngày kể từ ngày đề xuất được duyệt.');
  } else {
    add('WC-13', SEVERITY.INFO, 'Phụ tùng thường: lưu kho tối thiểu 60 ngày kể từ ngày đề xuất được duyệt.');
  }

  // WC-14: Hỗ trợ 50% (kiểm tra billClassification thật của DMS: phụ tùng 'C', công 'W')
  if (isSupport50Type(wc.claimType)) {
    const badParts = (wc.partLineItems || []).filter((p) => {
      const bc = p.billClassification || p.billingType;
      return bc && String(bc).toUpperCase() !== 'C';
    });
    const badLabors = (wc.workOrderLineItems || []).filter((l) => {
      const bc = l.billClassification || l.billingType;
      return (bc && String(bc).toUpperCase() !== 'W') || (l.laborName && !/all labors/i.test(l.laborName));
    });
    if (badParts.length > 0 || badLabors.length > 0) {
      add(
        'WC-14',
        SEVERITY.RED,
        'Đề xuất Hỗ trợ 50% sai hình thức hạch toán phụ tùng/giờ công.',
        'Phụ tùng mở LSC hình thức C; giờ công chọn "All Labors" hình thức W và điền đúng chi phí.',
        'Hỗ trợ 50%: sửa phụ tùng sang hình thức C và giờ công sang "All Labors" hình thức W.'
      );
    }
  }

  // WC-15: Đang nằm trong bảng kê WCS
  if (wc.wcsCode) {
    add(
      'WC-15',
      SEVERITY.YELLOW,
      `WC đang nằm trong bảng kê ${wc.wcsCode} – bị trả về lúc này sẽ gây kẹt xuất bảng kê.`,
      'Kiểm tra thật kỹ trước khi duyệt/trả về.'
    );
  }

  const hasRed = findings.some((f) => f.severity === SEVERITY.RED);
  const hasYellow = findings.some((f) => f.severity === SEVERITY.YELLOW);
  const verdict = hasRed ? VERDICT.NOT_OK : hasYellow ? VERDICT.NEED_PHOTO : VERDICT.OK;

  return {
    entityType: 'WC',
    code: wc.code,
    workOrderNumber: wc.workOrderNumber,
    licensePlate: wc.licensePlate,
    vin: wc.vin,
    cvdvFullName: wc.cvdvFullName,
    proposedAmount: wc.totalAmount,
    expectedAmount: null,
    authority,
    deadline,
    verdict,
    findings,
    record: wc,
  };
}

// === src/rules_wt.js ===
/**
 * Rule Engine – Đề xuất chi phí cứu hộ (WT: WT-01 .. WT-12)
 *
 * Căn cứ:
 * - VF_HM57 Quy trình cứu hộ ô tô (đào tạo 08/2026)
 * - Check trước khi gửi đề xuất cứu hộ (WT) lên phê duyệt cấp 2 — S42001
 */

/**
 * WT-06: Tính thời gian tiếp cận cho phép (phút).
 * Chính sách từ 04/03/2026:
 * - 60 phút cho 30 km đầu
 * - Cộng 10 phút cho mỗi 10 km tiếp theo (làm tròn lên theo từng block 10 km).
 * Ví dụ: 30 km -> 60p; 35 km -> 70p; 42 km -> 80p; 105 km -> 140p.
 */
function calcAllowedArrivalMinutes(km, config = {}) {
  const baseKm = Number(config?.wt?.arrivalTime?.baseKm ?? 30);
  const baseMinutes = Number(config?.wt?.arrivalTime?.baseMinutes ?? 60);
  const extraBlockKm = Number(config?.wt?.arrivalTime?.extraBlockKm ?? 10);
  const extraBlockMinutes = Number(config?.wt?.arrivalTime?.extraBlockMinutes ?? 10);

  const dist = Number(km);
  if (!Number.isFinite(dist) || dist <= baseKm) return baseMinutes;
  const blocks = Math.ceil((dist - baseKm) / extraBlockKm);
  return baseMinutes + blocks * extraBlockMinutes;
}

/**
 * WT-02: So sánh km DMS khai so với km Google Maps (1 chiều, tuyến ngắn nhất).
 * - Lệch dương > +2% -> RED (phải sửa về B = Math.round(gmapsKm))
 * - Lệch âm < -2% -> YELLOW (cảnh báo nhẹ, không chặn vì cấp 2 duyệt theo km thực tế)
 * - Trong khoảng ±2% -> GREEN
 */
function compareKm(gmapsKm, dmsKm, tolerancePercent = 2) {
  const ref = Number(gmapsKm);
  const claimed = Number(dmsKm);
  if (!Number.isFinite(ref) || ref <= 0 || !Number.isFinite(claimed)) {
    return {
      status: 'MISSING',
      severity: SEVERITY.YELLOW,
      diffPercent: null,
      recommendedB: Number.isFinite(ref) && ref > 0 ? Math.round(ref) : null,
    };
  }

  const diffPercent = ((claimed - ref) / ref) * 100;
  const recommendedB = Math.round(ref);

  if (diffPercent > tolerancePercent) {
    return {
      status: 'OVER_CLAIMED',
      severity: SEVERITY.RED,
      diffPercent,
      recommendedB,
    };
  }
  if (diffPercent < -tolerancePercent) {
    return {
      status: 'UNDER_CLAIMED',
      severity: SEVERITY.YELLOW,
      diffPercent,
      recommendedB,
    };
  }
  return {
    status: 'OK',
    severity: SEVERITY.GREEN,
    diffPercent,
    recommendedB,
  };
}

/**
 * WT-12: Xác định hệ số khung giờ D theo mốc thời gian chứng minh:
 * - Ngày lễ: D = 2
 * - Ban đêm (21:00 – 07:00): D = 2
 * - Cao điểm (07:00 – 09:00, 16:00 – 19:00): D = 1.5
 * - Bình thường: D = 1
 */
function determineTimeMultiplier(dateInput, config = {}) {
  if (!dateInput) return { D: 1, label: 'Bình thường' };
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return { D: 1, label: 'Bình thường' };

  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const holidays = Array.isArray(config?.wt?.holidays) ? config.wt.holidays : [];
  if (holidays.includes(ymd)) {
    return { D: Number(config?.wt?.multipliers?.holiday ?? 2), label: 'Ngày lễ' };
  }

  const minutes = d.getHours() * 60 + d.getMinutes();
  // Đêm: 21:00 (1260) -> 07:00 (420)
  if (minutes >= 21 * 60 || minutes < 7 * 60) {
    return { D: Number(config?.wt?.multipliers?.night ?? 2), label: 'Ban đêm (21h–07h)' };
  }
  // Cao điểm: 07:00–09:00 (420..540) hoặc 16:00–19:00 (960..1140)
  if ((minutes >= 7 * 60 && minutes < 9 * 60) || (minutes >= 16 * 60 && minutes < 19 * 60)) {
    return { D: Number(config?.wt?.multipliers?.peak ?? 1.5), label: 'Cao điểm' };
  }
  return { D: Number(config?.wt?.multipliers?.normal ?? 1), label: 'Bình thường' };
}

/**
 * WT-07: Tính công thức CPCH trước VAT 8%:
 * CPCH = (A + A1 × max(0, B - 10) + C) × D × E
 * Trong đó:
 * - A = 850.000đ cho 10 km đầu
 * - B = km tính phí làm tròn đến số nguyên gần nhất
 * - C = kéo xe (≤ 1tr) + cẩu (≤ 3tr) + con lăn (100k/cái) + vé cầu đường/phà (trước VAT)
 * - Nếu KHÔNG đạt thời gian tiếp cận (arrivalPassed === false) -> bắt buộc D = 1, E = 1 (kể cả giờ đêm/lễ).
 */
function calcCpch(
  {
    km,
    a1,
    pullFee = 0,
    craneFee = 0,
    rollerCount = 0,
    tollFee = 0,
    otherAllowedC = 0,
    D = 1,
    E = 1,
    arrivalPassed = true,
  },
  config = {}
) {
  const A = Number(config?.wt?.pricing?.baseFee10KmVnd ?? 850000);
  const baseKm = Number(config?.wt?.pricing?.baseIncludedKm ?? 10);
  const rollerUnit = Number(config?.wt?.pricing?.rollerUnitPriceVnd ?? 100000);

  const B = Math.round(Number(km));
  if (!Number.isFinite(B) || B < 0) {
    return { cpch: null, missingA1: false, effectiveD: 1, effectiveE: 1, breakdown: null };
  }

  const extraKm = Math.max(0, B - baseKm);
  const effectiveA1 = a1 !== undefined && a1 !== null && a1 !== '' ? Number(a1) : config?.wt?.pricing?.extraKmUnitPriceVnd;

  const effectiveD = arrivalPassed ? Number(D || 1) : 1;
  const effectiveE = arrivalPassed ? Number(E || 1) : 1;

  if (extraKm > 0 && (effectiveA1 === null || effectiveA1 === undefined || !Number.isFinite(Number(effectiveA1)))) {
    return {
      cpch: null,
      missingA1: true,
      B,
      extraKm,
      effectiveD,
      effectiveE,
      breakdown: null,
    };
  }

  const extraKmCost = extraKm > 0 ? extraKm * Number(effectiveA1) : 0;
  const rollerCost = Math.max(0, Number(rollerCount) || 0) * rollerUnit;
  const C =
    Math.max(0, Number(pullFee) || 0) +
    Math.max(0, Number(craneFee) || 0) +
    rollerCost +
    Math.max(0, Number(tollFee) || 0) +
    Math.max(0, Number(otherAllowedC) || 0);

  const subtotal = A + extraKmCost + C;
  const cpch = Math.round(subtotal * effectiveD * effectiveE);

  // Sinh mẫu ghi chú CPCH chuẩn (WT-08)
  const parts = [`${Math.round(A / 1000)}k (10km đầu)`];
  if (extraKm > 0) parts.push(`${Math.round(extraKmCost / 1000)}k (${extraKm}km vượt × ${Math.round(Number(effectiveA1) / 1000)}k)`);
  if (tollFee > 0) parts.push(`${Math.round(tollFee / 1000)}k (vé chưa VAT)`);
  if (pullFee > 0) parts.push(`${Math.round(pullFee / 1000)}k (kéo xe)`);
  if (craneFee > 0) parts.push(`${Math.round(craneFee / 1000)}k (cẩu xe)`);
  if (rollerCount > 0) parts.push(`${Math.round(rollerCost / 1000)}k (${rollerCount} con lăn)`);

  let noteFormula = `CPCH = ${parts.join(' + ')}`;
  if (effectiveD > 1 || effectiveE > 1) {
    noteFormula = `CPCH = (${parts.join(' + ')})`;
    if (effectiveD > 1) noteFormula += ` × ${effectiveD}`;
    if (effectiveE > 1) noteFormula += ` × ${effectiveE}`;
  }

  return {
    cpch,
    missingA1: false,
    B,
    extraKm,
    A,
    A1: extraKm > 0 ? Number(effectiveA1) : 0,
    extraKmCost,
    C,
    subtotal,
    effectiveD,
    effectiveE,
    noteFormula,
  };
}

/**
 * Mục 5.2: Tạo link Google Maps chỉ đường ngắn nhất từ vị trí RSA về XDV S42001.
 */
function buildGoogleMapsUrl(origin, config = {}) {
  const dest = config?.dealer?.googleMapsDestination || 'VinFast Huy Tiến Dũng - Sa Đéc, 48 QL80, Sa Đéc';
  const cleanOrigin = encodeURIComponent(String(origin || '').trim() || 'Đồng Tháp');
  const cleanDest = encodeURIComponent(dest);
  return `https://www.google.com/maps/dir/${cleanOrigin}/${cleanDest}/?hl=vi`;
}
function formatDateTimeVi(dateInput) {
  if (!dateInput) return '';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (t) => parts.find((p) => p.type === t)?.value || '';
    return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
  } catch (_) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
function formatDurationVi(minutes) {
  const m = Math.round(Number(minutes));
  if (!Number.isFinite(m)) return '--';
  const abs = Math.abs(m);
  if (abs >= 1440) {
    const days = Math.floor(abs / 1440);
    const hours = Math.round((abs % 1440) / 60);
    const dayStr = hours > 0 ? `~${days} ngày ${hours} giờ` : `~${days} ngày`;
    return `${abs.toLocaleString('vi-VN')} phút (${dayStr})`;
  }
  if (abs >= 120) {
    const hours = Math.floor(abs / 60);
    const rem = abs % 60;
    return `${abs} phút (${hours}g${rem > 0 ? `${rem}p` : ''})`;
  }
  return `${abs} phút`;
}

/**
 * Đánh giá toàn bộ 12 rule WT-01 .. WT-12 cho 1 đề xuất cứu hộ đã chuẩn hóa.
 */
function evaluateWtClaim(wt, context = {}, config = {}) {
  const findings = [];
  const add = (ruleId, severity, message, action = '', commentItem = '') => {
    findings.push({ ruleId, severity, message, action, commentItem: commentItem || action });
  };

  const manualGmapsKm = context.gmapsKm !== undefined && context.gmapsKm !== null && context.gmapsKm !== ''
    ? Number(context.gmapsKm)
    : null;
  const gmapsUrl = buildGoogleMapsUrl(wt.locationForMaps, config);

  // WT-01: Mã RSA 12 ký tự & RSA tạo bù
  const expectedRsaLen = Number(config?.wt?.rsaCodeLength ?? 12);
  if (!wt.rsaCode) {
    add('WT-01', SEVERITY.RED, `Mã RSA: ${MISSING_DATA_LABEL}.`, 'Bổ sung mã RSA (12 ký tự) khớp VIN và biển số.', 'Thiếu mã RSA (12 ký tự), bổ sung đúng mã khớp VIN với biển số nha.');
  } else if (wt.rsaCode.length !== expectedRsaLen) {
    add(
      'WT-01',
      SEVERITY.RED,
      `Mã RSA "${wt.rsaCode}" có ${wt.rsaCode.length} ký tự (chuẩn ${expectedRsaLen} ký tự).`,
      'Kiểm tra và nhập đúng mã RSA 12 ký tự khớp VIN và biển số.',
      `Mã RSA "${wt.rsaCode}" bị sai số ký tự (chuẩn 12 ký tự), check sửa lại cho khớp xe nha.`
    );
  }
  if (wt.plateMatchesAsset === false) {
    add(
      'WT-01',
      SEVERITY.RED,
      'Biển số xe trên WT KHÔNG khớp hồ sơ xe trên hệ thống (plateMatchesAsset = false).',
      'Kiểm tra và chỉnh lại biển số / VIN khớp đúng hồ sơ xe.',
      'Biển số xe trên WT đang lệch với hồ sơ xe (VIN), check sửa lại giúp a nha.'
    );
  }
  if (/tạo bù|tao_?bu|backfill/i.test(`${wt.costNote} ${wt.towingReason} ${wt.customerNote}`)) {
    if (!/rsa tạo bù/i.test(wt.customerNote || '')) {
      add(
        'WT-01',
        SEVERITY.RED,
        'RSA tạo bù nhưng ô "Khách hàng ghi chú" thiếu từ khóa "RSA tạo bù".',
        'Bổ sung đúng cụm từ "RSA tạo bù" vào ô Khách hàng ghi chú và đính kèm ảnh CSKH VF xác nhận.',
        'RSA tạo bù thì ghi rõ chữ "RSA tạo bù" vô ô Khách hàng ghi chú với kèm ảnh CSKH VinFast xác nhận nha.'
      );
    }
  }

  // WT-02: So sánh km (Google Maps vs DMS)
  const kmTolerance = Number(config?.wt?.kmTolerancePercent ?? 2);
  const kmCheck = compareKm(manualGmapsKm, wt.kmDms, kmTolerance);
  if (manualGmapsKm === null) {
    add(
      'WT-02',
      SEVERITY.YELLOW,
      `Chưa nhập km Google Maps (DMS đang khai ${wt.kmDms ?? MISSING_DATA_LABEL} km${wt.kmApp !== null ? `, App ${wt.kmApp} km` : ''}).`,
      'Bấm link Google Maps để đo quãng đường ngắn nhất 1 chiều và nhập vào ô km Google Maps.'
    );
  } else if (kmCheck.status === 'OVER_CLAIMED') {
    add(
      'WT-02',
      SEVERITY.RED,
      `Km khai DMS (${wt.kmDms} km) cao hơn Google Maps (${manualGmapsKm} km) là +${kmCheck.diffPercent.toFixed(1)}% (vượt ±${kmTolerance}%).`,
      `Sửa km tính phí thành B = ${kmCheck.recommendedB} km (không chấp nhận lý do đường sửa/đi vòng).`,
      `Đo Google Maps có ${manualGmapsKm} km mà WT đang khai ${wt.kmDms} km, sửa lại thành ${kmCheck.recommendedB} km rồi tính lại tiền cứu hộ giúp a nha (cấp 2 không duyệt lý do đi vòng đâu).`
    );
  } else if (kmCheck.status === 'UNDER_CLAIMED') {
    add(
      'WT-02',
      SEVERITY.YELLOW,
      `Km DMS (${wt.kmDms} km) thấp hơn Google Maps (${manualGmapsKm} km) ${kmCheck.diffPercent.toFixed(1)}% (chỉ cảnh báo, không chặn).`,
      'Đối chiếu biên bản giao nhận (cấp 2 vẫn duyệt theo km thực tế).'
    );
  } else if (kmCheck.status === 'OK') {
    add('WT-02', SEVERITY.GREEN, `Km hợp lệ: DMS ${wt.kmDms} km vs Google Maps ${manualGmapsKm} km (lệch ${kmCheck.diffPercent.toFixed(1)}%).`);
  }

  // WT-03: Vị trí RSA / ĐL gần nhất
  if (wt.kmApp !== null && manualGmapsKm !== null && Math.abs(wt.kmApp - manualGmapsKm) / Math.max(1, manualGmapsKm) > 0.35) {
    add(
      'WT-03',
      SEVERITY.YELLOW,
      `Km App (${wt.kmApp} km) lệch lớn so với Google Maps (${manualGmapsKm} km) – nghi sai vị trí/trùng tên xã.`,
      'Xác minh lại vị trí RSA thực tế (tránh nhầm tỉnh/xã trùng tên như Tân Quới – Vĩnh Long vs Tân Long – Đồng Tháp).'
    );
  }
  if (/đl khác gần hơn|đại lý gần hơn/i.test(`${wt.towingReason} ${wt.costNote}`) && !/\+đl gần nhất/i.test(wt.towingReason || '')) {
    add(
      'WT-03',
      SEVERITY.RED,
      'Có đại lý gần hơn nhưng ô "Nguyên nhân cứu hộ" thiếu ghi chú "+ĐL gần nhất x km".',
      'Bổ sung "+ĐL gần nhất x km" vào ô Nguyên nhân cứu hộ.',
      'Có đại lý khác gần hơn thì ghi thêm "+ĐL gần nhất x km" vô ô Nguyên nhân cứu hộ nha.'
    );
  }

  // WT-04: Phạm vi miễn phí (GSM / biển vàng) – tận dụng boolean thật isRescueBatteryDead & isRescue12VBattery
  const commercialKeywords = config?.wc?.commercialVehicleIndicators || ['gsm', 'xanh sm', 'biển vàng', 'taxi', 'doanh nghiệp'];
  const isCommercial =
    Boolean(wt.isGsm) || commercialKeywords.some((kw) => String(wt.vehicleUsageText || '').toLowerCase().includes(kw));
  const isBatteryOrJumpCause =
    Boolean(wt.isRescueBatteryDead) ||
    Boolean(wt.isRescue12VBattery) ||
    /(hết pin|het_?pin|kích bình|kich_?binh|câu bình|12v)/i.test(`${wt.towingReason} ${wt.costNote}`);
  if (isCommercial && isBatteryOrJumpCause) {
    add(
      'WT-04',
      SEVERITY.RED,
      'Xe GSM / biển vàng doanh nghiệp KHÔNG được áp dụng miễn phí kích bình 12V và kéo xe hết pin.',
      'Kiểm tra đăng ký xe (chỉ trừ xe biển trắng cho khách thuê); không duyệt miễn phí nếu là xe dịch vụ/biển vàng.',
      'Xe GSM/biển vàng doanh nghiệp không được miễn phí kéo hết pin với kích bình 12V, check lại đăng ký xe giúp a nha.'
    );
  }

  // WT-05: ODO khớp WO & không nhỏ hơn lần vào xưởng trước
  if (wt.odoWt !== null && wt.odoWo !== null && wt.odoWt !== wt.odoWo) {
    add(
      'WT-05',
      SEVERITY.RED,
      `ODO trên WT (${wt.odoWt} km) không khớp ODO trên WO (${wt.odoWo} km).`,
      `Sửa lại ODO khớp với ảnh ODO thực tế và WO (${wt.odoWo} km).`,
      `Số ODO trên WT (${wt.odoWt}) lệch với WO (${wt.odoWo}), sửa lại cho khớp ảnh ODO giúp a nha.`
    );
  }
  const activeOdo = wt.odoWt ?? wt.odoWo;
  if (activeOdo !== null && wt.previousOdo !== null && activeOdo < wt.previousOdo) {
    add(
      'WT-05',
      SEVERITY.RED,
      `ODO (${activeOdo} km) nhỏ hơn ODO lần vào xưởng trước (${wt.previousOdo} km).`,
      'Kiểm tra lại ảnh ODO (đảm bảo không chụp nhầm Trip A/B).',
      `Số ODO (${activeOdo} km) nhỏ hơn lần vào xưởng trước (${wt.previousOdo} km), check lại ảnh ODO kẻo chụp nhầm Trip A/B nha.`
    );
  }

  // WT-06 & WT-12: Thời gian tiếp cận & phụ phí D, E
  const kmForArrival = manualGmapsKm ?? wt.kmDms ?? wt.kmApp;
  const allowedMinutes = kmForArrival !== null ? calcAllowedArrivalMinutes(kmForArrival, config) : null;
  let actualMinutes = context.arrivalMinutes !== undefined && context.arrivalMinutes !== null ? Number(context.arrivalMinutes) : null;
  if (actualMinutes === null && wt.rsaCreatedAt && wt.chvArrivedAt) {
    actualMinutes = Math.round((wt.chvArrivedAt.getTime() - wt.rsaCreatedAt.getTime()) / 60000);
  }

  const rsaTimeText = formatDateTimeVi(wt.rsaCreatedAt);
  const chvTimeText = formatDateTimeVi(wt.chvArrivedAt);
  const timePairText = rsaTimeText && chvTimeText ? ` (RSA tạo ${rsaTimeText} → CHV tới ${chvTimeText})` : '';

  const claimedSurcharges = [];
  if (wt.dispatchSurcharge > 0) claimedSurcharges.push('điều phối');
  if (wt.peakHourSurcharge > 0) claimedSurcharges.push('cao điểm');
  if (wt.nightSurcharge > 0) claimedSurcharges.push('ban đêm');
  if (wt.rescueCostHoliday > 0) claimedSurcharges.push('ngày lễ');

  let arrivalPassed = true;
  if (actualMinutes === null || allowedMinutes === null) {
    add(
      'WT-06',
      SEVERITY.YELLOW,
      `Thời gian tiếp cận (giờ tạo RSA / giờ CHV tới nơi): ${MISSING_DATA_LABEL}.`,
      'Kiểm tra tay giờ tạo RSA và giờ CHV tới nơi trên ảnh sự vụ RSA App.'
    );
  } else if (actualMinutes < 0) {
    arrivalPassed = false;
    const surchargeNote = claimedSurcharges.length > 0 ? ` Đang tính phụ phí (${claimedSurcharges.join(', ')}).` : '';
    add(
      'WT-06',
      SEVERITY.YELLOW,
      `Giờ CHV tới sớm hơn giờ tạo RSA ${formatDurationVi(actualMinutes)}${timePairText} – nghi RSA tạo bù hoặc nhập ngược ngày/giờ trên DMS.${surchargeNote}`,
      'Đối chiếu ảnh sự vụ RSA App; nếu là RSA tạo bù cần ghi "RSA tạo bù" + ảnh CSKH VF xác nhận.'
    );
  } else if (actualMinutes > allowedMinutes) {
    const hasDelayProof = Boolean(context.hasCustomerDelayProof);
    if (!hasDelayProof) {
      arrivalPassed = false;
      const isAbnormalGap = actualMinutes >= 1440;
      const durText = formatDurationVi(actualMinutes);

      if (claimedSurcharges.length > 0) {
        add(
          'WT-06',
          SEVERITY.RED,
          `CHV tới nơi sau ${durText} > ${allowedMinutes} phút cho phép (quãng ${kmForArrival} km)${timePairText} nhưng vẫn tính phụ phí (${claimedSurcharges.join(', ')})${isAbnormalGap ? ' – chênh lệch ≥ 24h, nghi nhập nhầm ngày/giờ trên DMS' : ''}.`,
          isAbnormalGap
            ? `Kiểm tra lại ngày/giờ tạo RSA & CHV tới trên DMS; nếu thực tế trễ giờ thì bỏ toàn bộ phụ phí (${claimedSurcharges.join(', ')}) hoặc bổ sung bằng chứng khách đồng ý lùi giờ.`
            : `Bỏ toàn bộ phụ phí (${claimedSurcharges.join(', ')}) (D = 1, E = 1), hoặc bổ sung bằng chứng khách đồng ý lùi giờ.`,
          isAbnormalGap
            ? `Giờ tạo RSA với giờ CHV tới đang lệch tận ${durText} mà còn tính phụ phí ${claimedSurcharges.join(', ')}, check lại xem có nhập nhầm ngày không nha, còn nếu tới trễ thật thì bỏ phụ phí ra giúp a.`
            : `CHV tới trễ ${actualMinutes} phút (quy định ${allowedMinutes} phút) mà vẫn tính phụ phí ${claimedSurcharges.join(', ')}, bỏ phụ phí ra giúp a nha (nếu khách hẹn lùi giờ thì chụp tin nhắn đính kèm lên).`
        );
      } else if (isAbnormalGap) {
        add(
          'WT-06',
          SEVERITY.YELLOW,
          `Thời gian tiếp cận trên DMS lệch bất thường: ${durText}${timePairText}. Đề xuất hiện KHÔNG tính phụ phí nào – nghi nhập nhầm ngày/giờ trên DMS hoặc RSA tạo bù.`,
          'Đối chiếu giờ tạo RSA & giờ CHV tới trên ảnh RSA App (nếu DMS nhập nhầm ngày/giờ thì chỉnh lại cho khớp).'
        );
      } else {
        add(
          'WT-06',
          SEVERITY.GREEN,
          `CHV tới nơi sau ${durText} > ${allowedMinutes} phút cho phép${timePairText}, nhưng đề xuất đã KHÔNG tính phụ phí nào (D = 1, E = 1) → hợp lệ.`
        );
      }
    } else {
      add('WT-06', SEVERITY.GREEN, `Khách hẹn lùi giờ có bằng chứng (${actualMinutes}p vs ${allowedMinutes}p)${timePairText}.`);
    }
  } else {
    add('WT-06', SEVERITY.GREEN, `Đạt thời gian tiếp cận (${actualMinutes}/${allowedMinutes} phút)${timePairText}.`);
  }

  // WT-07: Công thức CPCH
  const timeInfo = context.overrideD
    ? { D: Number(context.overrideD), label: 'Tùy chỉnh' }
    : determineTimeMultiplier(wt.rsaCreatedAt || wt.chvArrivedAt, config);
  const requestedE = context.overrideE !== undefined ? Number(context.overrideE) : Number(config?.wt?.multipliers?.dispatch ?? 1.15);

  const kmForCost = manualGmapsKm ?? wt.kmDms;
  const cpchResult =
    kmForCost !== null
      ? calcCpch(
          {
            km: kmForCost,
            a1: context.a1,
            pullFee: wt.pullFee,
            craneFee: wt.craneFee,
            rollerCount: wt.rollerCount,
            tollFee: wt.tollFee,
            D: timeInfo.D,
            E: requestedE,
            arrivalPassed,
          },
          config
        )
      : { cpch: null, missingA1: false };

  if (wt.pullFee > Number(config?.wt?.pricing?.maxPullFeeVnd ?? 1000000)) {
    add('WT-07', SEVERITY.RED, `Phí kéo xe (${wt.pullFee.toLocaleString('vi-VN')}đ) vượt mức tối đa 1.000.000đ.`, 'Giảm phí kéo xe ≤ 1.000.000đ.', 'Phí kéo xe đang quá mức tối đa 1 triệu, chỉnh lại ≤ 1 triệu giúp a nha.');
  }
  if (wt.craneFee > Number(config?.wt?.pricing?.maxCraneFeeVnd ?? 3000000)) {
    add('WT-07', SEVERITY.RED, `Phí cẩu xe (${wt.craneFee.toLocaleString('vi-VN')}đ) vượt mức tối đa 3.000.000đ.`, 'Giảm phí cẩu xe ≤ 3.000.000đ.', 'Phí cẩu xe đang quá mức tối đa 3 triệu, chỉnh lại ≤ 3 triệu giúp a nha.');
  }

  if (cpchResult.missingA1) {
    add(
      'WT-07',
      SEVERITY.YELLOW,
      `Quãng đường B = ${cpchResult.B} km (> 10 km) nhưng chưa cấu hình đơn giá A1 trong rules.json / tab Cấu hình.`,
      'Nhập đơn giá A1 (đ/km từ km thứ 11) ở tab Cấu hình để app tự tính lại CPCH.'
    );
  } else if (cpchResult.cpch !== null && wt.totalAmount !== null) {
    const costTolerance = Number(config?.wt?.costDiffToleranceVnd ?? 1000);
    const diff = Math.abs(wt.totalAmount - cpchResult.cpch);
    if (diff > costTolerance) {
      add(
        'WT-07',
        SEVERITY.RED,
        `Số tiền XDV đề xuất (${wt.totalAmount.toLocaleString('vi-VN')}đ) lệch ${diff.toLocaleString('vi-VN')}đ so với CPCH tính đúng (${cpchResult.cpch.toLocaleString('vi-VN')}đ trước VAT).`,
        `Sửa lại tổng CPCH trước VAT thành ${cpchResult.cpch.toLocaleString('vi-VN')}đ (${cpchResult.noteFormula}).`,
        `Tiền cứu hộ trước VAT đang khai ${wt.totalAmount.toLocaleString('vi-VN')}đ, tính đúng là ${cpchResult.cpch.toLocaleString('vi-VN')}đ (${cpchResult.noteFormula}), sửa lại giúp a nha.`
      );
    }
  }

  // WT-08: Ghi chú CPCH & nhập đúng ô
  if (!wt.costNote) {
    add(
      'WT-08',
      SEVERITY.YELLOW,
      'Ô ghi chú đại lý (dealerNote) đang trống – kiểm tra xem đã ghi công thức CPCH theo mẫu chuẩn chưa.',
      `Mẫu chuẩn: ${cpchResult.noteFormula || 'CPCH = 850k (10km đầu) + ...'}.`
    );
  }
  if (/con lăn/i.test(wt.costNote) && wt.rollerCount === 0 && wt.rollerFee === 0) {
    add(
      'WT-08',
      SEVERITY.RED,
      'Ghi chú có nhắc con lăn nhưng ô chi phí con lăn đang bằng 0 (nghi nhập sai ô như ca WT-26-09-0013).',
      'Kiểm tra và nhập chi phí con lăn (100.000đ/cái) vào đúng ô Con lăn.',
      'Tiền con lăn (100k/cái) đang nhập sai ô, nhập lại vô đúng ô Con lăn giúp a nha.'
    );
  }

  // WT-09: Chi phí phát sinh không hợp lệ (câu bình)
  const disallowedKeywords = config?.wt?.pricing?.disallowedExtraCostKeywords || ['câu bình'];
  if (wt.batteryJumpFee > 0 || disallowedKeywords.some((kw) => `${wt.costNote} ${wt.towingReason}`.toLowerCase().includes(kw))) {
    add(
      'WT-09',
      SEVERITY.RED,
      'Có khoản chi phí câu bình (không nằm trong danh mục được phép, dễ bị cấp 2 từ chối như ca WT-26-08-0002).',
      'Loại bỏ chi phí câu bình khỏi đề xuất WT.',
      'Bỏ khoản câu bình ra giúp a nha, khoản này cấp 2 không duyệt đâu.'
    );
  }

  // WT-10 & WT-11: Kiểm tra tự động từng ô docType thật của VinFast DMS + checklist 9 mục ảnh/video
  const attachments = wt.attachments || [];
  const fileCount = attachments.length;
  const checkedPhotoIds = Array.isArray(context.checkedPhotoIds) ? context.checkedPhotoIds : [];
  if (fileCount === 0) {
    add(
      'WT-10',
      SEVERITY.RED,
      'Không đọc được file ảnh/video đính kèm nào trên WT (cần đủ 9 mục bắt buộc).',
      'Bổ sung đủ 9 mục ảnh/video và biên bản giao nhận đủ 3 chữ ký (KH – XDV – ĐV cứu hộ).',
      'Chưa thấy up ảnh/video cứu hộ với biên bản giao nhận đủ 3 chữ ký, up bổ sung lên giúp a nha.'
    );
  } else {
    const presentDocTypes = new Set(attachments.map((a) => a.docType).filter(Boolean));
    if (presentDocTypes.size > 0) {
      const coreSlots = [
        ['vehicleRegistrationImages', 'Giấy tờ / Đăng ký xe'],
        ['odoImages', 'Ảnh ODO'],
        ['faultConditionImages', 'Ảnh/video hiện trạng lỗi'],
        ['rescueSceneImages', 'Ảnh/video thực hiện cứu hộ'],
        ['vehicleAtWorkshopImages', 'Ảnh xe về tới xưởng (nhận diện XDV)'],
        ['handoverReportImages', 'Biên bản giao nhận (đủ 3 chữ ký)'],
      ];
      const missingSlots = coreSlots.filter(([k]) => !presentDocTypes.has(k)).map(([, label]) => label);
      if (missingSlots.length > 0) {
        add(
          'WT-10',
          SEVERITY.RED,
          `Thiếu ảnh/video ở ${missingSlots.length} mục bắt buộc trên DMS: ${missingSlots.join(', ')}.`,
          `Bổ sung ảnh/video cho các mục còn thiếu: ${missingSlots.join(', ')}.`,
          `Còn thiếu: ${missingSlots.join(', ')}, up bổ sung lên giúp a nha.`
        );
      }
    }
    if (checkedPhotoIds.length < 9) {
      add(
        'WT-10',
        SEVERITY.YELLOW,
        `Đọc được ${fileCount} file đính kèm (đã tick ${checkedPhotoIds.length}/9 mục ảnh/video bắt buộc & 3 chữ ký biên bản giao nhận).`,
        'Mở xem ảnh xác nhận rõ nét, đúng ODO (không phải Trip), biên bản đủ 3 chữ ký (KH – XDV – ĐV cứu hộ).'
      );
    }
  }

  const hasRed = findings.some((f) => f.severity === SEVERITY.RED);
  const hasYellow = findings.some((f) => f.severity === SEVERITY.YELLOW);
  const verdict = hasRed ? VERDICT.NOT_OK : hasYellow ? VERDICT.NEED_PHOTO : VERDICT.OK;

  return {
    entityType: 'WT',
    code: wt.code,
    workOrderNumber: wt.workOrderNumber,
    licensePlate: wt.licensePlate,
    vin: wt.vin,
    cvdvFullName: wt.cvdvFullName,
    proposedAmount: wt.totalAmount,
    expectedAmount: cpchResult.cpch,
    cpchResult,
    kmCheck,
    allowedMinutes,
    actualMinutes,
    arrivalPassed,
    gmapsUrl,
    manualGmapsKm,
    deadline: null,
    verdict,
    findings,
    record: wt,
  };
}

// === src/tier2-memory.js ===
/**
 * Module "🧠 Tự soi giống Cấp 2 trả về & Sổ tay ghi nhớ" (Tier-2 Return Memory & Reminder Engine)
 *
 * Chức năng:
 * 1. Trích xuất toàn bộ lượt Cấp 2 / HO / BHTC / Hậu kiểm trả về hoặc khóa từ WC (approvalHistory) & WT (approvalDetails).
 * 2. Tự động rút kinh nghiệm (Auto-Learn) từ lịch sử cấp 2 trả về (chạy ngầm luôn khi quét chờ cấp 1 hoặc khi bấm quét thủ công).
 * 3. Chỉ nhắc KHI hồ sơ đang chờ cấp 1 THẬT SỰ có dấu hiệu sai / rủi ro giống các lần bị Cấp 2 trả về (không spam nhắc chung chung).
 * 4. Ngôn ngữ nhắc tự nhiên, gần gũi, nối thẳng vào bảng WC/WT, tin nhắn Zalo nhắc CVDV và prompt AI soi ảnh Gemini.
 */

// Các từ khóa quá chung chung không dùng một mình để tự kích hoạt cảnh báo (tránh báo oan trên hồ sơ sạch)
const GENERIC_STOP_KEYWORDS = new Set([
  'ảnh', 'video', 'file', 'km', 'hồ sơ', 'xe', 'lỗi', 'dtr', 'bckt', 'wc', 'wt', 'wo',
]);

/**
 * Bộ bài học kinh nghiệm thực tế S42001 đã bị cấp 2 trả về (khởi tạo mặc định).
 * Không bật alwaysRemind tràn lan – chỉ tự kích hoạt khi hồ sơ đang chờ cấp 1 có dấu hiệu sai tương tự.
 */
function createDefaultSeededMemories() {
  return [
    {
      id: 'seed_wc_campaign_cang_i',
      source: 'seed',
      entityType: 'WC',
      title: 'Sai loại hình bảo hành (như vụ càng chữ I)',
      triggerRuleIds: ['WC-03'],
      keywords: ['càng chữ i', 'cang chu i', 'chiến dịch cải tiến', 'fam'],
      alwaysRemind: false,
      reminderText: 'Xe thuộc chiến dịch (như mấy ca càng chữ I đợt trước) phải chọn loại hình Chiến dịch với làm BCKT theo bản tin nha, để bảo hành khác là bị cấp 2 hậu kiểm trả về kẹt bảng kê đó.',
      severity: 'yellow',
      enabled: true,
      hitCount: 3,
      examples: ['WC-S42001-26-11-17-39-0001', 'WC-S42001-26-11-14-48-0001', 'WC-S42001-26-11-14-07-0001'],
      cvdvs: [],
      sampleComments: ['BHTC: sai loại hình bảo hành'],
      ruleId: 'WC-03',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'seed_wc_dtc_time_of_fault',
      source: 'seed',
      entityType: 'WC',
      title: 'Thiếu báo cáo DTC tại thời điểm lỗi',
      triggerRuleIds: ['WC-07'],
      keywords: ['thiếu báo cáo dtc', 'chưa có dtc'],
      alwaysRemind: false,
      reminderText: 'Lỗi có mã DTC nhớ đính kèm file đọc lỗi DTC lúc chưa xóa lỗi (thấy rõ VIN với ngày giờ) nha, đợt trước bị cấp 2 trả về lỗi này rồi.',
      severity: 'yellow',
      enabled: true,
      hitCount: 1,
      examples: ['WC-S42001-26-27-26-0001'],
      cvdvs: [],
      sampleComments: ['Bổ sung DTC thời điểm lỗi'],
      ruleId: 'WC-07',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'seed_wt_late_no_surcharge',
      source: 'seed',
      entityType: 'WT',
      title: 'CHV tới trễ nhưng vẫn tính phụ phí',
      triggerRuleIds: ['WT-06'],
      keywords: ['hẹn lùi giờ', 'lùi giờ', 'khách hẹn'],
      alwaysRemind: false,
      reminderText: 'Ca nào CHV tới trễ giờ quy định thì bỏ hết phụ phí (điều phối, cao điểm, đêm, lễ) nha, trừ khi có ảnh tin nhắn/ghi âm khách đồng ý lùi giờ – lỗi này S42001 từng bị cấp 2 trả về khóa tới 9 ca rồi.',
      severity: 'yellow',
      enabled: true,
      hitCount: 9,
      examples: ['WT-26-10-0022', 'WT-26-10-0036', 'WT-26-09-0040', 'WT-26-09-0035'],
      cvdvs: [],
      sampleComments: ['Không đạt thời gian tiếp cận nhưng vẫn tính phụ phí điều phối / cao điểm / đêm'],
      ruleId: 'WT-06',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'seed_wt_km_gmaps_shortest',
      source: 'seed',
      entityType: 'WT',
      title: 'Khai km cao hơn Google Maps / nhầm địa chỉ xã',
      triggerRuleIds: ['WT-02', 'WT-03', 'WT-07'],
      keywords: ['đi vòng', 'đường sửa', 'sửa đường', 'cầu hư', 'lộ hư', 'tân quới', 'tân long'],
      alwaysRemind: false,
      reminderText: 'Đo lại Google Maps tuyến ngắn nhất 1 chiều rồi chốt đúng số km nha, cấp 2 không chấp nhận lý do đi vòng/đường sửa đâu (kiểm tra luôn địa chỉ kẻo nhầm xã trùng tên như Tân Quới Vĩnh Long với Tân Long Đồng Tháp).',
      severity: 'yellow',
      enabled: true,
      hitCount: 6,
      examples: ['WT-26-10-0031', 'WT-26-09-0039', 'WT-26-09-0049', 'WT-26-11-0007'],
      cvdvs: [],
      sampleComments: ['Tính sai tiền phần km thứ 11 trở đi / khai km cao hơn thực tế'],
      ruleId: 'WT-02 / WT-07',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'seed_wt_roller_jump_odo',
      source: 'seed',
      entityType: 'WT',
      title: 'Con lăn nhập sai ô / tính phí câu bình / ảnh ODO không đạt',
      triggerRuleIds: ['WT-05', 'WT-08', 'WT-09'],
      keywords: ['con lăn', 'câu bình', 'kích bình'],
      alwaysRemind: false,
      reminderText: 'Con lăn (100k/cái) nhớ nhập đúng ô Con lăn có ảnh kèm theo, bỏ khoản câu bình ra nha (cấp 2 từ chối đó), với soi kỹ ảnh ODO kẻo chụp nhầm Trip A/B.',
      severity: 'yellow',
      enabled: true,
      hitCount: 4,
      examples: ['WT-26-09-0013', 'WT-26-08-0002', 'WT-26-12-0001', 'WT-26-11-0040'],
      cvdvs: [],
      sampleComments: ['Chi phí con lăn nhập sai ô', 'Bị từ chối chi phí câu bình', 'Ảnh ODO không đạt'],
      ruleId: 'WT-05 / WT-08 / WT-09',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];
}

/**
 * Kiểm tra 1 bản ghi danh sách WC thô từ DMS có dấu hiệu từng bị Cấp 2 trả về / hậu kiểm / khóa không.
 */
function isWcTier2Candidate(raw, cutoffDate = null) {
  if (!raw || typeof raw !== 'object') return false;
  if (cutoffDate) {
    const dtStr = raw.updatedAt || raw.submitedAt || raw.submittedAt || raw.createdAt || raw.claimDate;
    if (dtStr) {
      const dt = new Date(dtStr);
      if (!Number.isNaN(dt.getTime()) && dt < cutoffDate) return false;
    }
  }
  const status = String(raw.status || raw.claimStatus || raw.approvalStatus || '').toUpperCase();
  if (/(LEVEL_?2_RETURN|LEVEL_?2_REJECT|REJECT|RETURN|DECLIN|LOCK|CANCEL|TRẢ VỀ|TỪ CHỐI|KHÓA)/i.test(status)) {
    return true;
  }
  if (Number(raw.isResubmissionLocked || 0) > 0 || raw.isResubmissionLocked === true) return true;
  if (Number(raw.isAudit || 0) > 0 || raw.isAudit === true) return true;
  if (raw.reason && String(raw.reason).trim()) return true;
  if (Number(raw.approvalSequence || 0) >= 2 && status !== 'APPROVED') return true;
  return false;
}

/**
 * Kiểm tra 1 bản ghi danh sách WT thô từ DMS có dấu hiệu từng bị Cấp 2 trả về / khóa không.
 */
function isWtTier2Candidate(raw, cutoffDate = null) {
  if (!raw || typeof raw !== 'object') return false;
  if (cutoffDate) {
    const dtStr = raw.updatedAt || raw.submitAt || raw.submittedAt || raw.createdAt;
    if (dtStr) {
      const dt = new Date(dtStr);
      if (!Number.isNaN(dt.getTime()) && dt < cutoffDate) return false;
    }
  }
  const status = String(raw.status || raw.towingStatus || raw.approvalStatus || '').toUpperCase();
  if (status === 'LEVEL_2_RETURNED') return true;
  if (Number(raw.level2ReturnCount || 0) > 0) return true;
  if (Boolean(raw.isSubmissionLocked)) return true;
  if (/(LEVEL_?2|REJECT|LOCK|TRẢ VỀ|TỪ CHỐI|KHÓA)/i.test(status)) return true;
  return false;
}

/**
 * Kiểm tra 1 mục trong lịch sử duyệt (WC approvalHistory hoặc WT approvalDetails) có phải là lượt Cấp 2 trả về / từ chối / hậu kiểm không.
 */
function isTier2RejectionHistoryItem(h, rec = {}) {
  if (!h || typeof h !== 'object') return false;

  const levelStr = String(h.level ?? '').toLowerCase();
  const actorStr = String(h.actor ?? '').toLowerCase();
  const actionStr = String(h.action ?? '').toLowerCase();
  const statusStr = String(h.status ?? '').toLowerCase();
  const prevStatusStr = String(h.previousStatus ?? '').toLowerCase();
  const commentStr = String(h.comment ?? '').toLowerCase();
  const recStatusStr = String(rec.status ?? '').toLowerCase();

  if (/level_?2_(return|reject)|tier_?2_(return|reject)|audit_(return|reject)/i.test(`${actionStr} ${statusStr}`)) {
    return true;
  }

  const isRejectAction = /(reject|return|declin|lock|cancel|trả về|từ chối|khóa|hậu kiểm)/i.test(
    `${actionStr} ${statusStr}`
  );
  if (!isRejectAction) return false;

  const isExplicitLevel1 =
    (/level_?1_return/i.test(`${actionStr} ${statusStr}`) || levelStr === '1') &&
    !/(bhtc|hậu kiểm|hau_?kiem|vinfast|vf\b|ho\b|cấp 2)/i.test(`${actorStr} ${commentStr}`);
  if (isExplicitLevel1) return false;

  const isLevel2Context =
    /^(2|3|l2|tier_?2|level_?2)$/i.test(levelStr.trim()) ||
    /pending_level_2|level_?2/i.test(prevStatusStr) ||
    /(2|l2|tier_?2|level_?2|vf|vinfast|bhtc|hậu kiểm|hau_?kiem|\bho\b|cấp 2|cap_?2)/i.test(
      `${levelStr} ${actorStr} ${commentStr} ${statusStr}`
    ) ||
    Boolean(rec.isAudit) ||
    Boolean(rec.isResubmissionLocked) ||
    Boolean(rec.isSubmissionLocked) ||
    /locked|khóa/i.test(recStatusStr);

  return isLevel2Context;
}

/**
 * Tìm nhóm lỗi tương ứng theo bộ từ khóa trong config.tier2Lessons.keywordGroups.
 */
function matchTier2KeywordGroup(comment, config = {}) {
  const keywordGroups = config?.tier2Lessons?.keywordGroups || [];
  const lower = String(comment || '').toLowerCase();
  for (const grp of keywordGroups) {
    if ((grp.keywords || []).some((kw) => lower.includes(String(kw).toLowerCase()))) {
      return grp;
    }
  }
  return null;
}

/**
 * Gợi ý từ khóa đặc thù (lọc bỏ từ quá chung chung) từ comment cấp 2 + tên phụ tùng/nguyên nhân cứu hộ.
 */
function suggestKeywordsFromEvent(ev, matchedGroup = null) {
  const kws = new Set();
  const addSafe = (raw) => {
    const k = String(raw || '').trim().toLowerCase();
    if (k.length >= 3 && !GENERIC_STOP_KEYWORDS.has(k)) kws.add(k);
  };

  if (matchedGroup && Array.isArray(matchedGroup.keywords)) {
    for (const k of matchedGroup.keywords.slice(0, 6)) addSafe(k);
  }
  const partOrCause = String(ev.contextHint || '').trim();
  if (partOrCause && partOrCause.length >= 3 && partOrCause.length <= 45) {
    addSafe(partOrCause);
  }
  const domainHints = [
    'càng chữ i', 'dtc', 'trip', 'con lăn', 'câu bình', 'kích bình', 'chiến dịch', 'fam',
    'phụ phí', 'điều phối', 'cao điểm', 'ban đêm', 'ngày lễ', 'biên bản', 'chữ ký', 'quyết toán',
    'google maps', 'biển vàng', 'gsm', 'đăng ký xe', 'serial', 'qr',
    'giờ công', 'stp', 'ccc', 'quá hạn', 'hết hạn', 'tạo bù', 'lùi giờ', 'đi vòng', 'đường sửa', '12v',
  ];
  const lowerComment = String(ev.comment || '').toLowerCase();
  for (const h of domainHints) {
    if (lowerComment.includes(h)) addSafe(h);
  }
  return Array.from(kws).slice(0, 8);
}

function parseRuleIds(ruleIdStr) {
  return String(ruleIdStr || '')
    .toUpperCase()
    .match(/\b(?:WC|WT)-\d{2}\b/g) || [];
}

/**
 * Quét & trích xuất toàn bộ các ca bị Cấp 2 trả về / từ chối / hậu kiểm / khóa
 * từ danh sách WC + WT đã chuẩn hóa.
 */
function extractTier2ReturnEvents(normalizedRecords, config = {}) {
  const events = [];
  const bucketMap = new Map();
  const unmatchedNewErrors = [];

  for (const rec of normalizedRecords || []) {
    if (!rec) continue;
    const history = Array.isArray(rec.approvalHistory) ? rec.approvalHistory : [];
    const matchedHistory = history.filter((h) => isTier2RejectionHistoryItem(h, rec));

    if (matchedHistory.length === 0) {
      const statusUpper = String(rec.status || '').toUpperCase();
      const raw = rec.raw || {};
      const l2ReturnCount = Number(raw.level2ReturnCount || 0);
      const hasFallbackSignal =
        statusUpper === 'LEVEL_2_RETURNED' ||
        l2ReturnCount > 0 ||
        Boolean(rec.isAudit) ||
        Boolean(rec.isResubmissionLocked) ||
        Boolean(rec.isSubmissionLocked) ||
        /locked|khóa/i.test(statusUpper);

      if (hasFallbackSignal) {
        const fallbackComment =
          String(
            raw.reason ||
              raw.cancellationReason ||
              raw.dealerResponseToVf ||
              (rec.isAudit ? 'Hồ sơ bị hậu kiểm (BHTC / Audit) – mở DMS xem chi tiết comment' : '') ||
              (l2ReturnCount > 0 ? `Đã từng bị cấp 2 trả về ${l2ReturnCount} lần (kiểm tra comment trên DMS)` : '') ||
              'Đề xuất bị cấp 2 trả về / khóa (chưa đọc được comment gốc)'
          ).trim();
        matchedHistory.push({
          actor: 'VinFast Cấp 2 / Hệ thống',
          level: 2,
          action: statusUpper || 'LEVEL_2_RETURNED',
          comment: fallbackComment,
          timestamp: rec.returnedAt || rec.submittedAt || (raw.updatedAt ? new Date(raw.updatedAt) : null),
        });
      }
    }

    const contextHint =
      rec.entityType === 'WC'
        ? rec.mainPartCode || rec.claimType || ''
        : rec.towingReason || rec.solutionRescue || '';

    for (const ev of matchedHistory) {
      const comment = String(ev.comment || '').trim() || '(Không có comment)';
      const matchedGroup = matchTier2KeywordGroup(comment, config);
      const groupName = matchedGroup ? matchedGroup.group : '⚠️ Lỗi mới – cần bổ sung rule';
      const ruleId = matchedGroup ? matchedGroup.ruleId : 'CHƯA CÓ RULE – cần lưu ghi nhớ';
      const isNewRuleNeeded = !matchedGroup;

      const eventObj = {
        id: `${rec.code}_${ev.timestamp ? new Date(ev.timestamp).getTime() : events.length}`,
        entityType: rec.entityType,
        code: rec.code,
        workOrderNumber: rec.workOrderNumber || '',
        licensePlate: rec.licensePlate || '',
        vin: rec.vin || '',
        cvdvFullName: rec.cvdvFullName || '',
        actor: ev.actor || 'Cấp 2 (VinFast)',
        action: ev.action || 'LEVEL_2_RETURNED',
        comment,
        timestamp: ev.timestamp ? new Date(ev.timestamp).toISOString() : null,
        group: groupName,
        ruleId,
        triggerRuleIds: parseRuleIds(ruleId),
        isNewRuleNeeded,
        contextHint,
        suggestedKeywords: suggestKeywordsFromEvent({ comment, contextHint }, matchedGroup),
      };
      events.push(eventObj);

      if (isNewRuleNeeded) {
        unmatchedNewErrors.push({
          code: rec.code,
          type: rec.entityType,
          cvdvFullName: rec.cvdvFullName,
          comment,
        });
      }

      if (!bucketMap.has(groupName)) {
        bucketMap.set(groupName, {
          group: groupName,
          ruleId,
          count: 0,
          examples: [],
          cvdvs: new Set(),
          rawComments: [],
          isNewRuleNeeded,
        });
      }
      const entry = bucketMap.get(groupName);
      entry.count += 1;
      if (entry.examples.length < 6 && !entry.examples.includes(rec.code)) entry.examples.push(rec.code);
      if (rec.cvdvFullName) entry.cvdvs.add(rec.cvdvFullName);
      if (entry.rawComments.length < 6 && !entry.rawComments.includes(comment)) entry.rawComments.push(comment);
    }
  }

  events.sort((a, b) => {
    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return tb - ta;
  });

  const rows = Array.from(bucketMap.values())
    .map((e) => ({
      group: e.group,
      count: e.count,
      examples: e.examples,
      cvdvs: Array.from(e.cvdvs),
      rawComments: e.rawComments,
      ruleId: e.ruleId,
      isNewRuleNeeded: e.isNewRuleNeeded,
    }))
    .sort((a, b) => Number(b.isNewRuleNeeded) - Number(a.isNewRuleNeeded) || b.count - a.count);

  return {
    scannedAt: new Date().toISOString(),
    totalRejectEvents: events.length,
    events,
    rows,
    unmatchedNewErrors,
  };
}

function slugifyMemoryKey(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);
}

/**
 * Tự động rút kinh nghiệm từ danh sách lượt cấp 2 trả về và gộp vào Sổ tay ghi nhớ hiện có.
 * - Không bật alwaysRemind tràn lan cho bài học tự học (chỉ nhắc khi thật sự khớp lỗi/phụ tùng/nguyên nhân).
 * - Không ghi đè ghi nhớ thủ công hoặc trạng thái bật/tắt người dùng đã chọn.
 */
function learnMemoriesFromTier2Events(events, existingMemories = [], config = {}) {
  const list = Array.isArray(existingMemories) ? existingMemories.map((m) => ({ ...m })) : [];
  const byId = new Map(list.map((m) => [m.id, m]));
  let addedCount = 0;
  let updatedCount = 0;

  const grouped = new Map();
  for (const ev of events || []) {
    const keyBase = ev.isNewRuleNeeded
      ? `auto_new_${ev.entityType}_${slugifyMemoryKey(ev.comment.slice(0, 48))}`
      : `auto_grp_${ev.entityType}_${slugifyMemoryKey(ev.group)}`;

    if (!grouped.has(keyBase)) {
      grouped.set(keyBase, {
        id: keyBase,
        entityType: ev.entityType || 'BOTH',
        title: ev.isNewRuleNeeded
          ? `${ev.comment.slice(0, 72)}${ev.comment.length > 72 ? '…' : ''}`
          : ev.group,
        ruleId: ev.ruleId || 'MEM-C2',
        triggerRuleIds: new Set(ev.triggerRuleIds || parseRuleIds(ev.ruleId)),
        isNewRuleNeeded: Boolean(ev.isNewRuleNeeded),
        keywords: new Set(ev.suggestedKeywords || []),
        examples: new Set(),
        cvdvs: new Set(),
        sampleComments: new Set(),
        count: 0,
      });
    }
    const g = grouped.get(keyBase);
    g.count += 1;
    if (ev.code) g.examples.add(ev.code);
    if (ev.cvdvFullName) g.cvdvs.add(ev.cvdvFullName);
    if (ev.comment) g.sampleComments.add(ev.comment);
    for (const kw of ev.suggestedKeywords || []) g.keywords.add(kw);
    for (const rId of ev.triggerRuleIds || parseRuleIds(ev.ruleId)) g.triggerRuleIds.add(rId);
  }

  const nowIso = new Date().toISOString();

  for (const g of grouped.values()) {
    const examples = Array.from(g.examples).slice(0, 6);
    const cvdvs = Array.from(g.cvdvs).slice(0, 8);
    const sampleComments = Array.from(g.sampleComments).slice(0, 4);
    const keywords = Array.from(g.keywords).slice(0, 8);
    const triggerRuleIds = Array.from(g.triggerRuleIds);

    if (byId.has(g.id)) {
      const existing = byId.get(g.id);
      existing.hitCount = Math.max(Number(existing.hitCount || 0), g.count);
      existing.examples = Array.from(new Set([...(existing.examples || []), ...examples])).slice(0, 6);
      existing.cvdvs = Array.from(new Set([...(existing.cvdvs || []), ...cvdvs])).slice(0, 8);
      existing.sampleComments = Array.from(new Set([...(existing.sampleComments || []), ...sampleComments])).slice(0, 4);
      existing.triggerRuleIds = Array.from(new Set([...(existing.triggerRuleIds || []), ...triggerRuleIds]));
      if (!existing.keywords || existing.keywords.length === 0) {
        existing.keywords = keywords;
      }
      existing.updatedAt = nowIso;
      updatedCount += 1;
    } else {
      const firstComment = sampleComments[0] || g.title;
      const firstEx = examples[0] ? ` (như ca ${examples[0]})` : '';
      const reminderText = `Đợt trước bị cấp 2 trả về lỗi này${firstEx}: "${firstComment}", check sửa kỹ lại giúp a để khỏi rớt cấp 2 nha.`;

      const mem = {
        id: g.id,
        source: 'auto',
        entityType: g.entityType,
        title: g.title,
        triggerRuleIds,
        keywords,
        alwaysRemind: false,
        reminderText,
        severity: 'yellow',
        enabled: true,
        hitCount: g.count,
        examples,
        cvdvs,
        sampleComments,
        ruleId: g.ruleId,
        updatedAt: nowIso,
      };
      list.unshift(mem);
      byId.set(mem.id, mem);
      addedCount += 1;
    }
  }

  return {
    memories: list,
    addedCount,
    updatedCount,
  };
}

/**
 * Tạo 1 mục ghi nhớ thủ công hoặc ghim từ 1 ca cấp 2 trả về cụ thể.
 */
function createMemoryFromEvent(ev, overrides = {}) {
  const id = overrides.id || `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const keywords = Array.isArray(overrides.keywords)
    ? overrides.keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
    : ev?.suggestedKeywords || [];
  const comment = String(ev?.comment || '').trim();
  const title =
    String(overrides.title || '').trim() ||
    (ev?.group && !ev.isNewRuleNeeded ? ev.group : comment.slice(0, 75) || 'Bài học cấp 2 mới');
  const reminderText =
    String(overrides.reminderText || '').trim() ||
    (comment ? `Lỗi này giống ca ${ev?.code || 'đợt trước'} bị cấp 2 trả về ("${comment}"), check kỹ lại giúp a nha.` : title);

  return {
    id,
    source: 'manual',
    entityType: overrides.entityType || ev?.entityType || 'BOTH',
    title,
    triggerRuleIds: Array.isArray(overrides.triggerRuleIds)
      ? overrides.triggerRuleIds
      : ev?.triggerRuleIds || parseRuleIds(ev?.ruleId),
    keywords,
    alwaysRemind: overrides.alwaysRemind !== undefined ? Boolean(overrides.alwaysRemind) : false,
    reminderText,
    severity: overrides.severity === 'red' ? 'red' : 'yellow',
    enabled: true,
    hitCount: Number(overrides.hitCount || 1),
    examples: ev?.code ? [ev.code] : [],
    cvdvs: ev?.cvdvFullName ? [ev.cvdvFullName] : [],
    sampleComments: comment ? [comment] : [],
    ruleId: ev?.ruleId || 'MEM-C2',
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Gom văn bản nội dung thật của hồ sơ (phụ tùng, công việc, yêu cầu KH, nguyên nhân cứu hộ, ghi chú)
 * để so khớp chính xác với các lỗi từng bị cấp 2 trả về.
 */
function buildClaimContentText(evalResult) {
  const rec = evalResult?.record || {};
  const parts = [
    rec.claimType,
    rec.warrantyType,
    rec.requestType,
    rec.famNo,
    rec.mainPartCode,
    rec.mainLaborCode,
    rec.cccCode,
    rec.customerRequest,
    rec.towingReason,
    rec.costNote,
    rec.customerNote,
    rec.solutionRescue,
    rec.locationAddress,
    rec.vehicleUsageText,
    rec.isRescueBatteryDead ? 'hết pin' : '',
    rec.isRescue12VBattery ? 'kích bình 12v' : '',
    ...(Array.isArray(rec.dtcCodes) ? rec.dtcCodes : []),
    ...(Array.isArray(rec.partLineItems) ? rec.partLineItems.map((p) => `${p.partCode || ''} ${p.partName || ''}`) : []),
    ...(Array.isArray(rec.workOrderLineItems) ? rec.workOrderLineItems.map((l) => `${l.laborCode || ''} ${l.laborName || ''}`) : []),
  ];
  return parts.filter(Boolean).join(' ').toLowerCase();
}

/**
 * Soi thông minh: CHỈ khớp khi hồ sơ đang chờ cấp 1 THẬT SỰ có dấu hiệu sai / rủi ro giống các lần bị Cấp 2 trả về:
 * 1. Đang bị lỗi (RED/YELLOW) trùng đúng rule mà cấp 2 từng trả về (VD: WC-03, WC-07, WT-02, WT-06, WT-08, WT-09).
 * 2. Hoặc khớp từ khóa đặc thù trên nội dung hồ sơ (VD: càng chữ I, câu bình, con lăn, đi vòng, đường sửa, tên phụ tùng từng rớt cấp 2).
 * 3. Hoặc người duyệt chủ động tick "Luôn nhắc" ở ghi nhớ thủ công.
 */
function matchMemoriesForClaim(evalResult, memories = []) {
  if (!evalResult || !Array.isArray(memories) || memories.length === 0) return [];
  const type = evalResult.entityType;
  const contentHaystack = buildClaimContentText(evalResult);
  const cvdvLower = String(evalResult.cvdvFullName || '').trim().toLowerCase();

  // Lấy danh sách ruleId đang bị lỗi thật (RED) hoặc cảnh báo cụ thể (trừ WC-11 STP chung chung & WT-10 đếm ảnh chung)
  const activeRedRuleIds = new Set(
    (evalResult.findings || [])
      .filter((f) => !f.isTier2Memory && f.severity === SEVERITY.RED)
      .map((f) => String(f.ruleId || '').toUpperCase())
  );
  const activeSpecificYellowRuleIds = new Set(
    (evalResult.findings || [])
      .filter(
        (f) =>
          !f.isTier2Memory &&
          f.severity === SEVERITY.YELLOW &&
          !/KHÔNG ĐỌC ĐƯỢC/i.test(String(f.message || '')) &&
          !['WC-11', 'WC-06', 'WC-07', 'WC-08', 'WC-09', 'WT-02', 'WT-10'].includes(String(f.ruleId || '').toUpperCase())
      )
      .map((f) => String(f.ruleId || '').toUpperCase())
  );

  const matched = [];
  for (const mem of memories) {
    if (!mem || mem.enabled === false) continue;
    const memType = String(mem.entityType || 'BOTH').toUpperCase();
    if (memType !== 'BOTH' && memType !== type) continue;

    const triggerRules = Array.isArray(mem.triggerRuleIds) && mem.triggerRuleIds.length > 0
      ? mem.triggerRuleIds.map((r) => String(r).toUpperCase())
      : parseRuleIds(mem.ruleId);

    const hitRedRules = triggerRules.filter((r) => activeRedRuleIds.has(r));
    const hitYellowRules = triggerRules.filter((r) => activeSpecificYellowRuleIds.has(r));

    const kws = Array.isArray(mem.keywords)
      ? mem.keywords
          .map((k) => String(k).trim().toLowerCase())
          .filter((k) => k.length >= 2 && !GENERIC_STOP_KEYWORDS.has(k))
      : [];
    const hitKeywords = kws.filter((kw) => contentHaystack.includes(kw));

    // Kiểm tra đặc biệt cho bài học Càng chữ I / Chiến dịch: nếu đã chọn đúng Chiến dịch rồi thì không cần nhắc nữa
    if (mem.id === 'seed_wc_campaign_cang_i') {
      const claimTypeLower = String(evalResult.record?.claimType || '').toLowerCase();
      if (/chiến dịch|campaign|continuous_improvement|con_improve/i.test(claimTypeLower)) {
        continue;
      }
    }

    // Kiểm tra đặc biệt cho bài học DTC: chỉ kích hoạt khi lỗi WC-07 thật sự liên quan DTC (không gắn nhầm vào thiếu DTR hay thiếu ảnh chung)
    if (mem.id === 'seed_wc_dtc_time_of_fault') {
      const hasDtcFinding = (evalResult.findings || []).some(
        (f) =>
          !f.isTier2Memory &&
          String(f.ruleId || '').toUpperCase() === 'WC-07' &&
          /\bdtc\b|chẩn đoán/i.test(`${f.message || ''} ${f.action || ''}`)
      );
      if (!hasDtcFinding && hitKeywords.length === 0) {
        continue;
      }
    }

    const isCvdvRepeat =
      Boolean(cvdvLower) &&
      Array.isArray(mem.cvdvs) &&
      mem.cvdvs.some((name) => String(name || '').trim().toLowerCase() === cvdvLower);

    const isMatched =
      Boolean(mem.alwaysRemind) ||
      hitRedRules.length > 0 ||
      hitYellowRules.length > 0 ||
      hitKeywords.length > 0;

    if (!isMatched) continue;

    let matchReason = '';
    if (hitRedRules.length > 0) {
      matchReason = `trùng lỗi ${hitRedRules.join(', ')} từng bị cấp 2 trả về`;
    } else if (hitKeywords.length > 0) {
      matchReason = `có "${hitKeywords.slice(0, 2).join(', ')}" giống ca cấp 2 trả về`;
    } else if (hitYellowRules.length > 0) {
      matchReason = `nghi giống lỗi ${hitYellowRules.join(', ')} từng bị cấp 2 trả về`;
    } else {
      matchReason = 'ghi nhớ anh đã ghim luôn nhắc';
    }
    if (isCvdvRepeat) {
      matchReason += ` (${evalResult.cvdvFullName} từng gặp)`;
    }

    const exStr = (mem.examples || []).length > 0 ? mem.examples[0] : '';
    const zaloHint = exStr
      ? `Lỗi này giống ca ${exStr} đợt trước bị cấp 2 trả về: ${mem.reminderText}`
      : mem.reminderText;

    matched.push({
      memoryId: mem.id,
      title: mem.title,
      reminderText: mem.reminderText,
      zaloHint,
      severity: mem.severity === 'red' ? SEVERITY.RED : SEVERITY.YELLOW,
      hitCount: Number(mem.hitCount || 1),
      examples: mem.examples || [],
      sampleComments: mem.sampleComments || [],
      ruleId: mem.ruleId || 'MEM-C2',
      matchedRuleIds: [...hitRedRules, ...hitYellowRules],
      matchReason,
    });
  }

  return matched;
}

/**
 * Gắn lời nhắc tự động khi hồ sơ đang chờ cấp 1 có dấu hiệu giống Cấp 2 trả về.
 * - Idempotent (gọi nhiều lần không nhân đôi finding).
 * - Ghi nhớ mức 🟡 nhắc nổi bật trên bảng & màn hình xem ảnh (và nối ghi chú nhỏ vào Zalo nếu khớp cùng lỗi đỏ).
 * - Ghi nhớ mức 🔴 tự chặn và đưa thẳng vào Comment trả về DMS & tin nhắn Zalo.
 */
function applyTier2MemoryReminders(evalResult, memories = []) {
  if (!evalResult) return evalResult;

  const baseFindings = (evalResult.findings || []).filter((f) => !f.isTier2Memory);
  const baseEval = { ...evalResult, findings: baseFindings };
  const matched = matchMemoriesForClaim(baseEval, memories);

  const addedFindings = matched.map((m) => {
    const exTag = m.examples[0] ? ` (VD đợt trước: ${m.examples[0]}, từng rớt ${m.hitCount} lần)` : '';
    return {
      ruleId: 'MEM-C2',
      severity: m.severity,
      message: `Giống lỗi cấp 2 trả về${exTag} – ${m.reminderText}`,
      action: m.reminderText,
      commentItem: m.severity === SEVERITY.RED ? m.zaloHint : '',
      isTier2Memory: true,
      memoryId: m.memoryId,
    };
  });

  const findings = [...baseFindings, ...addedFindings];
  const hasRed = findings.some((f) => f.severity === SEVERITY.RED);
  const hasYellow = findings.some((f) => f.severity === SEVERITY.YELLOW);
  const verdict = hasRed ? VERDICT.NOT_OK : hasYellow ? VERDICT.NEED_PHOTO : VERDICT.OK;

  return {
    ...evalResult,
    findings,
    verdict,
    tier2Reminders: matched,
  };
}

// === src/ops-control.js ===
/**
 * Module Kiểm soát Vận hành DMS toàn diện – XDV VinFast S42001 (CHỈ ĐỌC – GET ONLY).
 *
 * Giai đoạn 1 & Giai đoạn 3:
 * 1. Đếm ngược 3 ngày cho WC/WT đang BỊ TRẢ VỀ (chống khóa tự động + đếm số lần trả về /3).
 * 2. Săn WO bảo hành đã hoàn thành nhưng QUÊN TẠO WC (trước hạn 7 ngày WC-02) & Xe nằm xưởng lâu ngày (WIP Aging).
 * 3. Soát WC/WT đã duyệt (APPROVED) nhưng CHƯA LÊN BẢNG KÊ thanh toán (WCS/WTS) + cảnh báo kẹt bảng kê.
 * 4. Sổ theo dõi Kho phụ tùng thu hồi & lưu kho hậu kiểm (WC-13: thu hồi cấm hủy / ắc quy 12V 30 ngày / thường 60 ngày).
 * 5. Bảng KPI giao ban theo HỌ TÊN ĐẦY ĐỦ từng CVDV + tỷ lệ duyệt cấp 1 đúng hạn 3 ngày (mục tiêu >= 95%).
 * 6. Màn hình "☀️ Việc gấp hôm nay" & tin nhắn Zalo giao việc sáng tự nhiên.
 */


const OPS_MS_PER_DAY = 24 * 60 * 60 * 1000;

function opsStartOfDay(dt) {
  const d = new Date(dt);
  d.setHours(0, 0, 0, 0);
  return d;
}

function opsDiffDays(fromDt, toDt) {
  if (!fromDt || !toDt) return null;
  return Math.floor((opsStartOfDay(toDt).getTime() - opsStartOfDay(fromDt).getTime()) / OPS_MS_PER_DAY);
}

function opsAddDays(dt, days) {
  const d = new Date(dt);
  d.setDate(d.getDate() + days);
  return d;
}

function opsFmtDateShort(dt) {
  if (!dt) return '';
  const d = dt instanceof Date ? dt : new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

function opsFmtDateFull(dt) {
  if (!dt) return '';
  const d = dt instanceof Date ? dt : new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function opsFmtMoneyShort(n) {
  const v = toNumberOrNull(n);
  if (v === null) return '';
  return `${Math.round(v).toLocaleString('vi-VN')}đ`;
}

function extractCvdvName(raw, type = 'WC') {
  const candidates =
    type === 'WO'
      ? [
          'assignedServiceAdvisorName',
          'serviceAdvisorName',
          'serviceAdvisor.fullName',
          'serviceAdvisor.name',
          'advisorName',
          'createdByName',
        ]
      : type === 'WT'
      ? [
          'submittedBy',
          'submittedByName',
          'assignedServiceAdvisorName',
          'serviceAdvisorName',
          'createdByName',
          'updatedByName',
        ]
      : [
          'assignedServiceAdvisorName',
          'serviceAdvisorName',
          'submittedByName',
          'createdByName',
          'updatedByName',
        ];
  const val = pickFirst(raw, candidates);
  if (!val || typeof val !== 'string' || !val.trim()) return MISSING_DATA_LABEL;
  return val.trim();
}

function isReturnedStatus(status) {
  const s = String(status || '').toUpperCase();
  return /(LEVEL_?1_RETURN|LEVEL_?2_RETURN|RETURNED|REJECTED|NEED_REVISION|TRẢ VỀ)/i.test(s);
}

function isLockedRecord(raw) {
  const s = String(raw?.status || '').toUpperCase();
  return (
    Boolean(raw?.isResubmissionLocked) ||
    Boolean(raw?.isSubmissionLocked) ||
    Boolean(raw?.recordUnlock?.isLocked) ||
    /LOCKED|KHÓA/i.test(s)
  );
}

/**
 * 1A. Quét toàn bộ WC & WT đang bị trả về (Cấp 1 / Cấp 2) hoặc bị khóa
 * để đếm ngược hạn 3 ngày nộp lại & số lần bị trả về (tối đa 3 lần/cấp).
 */
function analyzeReturnedWatchlist(rawWcList = [], rawWtList = [], config = {}, nowInput = new Date()) {
  const now = toDateOrNull(nowInput) || new Date();
  const resubmitDays = Number(config?.wc?.deadlines?.resubmitDays ?? 3);
  const maxReject = Number(config?.wc?.deadlines?.maxRejectPerLevel ?? 3);
  const urgentRemaining = Number(config?.opsControl?.returnedUrgentRemainingDays ?? 1);

  const items = [];

  const pushRecord = (raw, entityType) => {
    if (!raw || typeof raw !== 'object') return;
    const status = String(raw.status || raw.claimStatus || raw.towingStatus || '').toUpperCase();
    const locked = isLockedRecord(raw);
    const returned = isReturnedStatus(status);
    if (!returned && !locked) return;
    if (/CANCELLED|APPROVED/i.test(status) && !locked) return;

    const code =
      pickFirst(raw, entityType === 'WT' ? ['wtCode', 'towingNumber', 'code'] : ['warrantyClaimNumber', 'claimNumber', 'code']) ||
      String(raw.id || MISSING_DATA_LABEL);
    const woNumber = pickFirst(raw, ['workOrderNumber', 'woNumber']) || '';
    const plate = pickFirst(raw, ['plateNumber', 'licensePlate', 'vehiclePlate']) || '';
    const vin = pickFirst(raw, ['vin', 'vehicleVin']) || '';
    const cvdvFullName = extractCvdvName(raw, entityType);
    const amount = toNumberOrNull(
      pickFirst(
        raw,
        entityType === 'WT'
          ? ['totalProposedAmount', 'totalAmount']
          : ['totalRequestedAmountInclTax', 'totalRequestedAmountExclTax', 'totalAmount']
      )
    );

    const returnedAt = toDateOrNull(pickFirst(raw, ['returnedAt', 'resubmissionLockedTime', 'updatedAt']));
    const deadlineDate =
      toDateOrNull(pickFirst(raw, ['recordReopen.resubmitDeadline', 'resubmitDeadline'])) ||
      (returnedAt ? opsAddDays(returnedAt, resubmitDays) : null);

    const daysElapsed = returnedAt ? opsDiffDays(returnedAt, now) : null;
    const remainingDays = deadlineDate ? opsDiffDays(now, deadlineDate) : null;

    const isLevel2 = /LEVEL_?2/i.test(status) || Number(raw.level2ReturnCount || 0) > 0;
    const returnCount = Number(
      pickFirst(raw, [
        isLevel2 ? 'level2ReturnCount' : 'recordReopen.level1ReturnCount',
        'level1ReturnCount',
        'returnCount',
      ]) || (returned ? 1 : 0)
    );
    const reason = String(pickFirst(raw, ['reason', 'returnReason', 'remarks', 'cancellationReason']) || '').trim();

    let severity = SEVERITY.YELLOW;
    if (locked || (remainingDays !== null && remainingDays <= urgentRemaining) || returnCount >= maxReject - 1) {
      severity = SEVERITY.RED;
    }

    items.push({
      entityType,
      code,
      workOrderNumber: woNumber,
      licensePlate: plate,
      vin,
      cvdvFullName,
      status,
      levelLabel: isLevel2 ? 'Cấp 2 trả về' : 'Cấp 1 trả về',
      isLocked: locked,
      amount,
      returnedAt: returnedAt ? returnedAt.toISOString() : null,
      deadlineDate: deadlineDate ? deadlineDate.toISOString() : null,
      daysElapsed,
      remainingDays,
      returnCount,
      maxReject,
      reason,
      severity,
    });
  };

  for (const r of rawWcList || []) pushRecord(r, 'WC');
  for (const r of rawWtList || []) pushRecord(r, 'WT');

  items.sort((a, b) => {
    if (a.isLocked !== b.isLocked) return a.isLocked ? -1 : 1;
    const ra = a.remainingDays ?? 99;
    const rb = b.remainingDays ?? 99;
    return ra - rb;
  });

  // Gom tin nhắn Zalo tự nhiên nhắc từng CVDV nộp lại trước khi bị khóa 3 ngày
  const byCvdvMap = new Map();
  for (const it of items) {
    if (!byCvdvMap.has(it.cvdvFullName)) byCvdvMap.set(it.cvdvFullName, []);
    byCvdvMap.get(it.cvdvFullName).push(it);
  }
  const zaloByCvdv = [];
  for (const [cvdvFullName, list] of byCvdvMap.entries()) {
    const lines = [];
    if (cvdvFullName === MISSING_DATA_LABEL) {
      lines.push(`Có ${list.length} hồ sơ bị trả về sắp chạm hạn 3 ngày (chưa rõ tên CVDV, check lại giúp a):`);
    } else {
      lines.push(`${cvdvFullName} ơi, sửa nộp lại gấp dùm a ${list.length === 1 ? 'hồ sơ bị trả về này' : `${list.length} hồ sơ bị trả về này`} kẻo quá 3 ngày DMS khóa nha:`);
    }
    list.forEach((it, idx) => {
      const meta = [it.licensePlate, it.workOrderNumber ? `WO ${it.workOrderNumber}` : ''].filter(Boolean).join(' - ');
      const metaTxt = meta ? ` (${meta})` : '';
      let deadlineTxt = '';
      if (it.isLocked) {
        deadlineTxt = 'đã bị khóa rồi, làm đề nghị mở khóa sớm giúp a';
      } else if (it.remainingDays !== null && it.remainingDays < 0) {
        deadlineTxt = `quá hạn ${Math.abs(it.remainingDays)} ngày rồi, kiểm tra liền kẻo khóa`;
      } else if (it.remainingDays === 0) {
        deadlineTxt = 'hôm nay là hạn cuối 3 ngày rồi, nộp lại liền trong ngày nha';
      } else if (it.remainingDays !== null) {
        deadlineTxt = `còn ${it.remainingDays} ngày (hạn ${opsFmtDateShort(it.deadlineDate)})`;
      } else {
        deadlineTxt = 'check hạn nộp lại trên DMS nha';
      }
      const turnWarn = it.returnCount >= maxReject - 1 ? `, đã trả về ${it.returnCount}/${maxReject} lần nên soát thật kỹ trước khi nộp` : '';
      const reasonTxt = it.reason ? ` (${it.reason})` : '';
      lines.push(`${idx + 1}. ${it.code}${metaTxt}: ${it.levelLabel}, ${deadlineTxt}${turnWarn}${reasonTxt}.`);
    });
    lines.push('Nộp lại xong nhắn a vào duyệt liền nha!');
    zaloByCvdv.push({ cvdvFullName, count: list.length, zaloMessage: lines.join('\n') });
  }

  return {
    total: items.length,
    lockedCount: items.filter((i) => i.isLocked).length,
    urgentCount: items.filter((i) => !i.isLocked && i.remainingDays !== null && i.remainingDays <= urgentRemaining).length,
    items,
    zaloByCvdv,
  };
}
function isWoSettled(raw) {
  const s = String(raw?.status || raw?.workOrderStatus || '').toUpperCase();
  if (/(CANCEL|VOID|DELETED|HỦY)/i.test(s)) {
    return { isSettled: false, isStrictlyInvoiced: false, cancelled: true, closed: true, settledAt: null, label: 'Đã hủy' };
  }

  const invDt = toDateOrNull(pickFirst(raw, ['invoicedDate', 'invoiceDate', 'settledAt', 'paidAt', 'settlementDate']));
  const endDt = toDateOrNull(pickFirst(raw, ['serviceEndTime', 'completedAt', 'closedAt']));

  const isInvoicedStatus = /(INVOICED|SETTLED|PAID|QUYẾT TOÁN|ĐÃ QUYẾT TOÁN|XUẤT HÓA ĐƠN)/i.test(s);
  const isClosedStatus = /(CLOSED|COMPLETED|FINISHED|DONE|ĐÓNG|HOÀN THÀNH)/i.test(s);

  if (invDt || isInvoicedStatus) {
    return {
      isSettled: true,
      isStrictlyInvoiced: true,
      cancelled: false,
      closed: true,
      settledAt: invDt || endDt || toDateOrNull(raw?.updatedAt),
      label: 'Đã quyết toán',
    };
  }

  if (isClosedStatus) {
    return {
      isSettled: true,
      isStrictlyInvoiced: false,
      cancelled: false,
      closed: true,
      settledAt: endDt || toDateOrNull(raw?.updatedAt),
      label: 'Đã hoàn thành / đóng lệnh',
    };
  }

  return {
    isSettled: false,
    isStrictlyInvoiced: false,
    cancelled: false,
    closed: false,
    settledAt: null,
    label: s || 'Đang mở',
  };
}

function isWoClosedOrCancelled(raw) {
  const info = isWoSettled(raw);
  return { closed: info.closed, cancelled: info.cancelled };
}
function hasWoLineItemDetails(raw) {
  if (!raw || typeof raw !== 'object') return false;
  const arrayKeys = [
    'lineItems',
    'workOrderLineItems',
    'partLineItems',
    'laborItems',
    'parts',
    'services',
    'materialItems',
    'spareParts',
    'jobs',
  ];
  return arrayKeys.some((k) => Array.isArray(raw[k]) && raw[k].length > 0);
}

function opsIsBillClassWarranty(bcRaw) {
  const bc = String(bcRaw || '').trim().toUpperCase();
  if (!bc) return false;
  if (
    bc === 'W' ||
    bc === 'WARRANTY' ||
    bc === 'CAMPAIGN' ||
    bc === 'RECALL' ||
    bc === 'BẢO HÀNH' ||
    bc === 'BAO HANH' ||
    bc === 'GOODWILL'
  ) {
    return true;
  }
  if (/^W[\s\-_/:(]/.test(bc)) return true;
  return false;
}

/**
 * Trích xuất chính xác các dòng hạng mục W (Bảo hành / Chiến dịch) trong chi tiết WO
 * (gồm cả Công lao động & Phụ tùng).
 */
function extractWoWarrantyWItems(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      hasWItems: false,
      hasLineDetails: false,
      wItems: [],
      wCount: 0,
      wTotalAmount: 0,
      wSummary: '',
      isCampaign: false,
      matchedBy: 'NONE',
    };
  }

  const laborSources = [
    ...(Array.isArray(raw.workOrderLineItems) ? raw.workOrderLineItems : []),
    ...(Array.isArray(raw.lineItems) ? raw.lineItems : []),
    ...(Array.isArray(raw.laborItems) ? raw.laborItems : []),
    ...(Array.isArray(raw.services) ? raw.services : []),
    ...(Array.isArray(raw.jobs) ? raw.jobs : []),
  ];
  const partSources = [
    ...(Array.isArray(raw.partLineItems) ? raw.partLineItems : []),
    ...(Array.isArray(raw.parts) ? raw.parts : []),
    ...(Array.isArray(raw.materialItems) ? raw.materialItems : []),
    ...(Array.isArray(raw.spareParts) ? raw.spareParts : []),
  ];

  const hasLineDetails = laborSources.length > 0 || partSources.length > 0;
  const wItems = [];
  const seenKeys = new Set();
  let isCampaign = false;

  const inspectList = (list, kind) => {
    for (const li of list) {
      if (!li || typeof li !== 'object') continue;
      const st = String(li.status || li.lineStatus || '').toUpperCase();
      if (/(CANCEL|VOID|DELETED|REJECT|HỦY)/i.test(st)) continue;

      const bcRaw = pickFirst(li, [
        'billClassification',
        'billingClassification',
        'billType',
        'paymentType',
        'payType',
        'chargeType',
        'billingType',
        'payerType',
        'accountType',
        'claimType',
        'warrantyType',
      ]);
      const bc = String(bcRaw || '').trim().toUpperCase();
      const hasCampaign = Array.isArray(li.campaigns) && li.campaigns.length > 0;
      const isW = opsIsBillClassWarranty(bc) || hasCampaign || li.isWarranty === true || li.isWarrantyItem === true;
      if (!isW) continue;

      const code = String(
        pickFirst(li, kind === 'PT' ? ['partCode', 'productCode', 'code', 'sku'] : ['laborCode', 'serviceCode', 'code']) || ''
      ).trim();
      const name = String(
        pickFirst(
          li,
          kind === 'PT'
            ? ['partName', 'productName', 'name', 'description']
            : ['laborName', 'serviceName', 'name', 'description', 'pscName']
        ) || ''
      ).trim();
      const dedupeKey = `${kind}:${li.id || ''}:${code.toUpperCase()}:${name.toLowerCase()}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const campaignNumber = hasCampaign
        ? String(li.campaigns[0]?.campaignNumber || li.campaigns[0]?.code || 'FAM').trim()
        : '';
      if (hasCampaign || bc === 'CAMPAIGN' || bc === 'RECALL') isCampaign = true;

      const amount =
        toNumberOrNull(
          pickFirst(li, [
            'amountInclTax',
            'totalInclTax',
            'totalAmountInclTax',
            'amountAfterDiscount',
            'amountExclTax',
            'totalAmount',
            'amount',
          ])
        ) || 0;

      wItems.push({
        kind,
        code,
        name: name || code || (kind === 'PT' ? 'Phụ tùng bảo hành' : 'Công việc bảo hành'),
        billClassification: bc || (hasCampaign ? 'W (Chiến dịch)' : 'W'),
        campaignNumber,
        amount,
      });
    }
  };

  inspectList(laborSources, 'CLĐ');
  inspectList(partSources, 'PT');

  const wTotalAmount = wItems.reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
  const previewNames = wItems
    .slice(0, 2)
    .map((x) => `${x.kind === 'PT' ? '[PT] ' : ''}${x.name}`)
    .join('; ');
  const extraCount = wItems.length > 2 ? ` (+${wItems.length - 2} mục)` : '';
  const wSummary = wItems.length > 0 ? `${wItems.length} hạng mục W: ${previewNames}${extraCount}` : '';

  return {
    hasWItems: wItems.length > 0,
    hasLineDetails,
    wItems,
    wCount: wItems.length,
    wTotalAmount,
    wSummary,
    isCampaign,
    matchedBy: wItems.length > 0 ? 'LINE_ITEM_W' : 'NONE',
  };
}

function detectWoWarrantyIndicator(raw) {
  const wInfo = extractWoWarrantyWItems(raw);
  if (wInfo.hasWItems) {
    const firstCamp = wInfo.wItems.find((x) => x.campaignNumber);
    const label = wInfo.isCampaign
      ? `Chiến dịch (${firstCamp?.campaignNumber || 'FAM'}) • ${wInfo.wCount} mục W`
      : `Hạng mục W (${wInfo.wCount} mục)`;
    return { isWarranty: true, label, wInfo, matchedBy: 'LINE_ITEM_W' };
  }

  // Nếu đã có đầy đủ chi tiết dòng mà KHÔNG có bất kỳ dòng nào phân loại W -> không báo nhầm từ tiêu đề
  if (wInfo.hasLineDetails) {
    return { isWarranty: false, label: '', wInfo, matchedBy: 'NONE' };
  }

  const metaText = [
    raw?.workType,
    raw?.orderType,
    raw?.serviceType,
    raw?.repairType,
    raw?.billClassification,
    raw?.paymentType,
    raw?.warrantyType,
    raw?.serviceCampaignNo,
  ]
    .filter(Boolean)
    .join(' ');

  if (/(warranty|bảo hành|campaign|chiến dịch|recall|fam)/i.test(metaText) || opsIsBillClassWarranty(raw?.billClassification)) {
    return {
      isWarranty: true,
      label: /campaign|chiến dịch|recall|fam/i.test(metaText) ? 'Chiến dịch (tiêu đề WO)' : 'Lệnh Bảo hành (chưa tải dòng W)',
      wInfo,
      matchedBy: 'WO_HEADER',
    };
  }

  if (raw?.isWarranty === true || raw?.hasWarranty === true) {
    return { isWarranty: true, label: 'Lệnh Bảo hành (chưa tải dòng W)', wInfo, matchedBy: 'WO_HEADER' };
  }

  return { isWarranty: false, label: '', wInfo, matchedBy: 'NONE' };
}

function classifyWoAgingReason(raw) {
  const s = String(raw?.status || raw?.workOrderStatus || '').toUpperCase();
  const txt = [
    s,
    raw?.subStatus,
    raw?.holdReason,
    raw?.note,
    raw?.remark,
    raw?.customerRequest,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (raw?.serviceEndTime && !raw?.invoicedDate) {
    return { code: 'DONE_UNCLOSED', label: 'Đã xong sửa chữa nhưng chưa đóng lệnh / xuất HĐ' };
  }
  if (/(wait.*part|chờ phụ tùng|vor|backorder|thiếu phụ tùng|đặt hàng)/i.test(txt)) {
    return { code: 'WAIT_PARTS', label: 'Đang chờ phụ tùng (VOR/BO)' };
  }
  if (/(wait.*warranty|dtr|bảo hành|chờ duyệt|approval|vf)/i.test(txt)) {
    return { code: 'WAIT_WARRANTY', label: 'Đang chờ duyệt bảo hành / DTR' };
  }
  if (/(insurance|bảo hiểm|giám định)/i.test(txt)) {
    return { code: 'WAIT_INSURANCE', label: 'Đang chờ bảo hiểm / thanh toán' };
  }
  return { code: 'OPEN_LONG', label: 'Đang mở lâu trên DMS (cần check tiến độ)' };
}

/**
 * Tạo danh sách tin nhắn Zalo gom theo HỌ TÊN ĐẦY ĐỦ từng CVDV nhắc úp hồ sơ WC
 * cho các lệnh WO có hạng mục W đã quyết toán.
 */
function buildMissingWcZaloGroups(missingWcAlerts = []) {
  const byCvdv = new Map();
  for (const m of missingWcAlerts || []) {
    const name = m.cvdvFullName || MISSING_DATA_LABEL;
    if (!byCvdv.has(name)) byCvdv.set(name, []);
    byCvdv.get(name).push(m);
  }

  const groups = [];
  for (const [cvdvFullName, list] of byCvdv.entries()) {
    const lines = [];
    if (cvdvFullName === MISSING_DATA_LABEL) {
      lines.push(`Có ${list.length} lệnh WO hạng mục W đã quyết toán nhưng chưa úp WC (chưa rõ tên CVDV, anh em check lại giúp a nha):`);
    } else {
      lines.push(`${cvdvFullName} ơi, mấy lệnh WO bảo hành (hạng mục W) này đã quyết toán rồi mà chưa thấy úp hồ sơ WC lên duyệt, làm sớm dùm a kẻo quá hạn 7 ngày nha:`);
    }

    list.forEach((m, idx) => {
      const dlTxt =
        m.remainingDays < 0
          ? `đã quá hạn 7 ngày mất ${Math.abs(m.remainingDays)} ngày rồi`
          : m.remainingDays === 0
          ? 'hôm nay là hạn chót 7 ngày rồi'
          : `còn ${m.remainingDays} ngày trước hạn 7 ngày (hạn ${opsFmtDateShort(m.deadlineDate)})`;
      const wcStateTxt =
        m.wcUploadStatus === 'DRAFT_NOT_SUBMITTED'
          ? `mới tạo WC nháp (${m.draftWcNumber || 'DRAFT'}) chưa bấm nộp lên duyệt`
          : 'chưa tạo hồ sơ WC trên DMS';
      const itemTxt = m.wSummary ? ` • ${m.wSummary}` : ` • ${m.warrantyLabel}`;
      const settledTxt = m.settledAt ? `quyết toán ${opsFmtDateShort(m.settledAt)}` : `xong ${m.daysSinceCompleted} ngày trước`;
      lines.push(`${idx + 1}. ${m.workOrderNumber} (${m.licensePlate}): ${settledTxt}${itemTxt} — ${wcStateTxt}, ${dlTxt}.`);
    });

    lines.push('Úp xong nhắn a vào kiểm duyệt liền nha!');
    groups.push({
      cvdvFullName,
      count: list.length,
      overdueCount: list.filter((x) => x.remainingDays < 0).length,
      draftCount: list.filter((x) => x.wcUploadStatus === 'DRAFT_NOT_SUBMITTED').length,
      zaloMessage: lines.join('\n'),
    });
  }

  return groups;
}

/**
 * Xuất bảng TSV để copy dán trực tiếp Excel / Google Sheet cho danh sách WO quyết toán thiếu WC.
 */
function buildMissingWcTsv(missingWcAlerts = []) {
  const headers = [
    'STT',
    'Mã WO',
    'Biển số',
    'VIN',
    'CVDV (họ tên đầy đủ)',
    'Trạng thái WO',
    'Ngày quyết toán',
    'Số hạng mục W',
    'Chi tiết hạng mục W',
    'Giá trị W ước tính',
    'Trạng thái WC',
    'Hạn nộp 7 ngày',
    'Còn lại (ngày)',
  ];
  const sanitize = (v) => String(v ?? '').replace(/[\t\r\n]+/g, ' ').trim();
  const rows = [headers.join('\t')];
  (missingWcAlerts || []).forEach((m, idx) => {
    const wcStatusLabel =
      m.wcUploadStatus === 'DRAFT_NOT_SUBMITTED'
        ? `Mới tạo nháp (${m.draftWcNumber || 'DRAFT'})`
        : 'Chưa tạo WC';
    rows.push(
      [
        idx + 1,
        m.workOrderNumber,
        m.licensePlate,
        m.vin,
        m.cvdvFullName,
        m.settledLabel || m.woStatus || '',
        opsFmtDateFull(m.settledAt || m.completedAt),
        m.wCount || 0,
        m.wSummary || m.warrantyLabel || '',
        m.wTotalAmount ? Math.round(m.wTotalAmount) : '',
        wcStatusLabel,
        opsFmtDateFull(m.deadlineDate),
        m.remainingDays,
      ]
        .map(sanitize)
        .join('\t')
    );
  });
  return rows.join('\n');
}

/**
 * 1B. Săn WO có hạng mục W (bảo hành) trạng thái đã quyết toán / hoàn thành
 * nhưng CHƯA úp hồ sơ bảo hành lên WC (hoặc mới để bản nháp DRAFT, trước hạn 7 ngày WC-02)
 * & Liệt kê xe nằm xưởng lâu ngày (WIP Aging).
 */
function analyzeWorkOrdersOps(rawWoList = [], rawWcList = [], config = {}, nowInput = new Date(), options = {}) {
  const now = toDateOrNull(nowInput) || new Date();
  const firstSubmitDays = Number(config?.wc?.deadlines?.firstSubmitDays ?? 7);
  const lookbackDays = Number(options.lookbackDays ?? config?.opsControl?.woMissingWcLookbackDays ?? 30);
  const missingWarnDays = Number(options.minDays ?? config?.opsControl?.woMissingWcWarnDays ?? 0);
  const missingUrgentRemaining = Number(config?.opsControl?.woMissingWcUrgentRemainingDays ?? 2);
  const agingWarnDays = Number(config?.opsControl?.woAgingWarnDays ?? 3);
  const agingRedDays = Number(config?.opsControl?.woAgingRedDays ?? 5);
  const agingCriticalDays = Number(config?.opsControl?.woAgingCriticalDays ?? 10);
  const strictlyInvoicedOnly = Boolean(options.settledOnly);

  // Tách rõ: WO đã nộp WC thật (không tính CANCELLED và không tính DRAFT) vs WO chỉ mới tạo bản nháp DRAFT
  const submittedWoNumbers = new Set();
  const submittedWoIds = new Set();
  const draftWcByWoNumber = new Map();
  const draftWcByWoId = new Map();

  for (const wc of rawWcList || []) {
    const st = String(wc?.status || '').toUpperCase();
    if (/CANCELLED|VOID|DELETED/i.test(st)) continue;
    const woNo = pickFirst(wc, ['workOrderNumber', 'woNumber']);
    const woId = pickFirst(wc, ['workOrderId', 'woId']);
    const isDraft = /^DRAFT$/i.test(st) || /NHÁP/i.test(st);
    if (isDraft) {
      if (woNo && !draftWcByWoNumber.has(String(woNo).trim().toUpperCase())) {
        draftWcByWoNumber.set(String(woNo).trim().toUpperCase(), wc);
      }
      if (woId && !draftWcByWoId.has(String(woId).trim())) {
        draftWcByWoId.set(String(woId).trim(), wc);
      }
      continue;
    }
    if (woNo) submittedWoNumbers.add(String(woNo).trim().toUpperCase());
    if (woId) submittedWoIds.add(String(woId).trim());
  }

  const missingWcAlerts = [];
  const agingWos = [];
  let hydratedWoCount = 0;
  let settledWoCheckedCount = 0;
  let unhydratedSettledCount = 0;

  for (const wo of rawWoList || []) {
    if (!wo || typeof wo !== 'object') continue;
    const woNumber = String(pickFirst(wo, ['workOrderNumber', 'woNumber', 'code']) || '').trim();
    const woId = wo.id ? String(wo.id).trim() : '';
    const plate = String(pickFirst(wo, ['licensePlate', 'plateNumber', 'vehiclePlate']) || '').trim();
    const vin = String(pickFirst(wo, ['vin', 'vehicleVin']) || '').trim();
    const cvdvFullName = extractCvdvName(wo, 'WO');
    const status = String(wo.status || wo.workOrderStatus || '').toUpperCase();
    const settledInfo = isWoSettled(wo);
    if (settledInfo.cancelled) continue;

    const lineLoaded = hasWoLineItemDetails(wo);
    if (lineLoaded) hydratedWoCount += 1;

    const openedAt = toDateOrNull(pickFirst(wo, ['repairOrderOpenedAt', 'openedAt', 'createdAt']));
    const completedAt = settledInfo.settledAt || toDateOrNull(pickFirst(wo, ['invoicedDate', 'serviceEndTime', 'completedAt', 'closedAt']));
    const hasSubmittedWc =
      (woNumber && submittedWoNumbers.has(woNumber.toUpperCase())) ||
      (woId && submittedWoIds.has(woId));
    const draftWc =
      (!hasSubmittedWc && woNumber ? draftWcByWoNumber.get(woNumber.toUpperCase()) : null) ||
      (!hasSubmittedWc && woId ? draftWcByWoId.get(woId) : null) ||
      null;

    const isEligibleSettled = strictlyInvoicedOnly ? settledInfo.isStrictlyInvoiced : settledInfo.isSettled;

    if (isEligibleSettled) {
      settledWoCheckedCount += 1;
      if (!lineLoaded && !hasSubmittedWc) unhydratedSettledCount += 1;
    }

    // (1) Săn WO có hạng mục W (bảo hành) đã quyết toán / hoàn thành nhưng chưa úp hồ sơ WC lên duyệt
    const warrantyInfo = detectWoWarrantyIndicator(wo);
    if (warrantyInfo.isWarranty && !hasSubmittedWc && isEligibleSettled) {
      const baseDt = completedAt || toDateOrNull(wo.updatedAt);
      const daysSinceCompleted = baseDt ? opsDiffDays(baseDt, now) : null;
      if (daysSinceCompleted !== null && daysSinceCompleted >= missingWarnDays && daysSinceCompleted <= lookbackDays) {
        const deadlineDate = opsAddDays(baseDt, firstSubmitDays);
        const remainingDays = opsDiffDays(now, deadlineDate);
        const severity = remainingDays <= missingUrgentRemaining ? SEVERITY.RED : SEVERITY.YELLOW;
        const wInfo = warrantyInfo.wInfo || {};
        const draftWcNumber = draftWc
          ? String(pickFirst(draftWc, ['warrantyClaimNumber', 'claimNumber', 'code']) || draftWc.id || 'DRAFT')
          : null;
        missingWcAlerts.push({
          woId,
          workOrderNumber: woNumber || woId || MISSING_DATA_LABEL,
          licensePlate: plate || MISSING_DATA_LABEL,
          vin: vin || MISSING_DATA_LABEL,
          cvdvFullName,
          woStatus: status,
          settledLabel: settledInfo.label,
          isStrictlyInvoiced: settledInfo.isStrictlyInvoiced,
          warrantyLabel: warrantyInfo.label,
          matchedBy: warrantyInfo.matchedBy,
          wItems: wInfo.wItems || [],
          wCount: wInfo.wCount || 0,
          wTotalAmount: wInfo.wTotalAmount || 0,
          wSummary: wInfo.wSummary || '',
          isCampaign: Boolean(wInfo.isCampaign),
          wcUploadStatus: draftWc ? 'DRAFT_NOT_SUBMITTED' : 'NO_WC',
          draftWcNumber,
          settledAt: baseDt.toISOString(),
          completedAt: baseDt.toISOString(),
          deadlineDate: deadlineDate.toISOString(),
          daysSinceCompleted,
          remainingDays,
          isOverdue: remainingDays < 0,
          severity,
          customerRequest: String(wo.customerRequest || '').trim().slice(0, 100),
        });
      }
    }

    // (2) Xe nằm xưởng lâu ngày (WO đang mở)
    if (!settledInfo.closed && openedAt) {
      const openDays = opsDiffDays(openedAt, now);
      if (openDays !== null && openDays >= agingWarnDays) {
        const reason = classifyWoAgingReason(wo);
        const severity = openDays >= agingRedDays ? SEVERITY.RED : SEVERITY.YELLOW;
        agingWos.push({
          workOrderNumber: woNumber || woId || MISSING_DATA_LABEL,
          licensePlate: plate || MISSING_DATA_LABEL,
          vin: vin || MISSING_DATA_LABEL,
          cvdvFullName,
          status,
          openedAt: openedAt.toISOString(),
          openDays,
          isCritical: openDays >= agingCriticalDays,
          reasonCode: reason.code,
          reasonLabel: reason.label,
          severity,
          customerRequest: String(wo.customerRequest || '').trim().slice(0, 100),
        });
      }
    }
  }

  missingWcAlerts.sort((a, b) => a.remainingDays - b.remainingDays);
  agingWos.sort((a, b) => b.openDays - a.openDays);

  // Gom tin nhắn Zalo tự nhiên nhắc từng CVDV về WO quên lên WC & xe nằm xưởng lâu
  const cvdvBucket = new Map();
  const ensure = (name) => {
    if (!cvdvBucket.has(name)) cvdvBucket.set(name, { missing: [], aging: [] });
    return cvdvBucket.get(name);
  };
  for (const m of missingWcAlerts) ensure(m.cvdvFullName).missing.push(m);
  for (const a of agingWos.filter((x) => x.severity === SEVERITY.RED)) ensure(a.cvdvFullName).aging.push(a);

  const zaloByCvdv = [];
  for (const [cvdvFullName, grp] of cvdvBucket.entries()) {
    const lines = [];
    if (cvdvFullName === MISSING_DATA_LABEL) {
      lines.push('Mấy lệnh WO này chưa rõ tên CVDV, anh em check lại giúp a nha:');
    } else {
      lines.push(`${cvdvFullName} ơi, check xử lý dùm a mấy lệnh WO này nha:`);
    }
    let idx = 1;
    for (const m of grp.missing) {
      const dlTxt =
        m.remainingDays < 0
          ? `quá hạn 7 ngày mất ${Math.abs(m.remainingDays)} ngày rồi`
          : m.remainingDays === 0
          ? 'hôm nay là hạn chót 7 ngày rồi'
          : `còn ${m.remainingDays} ngày trước hạn 7 ngày (hạn ${opsFmtDateShort(m.deadlineDate)})`;
      const wcStateTxt =
        m.wcUploadStatus === 'DRAFT_NOT_SUBMITTED'
          ? `mới tạo WC nháp (${m.draftWcNumber || 'DRAFT'}) chưa nộp lên duyệt`
          : 'chưa thấy úp lên WC';
      const detailTxt = m.wSummary || m.warrantyLabel;
      lines.push(
        `${idx++}. WO ${m.workOrderNumber} (${m.licensePlate}): ${detailTxt}, ${m.settledLabel.toLowerCase()} ${m.daysSinceCompleted} ngày trước mà ${wcStateTxt}, làm liền kẻo trễ (${dlTxt}).`
      );
    }
    for (const a of grp.aging) {
      lines.push(`${idx++}. WO ${a.workOrderNumber} (${a.licensePlate}): xe mở lệnh ${a.openDays} ngày rồi (${a.reasonLabel}), cập nhật tiến độ hoặc đóng lệnh giúp a nha.`);
    }
    lines.push('Xong báo lại a nắm nha!');
    zaloByCvdv.push({
      cvdvFullName,
      missingCount: grp.missing.length,
      agingCount: grp.aging.length,
      zaloMessage: lines.join('\n'),
    });
  }

  return {
    scannedWoCount: (rawWoList || []).length,
    hydratedWoCount,
    settledWoCheckedCount,
    unhydratedSettledCount,
    noWcCount: missingWcAlerts.filter((x) => x.wcUploadStatus === 'NO_WC').length,
    draftOnlyWcCount: missingWcAlerts.filter((x) => x.wcUploadStatus === 'DRAFT_NOT_SUBMITTED').length,
    overdueWcCount: missingWcAlerts.filter((x) => x.isOverdue).length,
    totalMissingWAmount: missingWcAlerts.reduce((s, x) => s + (Number(x.wTotalAmount) || 0), 0),
    missingWcAlerts,
    missingWcZaloByCvdv: buildMissingWcZaloGroups(missingWcAlerts),
    agingWos,
    zaloByCvdv,
  };
}

/**
 * 1C. Soát WC & WT đã APPROVED nhưng chưa gom vào bảng kê thanh toán (WCS / WTS)
 * & cảnh báo WC đang nằm trong bảng kê nhưng bị hậu kiểm / trả về.
 */
function analyzeUnbilledApproved(rawWcList = [], rawWtList = []) {
  const unbilledWc = [];
  const unbilledWt = [];
  const atRiskWcs = [];

  for (const wc of rawWcList || []) {
    if (!wc || typeof wc !== 'object') continue;
    const status = String(wc.status || '').toUpperCase();
    const code = pickFirst(wc, ['warrantyClaimNumber', 'claimNumber', 'code']) || String(wc.id || '');
    const wcsNumber = pickFirst(wc, ['linkedWcsNumber', 'wcsNumber']);
    const wcsId = pickFirst(wc, ['linkedWcsId', 'wcsId']);
    const amount = toNumberOrNull(pickFirst(wc, ['totalRequestedAmountInclTax', 'totalRequestedAmountExclTax'])) || 0;
    const cvdvFullName = extractCvdvName(wc, 'WC');
    const approvedAt = toDateOrNull(pickFirst(wc, ['approvedDate', 'updatedAt']));

    if (status === 'APPROVED' && !wcsNumber && !wcsId) {
      unbilledWc.push({
        entityType: 'WC',
        code,
        workOrderNumber: pickFirst(wc, ['workOrderNumber']) || '',
        vin: pickFirst(wc, ['vin']) || '',
        cvdvFullName,
        amount,
        approvedAt: approvedAt ? approvedAt.toISOString() : null,
      });
    }

    if ((wcsNumber || wcsId) && (Boolean(wc.isAudit) || isReturnedStatus(status) || isLockedRecord(wc))) {
      atRiskWcs.push({
        code,
        wcsNumber: wcsNumber || String(wcsId),
        status,
        isAudit: Boolean(wc.isAudit),
        cvdvFullName,
        amount,
      });
    }
  }

  for (const wt of rawWtList || []) {
    if (!wt || typeof wt !== 'object') continue;
    const status = String(wt.status || '').toUpperCase();
    const code = pickFirst(wt, ['wtCode', 'towingNumber', 'code']) || String(wt.id || '');
    const wtsCode = pickFirst(wt, ['linkedWtsCode', 'wtsCode']);
    const wtsId = pickFirst(wt, ['linkedWtsId', 'wtsId']);
    const amount = toNumberOrNull(pickFirst(wt, ['totalProposedAmount', 'totalAmount'])) || 0;
    const cvdvFullName = extractCvdvName(wt, 'WT');
    const approvedAt = toDateOrNull(pickFirst(wt, ['approvedAt', 'level2ApprovedAt', 'updatedAt']));

    if (status === 'APPROVED' && !wtsCode && !wtsId) {
      unbilledWt.push({
        entityType: 'WT',
        code,
        licensePlate: pickFirst(wt, ['plateNumber', 'licensePlate']) || '',
        vin: pickFirst(wt, ['vin']) || '',
        cvdvFullName,
        amount,
        approvedAt: approvedAt ? approvedAt.toISOString() : null,
      });
    }
  }

  const totalUnbilledWcVnd = unbilledWc.reduce((sum, x) => sum + x.amount, 0);
  const totalUnbilledWtVnd = unbilledWt.reduce((sum, x) => sum + x.amount, 0);

  const lines = [];
  if (unbilledWc.length > 0 || unbilledWt.length > 0 || atRiskWcs.length > 0) {
    lines.push('Nhờ bộ phận Bảo hành / Kế toán soát bảng kê thanh toán S42001 giúp a nha:');
    if (unbilledWc.length > 0) {
      lines.push(`- Đang có ${unbilledWc.length} WC đã duyệt (tổng ${opsFmtMoneyShort(totalUnbilledWcVnd)}) chưa gom vào bảng kê WCS.`);
    }
    if (unbilledWt.length > 0) {
      lines.push(`- Đang có ${unbilledWt.length} WT đã duyệt (tổng ${opsFmtMoneyShort(totalUnbilledWtVnd)}) chưa gom vào bảng kê WTS.`);
    }
    if (atRiskWcs.length > 0) {
      lines.push(`- Chú ý có ${atRiskWcs.length} WC đang nằm trong bảng kê (${atRiskWcs.map((x) => `${x.code} ở ${x.wcsNumber}`).slice(0, 3).join(', ')}) bị hậu kiểm/trả về, check sớm kẻo kẹt xuất bảng kê nha!`);
    }
  }

  return {
    unbilledWc,
    unbilledWt,
    atRiskWcs,
    totalUnbilledWcVnd,
    totalUnbilledWtVnd,
    totalUnbilledVnd: totalUnbilledWcVnd + totalUnbilledWtVnd,
    zaloMessage: lines.join('\n'),
  };
}

/**
 * 3A. Sổ theo dõi Kho phụ tùng thu hồi & Lưu kho hậu kiểm (WC-13).
 * - Pin lithium/cao áp, túi khí, động cơ, PDU, bộ sạc: Cấm hủy, chờ VinFast thu hồi.
 * - Ắc quy 12V: lưu tối thiểu 30 ngày từ ngày duyệt.
 * - Phụ tùng khác: lưu tối thiểu 60 ngày từ ngày duyệt.
 */
function analyzeRetentionParts(rawWcList = [], config = {}, nowInput = new Date()) {
  const now = toDateOrNull(nowInput) || new Date();
  const lookbackDays = Number(config?.opsControl?.retentionLookbackDays ?? 90);
  const defaultHoldDays = Number(config?.wc?.partRetentionDays?.default ?? 60);
  const battery12VHoldDays = Number(config?.wc?.partRetentionDays?.battery12V ?? 30);
  const recallKeywords = (config?.wc?.recallPartKeywords || [
    'pin lithium', 'pin cao áp', 'hv battery', 'túi khí', 'airbag', 'động cơ', 'motor', 'pdu', 'bộ sạc', 'obc', 'charger',
  ]).map((k) => String(k).toLowerCase());

  const items = [];
  for (const wc of rawWcList || []) {
    if (!wc || typeof wc !== 'object') continue;
    const status = String(wc.status || '').toUpperCase();
    if (status !== 'APPROVED') continue;

    const approvedAt = toDateOrNull(pickFirst(wc, ['approvedDate', 'updatedAt', 'createdAt']));
    if (!approvedAt) continue;
    const daysSinceApproved = opsDiffDays(approvedAt, now);
    if (daysSinceApproved === null || daysSinceApproved > lookbackDays) continue;

    const code = pickFirst(wc, ['warrantyClaimNumber', 'claimNumber', 'code']) || String(wc.id || '');
    const partNames = [
      wc.mainPartName,
      wc.mainPart,
      ...(Array.isArray(wc.partLineItems) ? wc.partLineItems.map((p) => p.partName || p.partCode) : []),
      wc.requestType,
    ]
      .filter(Boolean)
      .join(' | ');
    const hay = partNames.toLowerCase();

    const isRecall =
      String(wc.requestType || '').toUpperCase() === 'HV_BATTERY' ||
      recallKeywords.some((kw) => hay.includes(kw));
    const isBattery12V = !isRecall && /(ắc quy|ac quy|12v|bình 12v)/i.test(hay);

    let category = 'STANDARD_60D';
    let categoryLabel = `Lưu tối thiểu ${defaultHoldDays} ngày`;
    let holdDays = defaultHoldDays;
    let holdUntilDate = opsAddDays(approvedAt, defaultHoldDays);
    let remainingHoldDays = opsDiffDays(now, holdUntilDate);

    if (isRecall) {
      category = 'RECALL_HOLD';
      categoryLabel = '🔴 Cấm hủy – Chờ VinFast thu hồi';
      holdDays = null;
      holdUntilDate = null;
      remainingHoldDays = null;
    } else if (isBattery12V) {
      category = 'BATTERY_12V';
      categoryLabel = `🟡 Ắc quy 12V – Lưu ${battery12VHoldDays} ngày`;
      holdDays = battery12VHoldDays;
      holdUntilDate = opsAddDays(approvedAt, battery12VHoldDays);
      remainingHoldDays = opsDiffDays(now, holdUntilDate);
    }

    const inHoldPeriod = isRecall || (remainingHoldDays !== null && remainingHoldDays > 0);
    if (!inHoldPeriod && daysSinceApproved > defaultHoldDays + 15) continue;

    items.push({
      code,
      workOrderNumber: pickFirst(wc, ['workOrderNumber']) || '',
      vin: pickFirst(wc, ['vin']) || '',
      cvdvFullName: extractCvdvName(wc, 'WC'),
      partSummary: wc.mainPartName || (Array.isArray(wc.partLineItems) && wc.partLineItems[0]?.partName) || wc.requestType || 'Phụ tùng bảo hành',
      approvedAt: approvedAt.toISOString(),
      approvedDateText: opsFmtDateFull(approvedAt),
      category,
      categoryLabel,
      holdDays,
      holdUntilDate: holdUntilDate ? holdUntilDate.toISOString() : null,
      holdUntilText: holdUntilDate ? opsFmtDateFull(holdUntilDate) : 'Chờ lệnh thu hồi VF',
      remainingHoldDays,
      inHoldPeriod,
    });
  }

  items.sort((a, b) => {
    const order = { RECALL_HOLD: 0, BATTERY_12V: 1, STANDARD_60D: 2 };
    if (order[a.category] !== order[b.category]) return order[a.category] - order[b.category];
    return (a.remainingHoldDays ?? -1) - (b.remainingHoldDays ?? -1);
  });

  return {
    total: items.length,
    recallCount: items.filter((x) => x.category === 'RECALL_HOLD').length,
    battery12VCount: items.filter((x) => x.category === 'BATTERY_12V' && x.inHoldPeriod).length,
    standardHoldCount: items.filter((x) => x.category === 'STANDARD_60D' && x.inHoldPeriod).length,
    readyToDisposeCount: items.filter((x) => !x.inHoldPeriod).length,
    items,
  };
}

/**
 * 3B. Bảng KPI giao ban theo HỌ TÊN ĐẦY ĐỦ từng CVDV + tỷ lệ duyệt cấp 1 đúng hạn 3 ngày (KPI >= 95%).
 */
function buildCvdvKpiBoard({
  rawWcList = [],
  rawWtList = [],
  wcResults = [],
  wtResults = [],
  tier2Events = [],
  missingWcAlerts = [],
  config = {},
  nowInput = new Date(),
  days = null,
} = {}) {
  const now = toDateOrNull(nowInput) || new Date();
  const windowDays = Number(days || config?.opsControl?.kpiDefaultDays || 30);
  const cutoff = new Date(now.getTime() - windowDays * OPS_MS_PER_DAY);
  const gddvDays = Number(config?.wc?.deadlines?.gddvApproveDays ?? 3);
  const onTimeTarget = Number(config?.wc?.deadlines?.onTimeTargetPercent ?? 95);
  const hoTarget = Number(config?.wc?.postAudit?.hoRejectRateTargetPercent ?? 1);

  const byCvdv = new Map();
  const getRow = (name) => {
    const key = String(name || MISSING_DATA_LABEL).trim() || MISSING_DATA_LABEL;
    if (!byCvdv.has(key)) {
      byCvdv.set(key, {
        cvdvFullName: key,
        wcCount: 0,
        wtCount: 0,
        totalClaims: 0,
        l1ReturnedCount: 0,
        l2ReturnedCount: 0,
        currentPendingRed: 0,
        missingWcCount: 0,
        issueCounts: new Map(),
      });
    }
    return byCvdv.get(key);
  };

  let onTimeChecked = 0;
  let onTimePassed = 0;

  const processRaw = (raw, type) => {
    if (!raw || typeof raw !== 'object') return;
    const dt = toDateOrNull(pickFirst(raw, ['createdAt', 'submitedAt', 'submitAt', 'updatedAt']));
    if (dt && dt < cutoff) return;
    const status = String(raw.status || '').toUpperCase();
    if (/DRAFT|CANCELLED/i.test(status)) return;

    const row = getRow(extractCvdvName(raw, type));
    if (type === 'WC') row.wcCount += 1;
    else row.wtCount += 1;
    row.totalClaims += 1;

    if (/LEVEL_?1_RETURN/i.test(status)) row.l1ReturnedCount += 1;
    if (/LEVEL_?2_RETURN/i.test(status) || Number(raw.level2ReturnCount || 0) > 0 || Boolean(raw.isAudit)) {
      row.l2ReturnedCount += 1;
    }

    // Kiểm tra KPI duyệt cấp 1 đúng hạn 3 ngày (khi có cả mốc tạo/nộp và mốc duyệt cấp 1)
    const startDt = toDateOrNull(pickFirst(raw, ['submitedAt', 'submitAt', 'createdAt']));
    const l1ApprovedDt = toDateOrNull(pickFirst(raw, ['level1ApprovedAt', 'approvedDate']));
    if (startDt && l1ApprovedDt && l1ApprovedDt >= startDt) {
      onTimeChecked += 1;
      const diff = (l1ApprovedDt.getTime() - startDt.getTime()) / OPS_MS_PER_DAY;
      if (diff <= gddvDays) onTimePassed += 1;
    }
  };

  for (const r of rawWcList || []) processRaw(r, 'WC');
  for (const r of rawWtList || []) processRaw(r, 'WT');

  // Cộng thêm số ca lỗi đỏ đang chờ cấp 1 hiện tại + top lỗi
  for (const res of [...(wcResults || []), ...(wtResults || [])]) {
    const row = getRow(res.cvdvFullName);
    if (res.verdict === VERDICT.NOT_OK) {
      row.currentPendingRed += 1;
      for (const f of (res.findings || []).filter((x) => x.severity === SEVERITY.RED && !x.isTier2Memory)) {
        const key = f.ruleId || 'Lỗi khác';
        row.issueCounts.set(key, (row.issueCounts.get(key) || 0) + 1);
      }
    }
  }

  // Cộng lịch sử cấp 2 trả về trong khoảng thời gian windowDays
  for (const ev of tier2Events || []) {
    const evDt = toDateOrNull(ev.at);
    if (evDt && evDt < cutoff) continue;
    const row = getRow(ev.cvdvFullName);
    const key = ev.group || ev.ruleId || 'Cấp 2 trả về';
    row.issueCounts.set(key, (row.issueCounts.get(key) || 0) + 1);
  }

  for (const m of missingWcAlerts || []) {
    const row = getRow(m.cvdvFullName);
    row.missingWcCount += 1;
  }

  const rows = [...byCvdv.values()]
    .map((r) => {
      const l2Rate = r.totalClaims > 0 ? Number(((r.l2ReturnedCount / r.totalClaims) * 100).toFixed(1)) : 0;
      const topIssues = [...r.issueCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([k, cnt]) => `${k} (${cnt})`);
      return {
        cvdvFullName: r.cvdvFullName,
        wcCount: r.wcCount,
        wtCount: r.wtCount,
        totalClaims: r.totalClaims,
        l1ReturnedCount: r.l1ReturnedCount,
        l2ReturnedCount: r.l2ReturnedCount,
        l2RejectRatePercent: l2Rate,
        exceedsHoTarget: l2Rate > hoTarget,
        currentPendingRed: r.currentPendingRed,
        missingWcCount: r.missingWcCount,
        topIssues,
      };
    })
    .sort((a, b) => b.l2ReturnedCount - a.l2ReturnedCount || b.currentPendingRed - a.currentPendingRed || b.totalClaims - a.totalClaims);

  const dealerTotalClaims = rows.reduce((s, r) => s + r.totalClaims, 0);
  const dealerTotalL2Returned = rows.reduce((s, r) => s + r.l2ReturnedCount, 0);
  const dealerL2RatePercent =
    dealerTotalClaims > 0 ? Number(((dealerTotalL2Returned / dealerTotalClaims) * 100).toFixed(2)) : 0;
  const onTimeApprovePercent =
    onTimeChecked > 0 ? Number(((onTimePassed / onTimeChecked) * 100).toFixed(1)) : null;

  return {
    windowDays,
    dealerTotalClaims,
    dealerTotalL2Returned,
    dealerL2RatePercent,
    hoTargetPercent: hoTarget,
    onTimeChecked,
    onTimePassed,
    onTimeApprovePercent,
    onTimeTargetPercent: onTimeTarget,
    rows,
  };
}

/**
 * 1D. Màn hình "☀️ Việc gấp hôm nay" (Morning Briefing 30 giây) + 1 nút Copy giao việc sáng tự nhiên.
 */
function buildMorningBriefing({
  wcResults = [],
  wtResults = [],
  returnedWatch = null,
  woOps = null,
  unbilled = null,
  partsAudit = null,
  nowInput = new Date(),
} = {}) {
  const now = toDateOrNull(nowInput) || new Date();
  const pendingAll = [...(wcResults || []), ...(wtResults || [])];
  const pendingUrgent = pendingAll.filter(
    (r) => r.deadline && r.deadline.remainingDays !== null && r.deadline.remainingDays <= 1
  );
  const pendingRed = pendingAll.filter((r) => r.verdict === VERDICT.NOT_OK);

  const returnedUrgent = (returnedWatch?.items || []).filter(
    (x) => x.isLocked || (x.remainingDays !== null && x.remainingDays <= 1)
  );
  const missingWcUrgent = (woOps?.missingWcAlerts || []).filter((x) => x.severity === SEVERITY.RED);
  const agingRed = (woOps?.agingWos || []).filter((x) => x.severity === SEVERITY.RED);
  const partsRed = (partsAudit?.items || []).filter((x) => x.severity === SEVERITY.RED);

  // Soạn 1 bản giao việc sáng tổng hợp ngắn gọn, tự nhiên cho QLV gửi nhóm xưởng
  const summaryLines = [`Chào anh em S42001, sáng nay (${opsFmtDateShort(now)}) ưu tiên xử lý gấp mấy đầu việc này giúp a nha:`];
  let sectionNo = 1;

  if (returnedUrgent.length > 0) {
    summaryLines.push(`${sectionNo++}. Hồ sơ bị trả về sắp bị khóa 3 ngày (${returnedUrgent.length} ca):`);
    returnedUrgent.slice(0, 5).forEach((x) => {
      const dl = x.isLocked ? 'đã khóa' : x.remainingDays <= 0 ? 'hạn chót hôm nay' : `còn ${x.remainingDays} ngày`;
      summaryLines.push(`   - ${x.code} (${x.cvdvFullName}): ${x.levelLabel}, ${dl}.`);
    });
  }

  if (pendingRed.length > 0 || pendingUrgent.length > 0) {
    summaryLines.push(`${sectionNo++}. Duyệt cấp 1 WC/WT: có ${pendingAll.length} hồ sơ đang chờ (${pendingRed.length} ca cần CVDV sửa lại, ${pendingUrgent.length} ca còn <= 1 ngày).`);
  }

  if (missingWcUrgent.length > 0 || (woOps?.missingWcAlerts?.length || 0) > 0) {
    const list = woOps?.missingWcAlerts || [];
    summaryLines.push(`${sectionNo++}. Lệnh WO bảo hành đã xong nhưng chưa lên WC (${list.length} lệnh):`);
    list.slice(0, 5).forEach((m) => {
      summaryLines.push(`   - WO ${m.workOrderNumber} (${m.licensePlate} - ${m.cvdvFullName}): xong ${m.daysSinceCompleted} ngày rồi, còn ${m.remainingDays} ngày trước hạn 7 ngày.`);
    });
  }

  if (agingRed.length > 0) {
    summaryLines.push(`${sectionNo++}. Xe nằm xưởng mở lệnh lâu >= 5 ngày (${agingRed.length} xe):`);
    agingRed.slice(0, 5).forEach((a) => {
      summaryLines.push(`   - WO ${a.workOrderNumber} (${a.licensePlate} - ${a.cvdvFullName}): mở ${a.openDays} ngày (${a.reasonLabel}).`);
    });
  }

  if (partsRed.length > 0) {
    summaryLines.push(`${sectionNo++}. Đặt hàng phụ tùng Thường / VOR / Urgent VOR cần xử lý (${partsRed.length} đơn):`);
    partsRed.slice(0, 5).forEach((p) => {
      summaryLines.push(`   - ${p.orderNumber} [${p.orderTypeLabel}]: ${p.topIssue}`);
    });
  }

  if ((unbilled?.unbilledWc?.length || 0) + (unbilled?.unbilledWt?.length || 0) > 0) {
    summaryLines.push(
      `${sectionNo++}. Bảng kê thanh toán: còn ${unbilled.unbilledWc.length} WC + ${unbilled.unbilledWt.length} WT đã duyệt chưa gom WCS/WTS (tổng ${opsFmtMoneyShort(unbilled.totalUnbilledVnd)}).`
    );
  }

  if (sectionNo === 1) {
    summaryLines.push('- Sáng nay xưởng mình sạch đẹp, chưa có đầu việc gấp nào bị quá hạn nha anh em!');
  } else {
    summaryLines.push('Anh em làm tới đâu báo lại trên nhóm để a theo dõi duyệt kịp tiến độ nha!');
  }

  return {
    generatedAt: now.toISOString(),
    counts: {
      pendingTotal: pendingAll.length,
      pendingRed: pendingRed.length,
      pendingUrgent: pendingUrgent.length,
      returnedTotal: returnedWatch?.total || 0,
      returnedUrgent: returnedUrgent.length,
      missingWcTotal: woOps?.missingWcAlerts?.length || 0,
      missingWcUrgent: missingWcUrgent.length,
      agingRedCount: agingRed.length,
      partsRedCount: partsRed.length,
      unbilledCount: (unbilled?.unbilledWc?.length || 0) + (unbilled?.unbilledWt?.length || 0),
    },
    morningZaloMessage: summaryLines.join('\n'),
  };
}

// === src/parts-control.js ===
/**
 * Module Giai đoạn 2: Kiểm soát Đặt hàng Phụ tùng (Đơn thường – VOR – Urgent VOR – Tồn kho)
 * & Bộ dò API Phụ tùng (CHỈ ĐỌC – GET ONLY, không chỉnh sửa request DMS).
 *
 * Rules:
 * - PT-01: Sai loại đơn VOR / Urgent VOR (thiếu WO đang mở, thiếu VIN, hoặc đặt hàng bảo dưỡng thường bằng VOR/Urgent VOR).
 * - PT-02: Đặt trùng mã phụ tùng trên cùng 1 VIN / WO trong 14 ngày.
 * - PT-03: Kho S42001 đang còn tồn kho nhưng vẫn đặt đơn khẩn VOR / Urgent VOR.
 * - PT-04: Đơn Nháp / Chờ duyệt sắp chạm hoặc quá giờ cut-off đặt hàng trong ngày.
 * - PT-05: Đơn VOR / Urgent VOR quá ETA hoặc Backorder treo lâu → gom danh sách hối kho VinFast & báo khách.
 * - PT-06: Hàng đã về kho XDV quá 2–4 ngày nhưng WO chưa xuất lắp / chưa hẹn khách → nhắc đích danh CVDV.
 */




const PARTS_MS_PER_DAY = 24 * 60 * 60 * 1000;

function partsStartOfDay(dt) {
  const d = new Date(dt);
  d.setHours(0, 0, 0, 0);
  return d;
}

function partsDiffDays(fromDt, toDt) {
  if (!fromDt || !toDt) return null;
  return Math.floor((partsStartOfDay(toDt).getTime() - partsStartOfDay(fromDt).getTime()) / PARTS_MS_PER_DAY);
}

function partsFmtDateShort(dt) {
  if (!dt) return '';
  const d = dt instanceof Date ? dt : new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function parseCutoffMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Đọc thụ động (100% read-only) các đường dẫn API DMS mà trình duyệt đã tải
 * thông qua Performance Resource Timing API — không can thiệp fetch/XHR của DMS.
 */
function collectObservedDmsApiPaths(apiBaseUrl = 'https://dealer-portal-api.vinfast.com/api/') {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return { allPaths: [], partOrderCandidates: [], inventoryCandidates: [] };
  }

  let baseOrigin = 'https://dealer-portal-api.vinfast.com';
  let basePathPrefix = '/api/';
  try {
    const u = new URL(apiBaseUrl);
    baseOrigin = u.origin;
    basePathPrefix = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`;
  } catch (_) {
    // giữ mặc định
  }

  const seen = new Set();
  const entries = performance.getEntriesByType('resource') || [];
  for (const e of entries) {
    const name = String(e?.name || '');
    if (!name.startsWith(baseOrigin)) continue;
    try {
      const u = new URL(name);
      if (!u.pathname.startsWith(basePathPrefix)) continue;
      const rel = u.pathname.slice(basePathPrefix.length).replace(/^\/+|\/+$/g, '');
      if (!rel) continue;
      // Bỏ qua các endpoint chi tiết có UUID để giữ endpoint danh sách
      const cleanRel = rel.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}(\/.*)?$/i, '');
      if (cleanRel) seen.add(cleanRel);
    } catch (_) {
      // bỏ qua URL lỗi
    }
  }

  const allPaths = [...seen].sort();
  const partOrderCandidates = allPaths.filter(
    (p) => /(part|spare|purchase|order|po\b|vor|requisition|procurement)/i.test(p) && !/(work-order|warranty\/claim|towing|files\/)/i.test(p)
  );
  const inventoryCandidates = allPaths.filter(
    (p) => /(inventory|stock|warehouse|on-?hand)/i.test(p) && !/(work-order|warranty\/claim|towing|files\/)/i.test(p)
  );

  return { allPaths, partOrderCandidates, inventoryCandidates };
}

/**
 * Bước 0 cho Phụ tùng: tự dò endpoint Đặt hàng phụ tùng & Tồn kho trên DMS (CHỈ ĐỌC GET).
 * Dừng ngay khi gặp HTTP 401 để bảo vệ phiên đăng nhập DMS.
 */
async function discoverPartsApi({
  client,
  config = {},
  customOrderEndpoint = '',
  customInventoryEndpoint = '',
  onProgress = () => {},
} = {}) {
  const observed = collectObservedDmsApiPaths(config?.api?.baseUrl);

  const orderPool = [
    String(customOrderEndpoint || '').trim(),
    String(config?.parts?.customOrderEndpoint || '').trim(),
    ...observed.partOrderCandidates,
    ...(config?.parts?.candidateOrderEndpoints || []),
  ]
    .map((p) => p.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean);

  const invPool = [
    String(customInventoryEndpoint || '').trim(),
    String(config?.parts?.customInventoryEndpoint || '').trim(),
    ...observed.inventoryCandidates,
    ...(config?.parts?.candidateInventoryEndpoints || []),
  ]
    .map((p) => p.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean);

  const uniqueOrderPool = [...new Set(orderPool)];
  const uniqueInvPool = [...new Set(invPool)];

  const triedOrders = [];
  let winningOrderEndpoint = null;
  let orderItems = [];
  let orderRawSample = null;
  let sessionExpired = false;

  for (const ep of uniqueOrderPool) {
    if (sessionExpired) break;
    onProgress(`Đang dò API đơn phụ tùng: GET ${ep}...`);
    try {
      const payload = await client.get(ep, { page: 1, limit: 30 });
      const parsed = extractList(payload);
      triedOrders.push({ endpoint: ep, status: 200, itemCount: parsed.items.length, shape: parsed.shape });
      if (parsed.items.length > 0 || parsed.shape !== 'unknown') {
        winningOrderEndpoint = ep;
        orderItems = parsed.items;
        orderRawSample = parsed.items.slice(0, 3);
        break;
      }
    } catch (err) {
      const st = err?.status || 'ERR';
      triedOrders.push({ endpoint: ep, status: st, error: String(err?.message || '').slice(0, 120) });
      if (st === 401) {
        sessionExpired = true;
        break;
      }
    }
  }

  const triedInventory = [];
  let winningInventoryEndpoint = null;
  let inventoryItems = [];
  let inventoryRawSample = null;

  for (const ep of uniqueInvPool) {
    if (sessionExpired) break;
    onProgress(`Đang dò API tồn kho: GET ${ep}...`);
    try {
      const payload = await client.get(ep, { page: 1, limit: 50 });
      const parsed = extractList(payload);
      triedInventory.push({ endpoint: ep, status: 200, itemCount: parsed.items.length, shape: parsed.shape });
      if (parsed.items.length > 0 || parsed.shape !== 'unknown') {
        winningInventoryEndpoint = ep;
        inventoryItems = parsed.items;
        inventoryRawSample = parsed.items.slice(0, 3);
        break;
      }
    } catch (err) {
      const st = err?.status || 'ERR';
      triedInventory.push({ endpoint: ep, status: st, error: String(err?.message || '').slice(0, 120) });
      if (st === 401) {
        sessionExpired = true;
        break;
      }
    }
  }

  // Đọc thử 1 đơn chi tiết (CHỈ ĐỌC GET) để lấy schema mục items[] bên trong đơn PO
  let orderDetailSampleSchema = null;
  if (winningOrderEndpoint && !sessionExpired && orderItems.length > 0 && orderItems[0]?.id) {
    try {
      const detailPayload = await client.get(`${winningOrderEndpoint}/${encodeURIComponent(orderItems[0].id)}`);
      const detailRec = unwrapDetail(detailPayload).record;
      if (detailRec) orderDetailSampleSchema = buildSchemaTree([detailRec]);
    } catch (_) {
      // Không bắt buộc nếu endpoint không hỗ trợ detail
    }
  }

  return {
    discoveredAt: new Date().toISOString(),
    sessionExpired,
    winningOrderEndpoint,
    winningInventoryEndpoint,
    observedDmsApiPaths: observed.allPaths,
    triedOrders,
    triedInventory,
    orderItems,
    inventoryItems,
    diagnosticJson: {
      dealerCode: config?.dealer?.code || 'S42001',
      winningOrderEndpoint,
      winningInventoryEndpoint,
      observedDmsApiPaths: observed.allPaths,
      triedOrders,
      triedInventory,
      orderDistinctEnums: orderItems.length > 0 ? collectDistinctEnums(orderItems) : {},
      orderSampleSchema: orderRawSample ? buildSchemaTree(orderRawSample) : null,
      orderDetailSampleSchema,
      inventorySampleSchema: inventoryRawSample ? buildSchemaTree(inventoryRawSample) : null,
    },
  };
}

/**
 * Chuẩn hóa loại đơn đặt hàng phụ tùng: URGENT_VOR | VOR | STOCK | OTHER.
 * Hỗ trợ đầy đủ mã SAP/VinFast DMS thật: ZVOR (VOR), ZVOP (Đơn thường), ZVOU/ZUVO/ZVUR (Urgent VOR) & purchaseOrderCategory (STOCK / CUSTOMER).
 */
function classifyPartOrderType(rawTypeText, categoryText = '', deliveryPriority = '') {
  const s = String(rawTypeText || '').trim().toUpperCase();
  const cat = String(categoryText || '').trim().toUpperCase();
  const prio = String(deliveryPriority || '').trim().toUpperCase();

  if (/(ZVOU|ZUVO|ZUVR|ZVUR|URGENT[\s_-]*VOR|UREN[\s_-]*VOR|U-?VOR|EMERGENCY|KHẨN|URGENT)/i.test(`${s} ${prio}`)) {
    return { code: 'URGENT_VOR', label: s ? `Urgent VOR (${s})` : 'Urgent VOR' };
  }
  if (/(^ZVOR$|\bVOR\b|VEHICLE[\s_-]*OFF[\s_-]*ROAD)/i.test(s)) {
    return { code: 'VOR', label: s === 'ZVOR' ? 'VOR (ZVOR)' : 'VOR' };
  }
  if (/(^ZVOP$|^ZSTO$|^ZSTD$|^ZNOR$|STOCK|NORMAL|STANDARD|REGULAR|ROUTINE|THƯỜNG|DỰ TRỮ|TỒN KHO|REPLENISH)/i.test(s)) {
    return { code: 'STOCK', label: s === 'ZVOP' ? 'Đơn thường (ZVOP)' : 'Đơn thường' };
  }
  if (cat === 'CUSTOMER') {
    return { code: 'VOR', label: s ? `Đơn theo xe (${s})` : 'VOR (Theo xe)' };
  }
  if (cat === 'STOCK') {
    return { code: 'STOCK', label: s ? `Đơn thường (${s})` : 'Đơn thường' };
  }
  if (!s) return { code: 'OTHER', label: 'Chưa rõ loại đơn' };
  return { code: 'OTHER', label: String(rawTypeText).trim() };
}

/**
 * Chuẩn hóa trạng thái đơn đặt hàng phụ tùng.
 * Hỗ trợ cả chữ (DRAFT/ORDERED/RECEIVED...) và bảng map mã số status của DMS (`config.parts.statusCodeMap`).
 */
function classifyPartOrderStatus(rawStatus, raw = {}, config = {}) {
  if (raw?.cancelledDate || raw?.cancelledReason) return 'CANCELLED';

  const rawStr = String(rawStatus ?? '').trim();
  const customMap = config?.parts?.statusCodeMap || {};
  const mapped = customMap[rawStr] || customMap[rawStr.toUpperCase()];
  const s = String(mapped || rawStr).trim().toUpperCase();

  if (/(CANCEL|VOID|REJECT|DELETED|HỦY|TỪ CHỐI)/i.test(s)) return 'CANCELLED';
  if (/(RECEIVED|DELIVERED|COMPLETED|GRN|IN_STOCK|ARRIVED|CLOSED|ĐÃ NHẬN|ĐÃ NHẬP|HOÀN THÀNH)/i.test(s)) return 'RECEIVED';
  if (/(BACKORDER|BACK_ORDER|\bBO\b|OUT_OF_STOCK|SHORTAGE|CHỜ HÀNG|THIẾU HÀNG)/i.test(s)) return 'BACKORDER';
  if (/(DRAFT|NEW|CREATED|NHÁP)/i.test(s)) return 'DRAFT';
  if (/(PENDING|WAIT.*APPROV|SUBMITTED|CHỜ DUYỆT)/i.test(s)) return 'PENDING_APPROVAL';
  return 'ORDERED';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Chuẩn hóa 1 bản ghi đơn đặt hàng phụ tùng từ JSON thô của DMS (`purchase-orders`).
 */
function normalizePartOrderRecord(raw, config = {}) {
  if (!raw || typeof raw !== 'object') return null;

  // Ưu tiên `purchaseNumber` (VD: S42001PO26121210) — tránh rơi xuống UUID dài `id`
  const orderNumber = String(
    pickFirst(raw, [
      'purchaseNumber',
      'orderNumber',
      'poNumber',
      'purchaseOrderNumber',
      'partOrderNumber',
      'code',
      'number',
      'id',
    ]) || MISSING_DATA_LABEL
  ).trim();
  const isUuidFallback = UUID_RE.test(orderNumber);

  const rawType = pickFirst(raw, [
    'salesOrderType',
    'orderType',
    'purchaseOrderType',
    'partOrderType',
    'type',
    'priority',
    'orderTypeLabel',
  ]);
  const orderCategory = String(pickFirst(raw, ['purchaseOrderCategory', 'orderCategory']) || '').trim().toUpperCase();
  const deliveryPriority = String(pickFirst(raw, ['deliveryPriority']) || '').trim();
  const typeInfo = classifyPartOrderType(rawType, orderCategory, deliveryPriority);

  const rawStatus = String(
    pickFirst(raw, ['status', 'orderStatus', 'poStatus', 'deliveryStatus', 'approvalStatus']) ?? ''
  ).trim();
  const statusIsNumericCode = /^\d+$/.test(rawStatus) && !config?.parts?.statusCodeMap?.[rawStatus];
  const statusGroup = classifyPartOrderStatus(rawStatus, raw, config);

  const workOrderNumber = String(
    pickFirst(raw, [
      'referenceWorkOrderNumber',
      'workOrderNumber',
      'woNumber',
      'repairOrderNumber',
      'workOrder.workOrderNumber',
    ]) || ''
  ).trim();
  const vin = String(pickFirst(raw, ['vin', 'vehicleVin', 'asset.vin', 'workOrder.vin']) || '').trim().toUpperCase();
  const licensePlate = String(
    pickFirst(raw, ['licensePlate', 'plateNumber', 'vehiclePlate', 'workOrder.licensePlate']) || ''
  ).trim();

  // Tách rạch ròi Người tạo đơn PO (Phụ tùng) vs CVDV phụ trách xe
  const orderCreatorName = String(pickFirst(raw, ['createdByName', 'updatedByName', 'requestedByName']) || '').trim();
  const explicitCvdv = String(
    pickFirst(raw, [
      'assignedServiceAdvisorName',
      'serviceAdvisorName',
      'workOrder.assignedServiceAdvisorName',
      'advisorName',
    ]) || ''
  ).trim();

  const createdAt = toDateOrNull(pickFirst(raw, ['createdAt', 'orderDate', 'orderedAt', 'submittedAt']));
  const etaDate = toDateOrNull(
    pickFirst(raw, ['expectedDeliveryDate', 'requestDeliveryDate', 'etaDate', 'estimatedDeliveryDate', 'eta', 'promisedDate'])
  );
  const receivedAt = toDateOrNull(
    pickFirst(raw, ['receivedAt', 'deliveredAt', 'grnDate', 'goodsReceivedDate', 'actualDeliveryDate'])
  );

  const rawLines =
    pickFirst(raw, ['items', 'orderItems', 'lineItems', 'partOrderItems', 'parts', 'details']) || [];
  const items = Array.isArray(rawLines) && rawLines.length > 0
    ? rawLines.map((li) => ({
        partCode: String(pickFirst(li, ['partCode', 'partNumber', 'sku', 'productCode', 'code']) || '').trim().toUpperCase(),
        partName: String(pickFirst(li, ['partName', 'productName', 'name', 'description']) || '').trim(),
        orderedQty: toNumberOrNull(pickFirst(li, ['orderedQty', 'quantity', 'qty', 'requestedQuantity'])) || 1,
        receivedQty: toNumberOrNull(pickFirst(li, ['receivedQty', 'deliveredQty', 'grnQty'])) || 0,
        backorderQty: toNumberOrNull(pickFirst(li, ['backorderQty', 'boQty', 'remainingQty'])) || 0,
        etaDate: toDateOrNull(pickFirst(li, ['etaDate', 'expectedDeliveryDate', 'eta'])) || etaDate,
        lineStatus: String(pickFirst(li, ['status', 'deliveryStatus']) || '').toUpperCase(),
      }))
    : pickFirst(raw, ['partCode', 'partNumber', 'sku'])
    ? [
        {
          partCode: String(pickFirst(raw, ['partCode', 'partNumber', 'sku'])).trim().toUpperCase(),
          partName: String(pickFirst(raw, ['partName', 'productName', 'name']) || '').trim(),
          orderedQty: toNumberOrNull(pickFirst(raw, ['orderedQty', 'quantity', 'qty'])) || 1,
          receivedQty: toNumberOrNull(pickFirst(raw, ['receivedQty', 'deliveredQty'])) || 0,
          backorderQty: toNumberOrNull(pickFirst(raw, ['backorderQty', 'boQty'])) || 0,
          etaDate,
          lineStatus: rawStatus.toUpperCase(),
        },
      ]
    : [];

  return {
    id: raw.id || orderNumber,
    orderNumber,
    isUuidFallback,
    orderType: typeInfo.code,
    orderTypeLabel: typeInfo.label,
    salesOrderType: String(rawType || '').trim().toUpperCase(),
    orderCategory,
    deliveryPriority,
    rawStatus,
    statusIsNumericCode,
    statusGroup,
    workOrderNumber,
    vin,
    licensePlate,
    orderCreatorName: orderCreatorName || MISSING_DATA_LABEL,
    cvdvFullName: explicitCvdv || '',
    createdAt,
    etaDate,
    receivedAt,
    items,
    totalOrderQuantity: toNumberOrNull(pickFirst(raw, ['totalOrderQuantity', 'totalQuantity'])),
    totalAmount: toNumberOrNull(
      pickFirst(raw, ['estimatedWholesalesAmount', 'totalRetailBasePrice', 'totalAmount', 'totalPrice', 'grandTotal'])
    ),
    note: String(pickFirst(raw, ['description', 'note', 'remarks', 'dealerNote']) || '').trim(),
    raw,
  };
}

/**
 * Xây map tồn kho theo mã phụ tùng (partCode -> availableQty) từ danh sách tồn kho DMS.
 */
function buildInventoryStockMap(rawInventoryList = []) {
  const map = new Map();
  for (const row of rawInventoryList || []) {
    if (!row || typeof row !== 'object') continue;
    const code = String(pickFirst(row, ['partCode', 'partNumber', 'sku', 'productCode', 'code']) || '')
      .trim()
      .toUpperCase();
    if (!code) continue;
    const qty =
      toNumberOrNull(
        pickFirst(row, ['availableQuantity', 'availableQty', 'onHandQty', 'stockQty', 'quantity', 'qty'])
      ) || 0;
    map.set(code, (map.get(code) || 0) + qty);
  }
  return map;
}

/**
 * Đánh giá toàn bộ danh sách đơn đặt hàng phụ tùng theo bộ rule PT-01..PT-06
 * & sinh tin nhắn Zalo tự nhiên cho Bộ phận Phụ tùng + từng CVDV.
 */
function evaluatePartOrders(rawOrders = [], context = {}, config = {}, nowInput = new Date()) {
  const now = toDateOrNull(nowInput) || new Date();
  const partsCfg = config?.parts || {};
  const maxWait = {
    URGENT_VOR: Number(partsCfg?.maxWaitDays?.urgentVor ?? 2),
    VOR: Number(partsCfg?.maxWaitDays?.vor ?? 4),
    STOCK: Number(partsCfg?.maxWaitDays?.stock ?? 10),
    OTHER: Number(partsCfg?.maxWaitDays?.stock ?? 10),
  };
  const receivedWarnDays = Number(partsCfg?.receivedUninstalledWarnDays ?? 2);
  const receivedRedDays = Number(partsCfg?.receivedUninstalledRedDays ?? 4);
  const dupWindowDays = Number(partsCfg?.duplicateWindowDays ?? 14);
  const routineKeywords = (partsCfg?.routineMaintenanceKeywords || [
    'lọc gió', 'lọc điều hòa', 'gạt mưa', 'nước rửa kính', 'dầu phanh', 'nước làm mát',
  ]).map((k) => String(k).toLowerCase());

  const woByNumber = new Map();
  for (const wo of context.rawWoList || []) {
    const no = String(pickFirst(wo, ['workOrderNumber', 'woNumber', 'code']) || '').trim().toUpperCase();
    if (no) woByNumber.set(no, wo);
  }
  const stockMap =
    context.inventoryMap instanceof Map
      ? context.inventoryMap
      : buildInventoryStockMap(context.rawInventoryList || []);

  const activeEtaWindowDays = Number(partsCfg?.activeEtaWindowDays ?? 21);

  const orders = (rawOrders || [])
    .map((r) => (r && r.statusGroup && r.orderTypeLabel && Array.isArray(r.items) ? r : normalizePartOrderRecord(r, config)))
    .filter(Boolean)
    .map((ord) => {
      // Làm giàu biển số / VIN / họ tên đầy đủ CVDV thật từ lệnh sửa chữa liên kết (referenceWorkOrderNumber)
      const linkedWo = ord.workOrderNumber ? woByNumber.get(ord.workOrderNumber.toUpperCase()) : null;
      if (!linkedWo) return ord;
      const woPlate = String(pickFirst(linkedWo, ['licensePlate', 'plateNumber', 'vehiclePlate']) || '').trim();
      const woVin = String(pickFirst(linkedWo, ['vin', 'vehicleVin']) || '').trim().toUpperCase();
      const woCvdv = String(
        pickFirst(linkedWo, ['assignedServiceAdvisorName', 'serviceAdvisorName', 'advisorName']) || ''
      ).trim();
      return {
        ...ord,
        licensePlate: ord.licensePlate || woPlate,
        vin: ord.vin || woVin,
        cvdvFullName: ord.cvdvFullName || woCvdv,
      };
    });

  // Lập index phát hiện đặt trùng mã PT trên cùng VIN hoặc WO trong 14 ngày (PT-02)
  const dupGroups = new Map();
  for (const ord of orders) {
    if (ord.statusGroup === 'CANCELLED') continue;
    const entityKey = ord.vin || (ord.workOrderNumber ? `WO:${ord.workOrderNumber.toUpperCase()}` : '');
    if (!entityKey) continue;
    for (const li of ord.items) {
      if (!li.partCode) continue;
      const key = `${entityKey}::${li.partCode}`;
      if (!dupGroups.has(key)) dupGroups.set(key, []);
      dupGroups.get(key).push(ord);
    }
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const cutoffMins = {
    URGENT_VOR: parseCutoffMinutes(partsCfg?.cutoffTime?.urgentVor || '15:30'),
    VOR: parseCutoffMinutes(partsCfg?.cutoffTime?.vor || '14:30'),
    STOCK: parseCutoffMinutes(partsCfg?.cutoffTime?.stock || '16:30'),
  };

  const results = [];
  for (const ord of orders) {
    if (ord.statusGroup === 'CANCELLED') continue;
    const findings = [];
    const add = (ruleId, severity, message, action, target = 'PARTS') => {
      findings.push({ ruleId, severity, message, action, target });
    };

    const isVorFamily = ord.orderType === 'VOR' || ord.orderType === 'URGENT_VOR';
    const linkedWo = ord.workOrderNumber ? woByNumber.get(ord.workOrderNumber.toUpperCase()) : null;
    const linkedWoStatus = String(linkedWo?.status || linkedWo?.workOrderStatus || '').toUpperCase();
    const linkedWoClosed = Boolean(
      linkedWo && (/(CLOSED|COMPLETED|INVOICED|CANCEL|ĐÓNG|HOÀN THÀNH)/i.test(linkedWoStatus) || linkedWo.invoicedDate)
    );
    const waitDays = ord.createdAt ? partsDiffDays(ord.createdAt, now) : null;
    const overdueEtaDays = ord.etaDate ? partsDiffDays(ord.etaDate, now) : null;
    // Nếu status của DMS là mã số chưa ánh xạ ("2", "3"...) và WO đã đóng hoặc đơn cũ hơn activeEtaWindowDays → coi là đơn lịch sử đã xử lý để tránh báo đỏ oan
    const isLikelyHistoricalFulfilled =
      Boolean(ord.statusIsNumericCode) &&
      (linkedWoClosed ||
        (overdueEtaDays !== null && overdueEtaDays > activeEtaWindowDays) ||
        (waitDays !== null && waitDays > activeEtaWindowDays));

    // PT-01: Kiểm soát đúng loại đơn VOR / Urgent VOR
    if (isVorFamily && !isLikelyHistoricalFulfilled) {
      if (!ord.workOrderNumber) {
        add(
          'PT-01',
          SEVERITY.RED,
          `Đơn ${ord.orderTypeLabel} nhưng thiếu mã lệnh sửa chữa (WO).`,
          `Đơn ${ord.orderNumber} (${ord.orderTypeLabel}) bắt buộc gắn đúng mã WO xe đang nằm xưởng nha, không gắn WO là dễ bị hãng phạt đó.`
        );
      } else if (linkedWo && linkedWoClosed && !ord.statusIsNumericCode && ord.statusGroup !== 'RECEIVED') {
        add(
          'PT-01',
          SEVERITY.RED,
          `Đơn ${ord.orderTypeLabel} gắn WO ${ord.workOrderNumber} nhưng WO này đã đóng (${linkedWoStatus || 'INVOICED'}).`,
          `WO ${ord.workOrderNumber} đã đóng rồi mà vẫn đang treo đơn ${ord.orderNumber} (${ord.orderTypeLabel}), check lại kẻo đặt nhầm nha.`
        );
      }

      const routineHits = ord.items.filter((li) =>
        routineKeywords.some((kw) => `${li.partName} ${ord.note}`.toLowerCase().includes(kw))
      );
      if (routineHits.length > 0) {
        add(
          'PT-01',
          SEVERITY.YELLOW,
          `Đơn ${ord.orderTypeLabel} có mã nghi hàng bảo dưỡng thường (${routineHits.map((x) => x.partName || x.partCode).slice(0, 2).join(', ')}).`,
          `Soát lại mấy mã bảo dưỡng thường trên đơn ${ord.orderNumber} (${ord.orderTypeLabel}) xem có thật sự xe nằm xưởng không nha, tránh bị cắt hỗ trợ VOR.`
        );
      }
    }

    // PT-02: Đặt trùng mã phụ tùng trên cùng VIN/WO trong 14 ngày
    const entityKey = ord.vin || (ord.workOrderNumber ? `WO:${ord.workOrderNumber.toUpperCase()}` : '');
    if (entityKey && !isLikelyHistoricalFulfilled) {
      for (const li of ord.items) {
        if (!li.partCode) continue;
        const siblings = (dupGroups.get(`${entityKey}::${li.partCode}`) || []).filter((other) => {
          if (other.orderNumber === ord.orderNumber) return false;
          if (!ord.createdAt || !other.createdAt) return true;
          return Math.abs(partsDiffDays(ord.createdAt, other.createdAt) ?? 0) <= dupWindowDays;
        });
        if (siblings.length > 0) {
          add(
            'PT-02',
            SEVERITY.RED,
            `Đặt trùng mã ${li.partCode}${li.partName ? ` (${li.partName})` : ''} với đơn ${siblings[0].orderNumber} trên cùng xe.`,
            `Mã ${li.partCode} đang bị đặt trùng giữa đơn ${ord.orderNumber} với đơn ${siblings[0].orderNumber}, check hủy bớt 1 đơn giúp a kẻo dư tồn kho nha.`
          );
          break;
        }
      }
    }

    // PT-03: Kho S42001 đang có tồn nhưng vẫn đặt VOR / Urgent VOR
    if (isVorFamily && ord.statusGroup !== 'RECEIVED' && !isLikelyHistoricalFulfilled && stockMap.size > 0) {
      const inStockParts = ord.items.filter((li) => li.partCode && (stockMap.get(li.partCode) || 0) > 0);
      if (inStockParts.length > 0) {
        const desc = inStockParts
          .slice(0, 2)
          .map((p) => `${p.partCode} (tồn ${stockMap.get(p.partCode)})`)
          .join(', ');
        add(
          'PT-03',
          SEVERITY.RED,
          `Kho S42001 đang còn tồn ${desc} nhưng lại đặt đơn ${ord.orderTypeLabel}.`,
          `Kho mình đang còn tồn ${desc}, check lấy hàng kho ra lắp trước chứ đừng đẩy đơn ${ord.orderNumber} (${ord.orderTypeLabel}) nha.`
        );
      }
    }

    // PT-04: Sắp trễ / quá giờ cut-off trong ngày cho đơn Nháp / Chờ duyệt
    if (ord.statusGroup === 'DRAFT' || ord.statusGroup === 'PENDING_APPROVAL') {
      const cut = cutoffMins[ord.orderType] ?? cutoffMins.STOCK;
      if (cut !== null) {
        const minsLeft = cut - nowMinutes;
        if (minsLeft <= 60) {
          const cutText =
            ord.orderType === 'URGENT_VOR'
              ? partsCfg?.cutoffTime?.urgentVor || '15:30'
              : ord.orderType === 'VOR'
              ? partsCfg?.cutoffTime?.vor || '14:30'
              : partsCfg?.cutoffTime?.stock || '16:30';
          const sev = minsLeft <= 15 ? SEVERITY.RED : SEVERITY.YELLOW;
          const timeMsg = minsLeft < 0 ? `đã quá giờ cut-off ${cutText}` : `chỉ còn ${minsLeft} phút tới giờ cut-off ${cutText}`;
          add(
            'PT-04',
            sev,
            `Đơn ${ord.orderTypeLabel} vẫn đang ${ord.statusGroup === 'DRAFT' ? 'Nháp' : 'Chờ duyệt'} (${timeMsg}).`,
            `Duyệt đẩy đơn ${ord.orderNumber} (${ord.orderTypeLabel}) lên hãng liền kẻo trễ giờ cut-off ${cutText} bị dời giao thêm 1 ngày nha.`
          );
        }
      }
    }

    // PT-05: Quá ETA hoặc Backorder treo lâu (chỉ báo đơn đang hoạt động, bỏ qua đơn lịch sử đã đóng/quá cũ khi status là mã số)
    if ((ord.statusGroup === 'ORDERED' || ord.statusGroup === 'BACKORDER') && !isLikelyHistoricalFulfilled) {
      const limitDays = maxWait[ord.orderType] ?? 4;
      const isBackorder =
        ord.statusGroup === 'BACKORDER' ||
        ord.items.some((li) => li.backorderQty > 0 || /BACKORDER|\bBO\b/i.test(li.lineStatus));

      if (overdueEtaDays !== null && overdueEtaDays > 0) {
        const cvdvNote = ord.cvdvFullName ? ` và báo ${ord.cvdvFullName} gọi cập nhật khách` : '';
        add(
          'PT-05',
          SEVERITY.RED,
          `Quá hạn ETA ${overdueEtaDays} ngày (ETA ${partsFmtDateShort(ord.etaDate)}).`,
          `Check tiến độ đơn ${ord.orderNumber} (${ord.orderTypeLabel}, quá ETA ${overdueEtaDays} ngày) với kho hãng${cvdvNote} nha.`,
          isVorFamily || ord.workOrderNumber ? 'BOTH' : 'PARTS'
        );
      } else if (isBackorder || (!ord.statusIsNumericCode && waitDays !== null && waitDays > limitDays)) {
        const reason = isBackorder
          ? `đang Backorder (chờ hàng hãng${waitDays !== null ? `, mở ${waitDays} ngày` : ''})`
          : `đã đặt ${waitDays} ngày (> ngưỡng ${limitDays} ngày) chưa thấy hàng về`;
        add(
          'PT-05',
          SEVERITY.RED,
          `${reason}.`,
          `Check lại tiến độ đơn ${ord.orderNumber} (${ord.orderTypeLabel}, ${reason}) với kho hãng giúp a nha.`,
          isVorFamily || ord.workOrderNumber ? 'BOTH' : 'PARTS'
        );
      }
    }

    // PT-06: Hàng đã về kho XDV nhưng quá 2–4 ngày chưa lắp / chưa đóng WO
    if (ord.statusGroup === 'RECEIVED' && ord.receivedAt && (!linkedWo || !linkedWoClosed)) {
      const daysInStock = partsDiffDays(ord.receivedAt, now);
      if (daysInStock !== null && daysInStock >= receivedWarnDays && (ord.workOrderNumber || ord.vin)) {
        const sev = daysInStock >= receivedRedDays ? SEVERITY.RED : SEVERITY.YELLOW;
        const carRef = ord.licensePlate || ord.workOrderNumber || ord.vin;
        add(
          'PT-06',
          sev,
          `Hàng đã về kho ${daysInStock} ngày (từ ${partsFmtDateShort(ord.receivedAt)}) nhưng WO ${ord.workOrderNumber || '--'} chưa đóng/chưa xuất lắp.`,
          `Đơn ${ord.orderNumber} (${carRef}) về kho ${daysInStock} ngày rồi, gọi hẹn khách vô lắp sớm kẻo tồn kho với kéo dài ngày lưu xưởng nha.`,
          'CVDV'
        );
      }
    }

    const hasRed = findings.some((f) => f.severity === SEVERITY.RED);
    const hasYellow = findings.some((f) => f.severity === SEVERITY.YELLOW);
    const severity = hasRed ? SEVERITY.RED : hasYellow ? SEVERITY.YELLOW : SEVERITY.GREEN;

    results.push({
      ...ord,
      waitDays,
      overdueEtaDays,
      isLikelyHistoricalFulfilled,
      severity,
      findings,
      topIssue: findings[0]?.message || (isLikelyHistoricalFulfilled ? 'Đơn cũ / WO đã đóng' : 'Đang đúng tiến độ'),
    });
  }

  results.sort((a, b) => {
    const rank = { RED: 0, YELLOW: 1, GREEN: 2 };
    if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity];
    const typeRank = { URGENT_VOR: 0, VOR: 1, STOCK: 2, OTHER: 3 };
    return (typeRank[a.orderType] ?? 9) - (typeRank[b.orderType] ?? 9);
  });

  // Gom tin nhắn Zalo cho Bộ phận Phụ tùng (dùng mã đơn hàng gọn đẹp như S42001PO26121210)
  const partsTeamIssues = results.filter((r) =>
    r.findings.some((f) => (f.target === 'PARTS' || f.target === 'BOTH') && f.severity === SEVERITY.RED)
  );
  const partsLines = [];
  if (partsTeamIssues.length > 0) {
    partsLines.push(`Bộ phận Phụ tùng ơi, check xử lý dùm a ${partsTeamIssues.length} đơn đặt hàng này nha:`);
    partsTeamIssues.slice(0, 12).forEach((ord, idx) => {
      const meta = [
        ord.orderTypeLabel,
        ord.licensePlate || (ord.workOrderNumber ? `WO ${ord.workOrderNumber}` : ''),
      ]
        .filter(Boolean)
        .join(' - ');
      const act = ord.findings.find((f) => f.severity === SEVERITY.RED)?.action || ord.topIssue;
      partsLines.push(`${idx + 1}. Đơn ${ord.orderNumber}${meta ? ` (${meta})` : ''}: ${act}`);
    });
    if (partsTeamIssues.length > 12) {
      partsLines.push(`(...và còn ${partsTeamIssues.length - 12} đơn nữa trong bảng Phụ tùng)`);
    }
    partsLines.push('Check xong báo lại a để cập nhật cho CVDV với khách nha!');
  }

  // Gom tin nhắn Zalo cho từng CVDV (CHỈ các đơn theo xe VOR/Urgent VOR/có WO có họ tên CVDV thật, KHÔNG gán nhầm đơn STOCK vào nhân viên Phụ tùng)
  const cvdvMap = new Map();
  for (const ord of results) {
    const isCustomerCarOrder = ord.orderType === 'VOR' || ord.orderType === 'URGENT_VOR' || Boolean(ord.workOrderNumber || ord.licensePlate || ord.vin);
    if (!isCustomerCarOrder) continue;
    const cvdvFindings = ord.findings.filter(
      (f) => (f.target === 'CVDV' || f.target === 'BOTH') && (f.severity === SEVERITY.RED || f.ruleId === 'PT-06')
    );
    if (cvdvFindings.length === 0) continue;
    const name = ord.cvdvFullName || MISSING_DATA_LABEL;
    if (!cvdvMap.has(name)) cvdvMap.set(name, []);
    cvdvMap.get(name).push({ ord, findings: cvdvFindings });
  }

  const zaloByCvdv = [];
  for (const [cvdvFullName, entries] of cvdvMap.entries()) {
    const lines = [];
    if (cvdvFullName === MISSING_DATA_LABEL) {
      lines.push(`Mấy đơn phụ tùng theo xe này đang chậm / cần hẹn khách (anh em CVDV phụ trách nhận xử lý giúp a nha):`);
    } else {
      lines.push(`${cvdvFullName} ơi, check phụ tùng mấy đơn này để báo khách giúp a nha:`);
    }
    entries.slice(0, 10).forEach(({ ord, findings }, idx) => {
      const carMeta = [ord.licensePlate, ord.workOrderNumber ? `WO ${ord.workOrderNumber}` : ''].filter(Boolean).join(' - ');
      const partTxt = ord.items[0]?.partName || ord.items[0]?.partCode || (ord.totalOrderQuantity ? `${ord.totalOrderQuantity} món` : '');
      const header = `Đơn ${ord.orderNumber}${carMeta ? ` (${carMeta})` : ''}${partTxt ? ` - ${partTxt}` : ''}`;
      const f = findings[0];
      if (f.ruleId === 'PT-06') {
        lines.push(`${idx + 1}. ${header}: hàng về kho mấy ngày rồi, gọi hẹn khách vô lắp sớm giúp a nha.`);
      } else {
        const cleanMsg = String(f.message || '').replace(/\.$/, '');
        lines.push(`${idx + 1}. ${header}: ${ord.orderTypeLabel} đang ${cleanMsg.toLowerCase()}, gọi báo trước cho khách yên tâm kẻo khách gọi tổng đài nha.`);
      }
    });
    if (entries.length > 10) {
      lines.push(`(...và còn ${entries.length - 10} đơn nữa trong bảng Phụ tùng)`);
    }
    lines.push('Gọi khách xong nhắn lại a nắm nha!');
    zaloByCvdv.push({ cvdvFullName, count: entries.length, zaloMessage: lines.join('\n') });
  }

  return {
    scannedAt: now.toISOString(),
    total: results.length,
    hasUnmappedNumericStatus: results.some((r) => r.statusIsNumericCode),
    byType: {
      URGENT_VOR: results.filter((r) => r.orderType === 'URGENT_VOR').length,
      VOR: results.filter((r) => r.orderType === 'VOR').length,
      STOCK: results.filter((r) => r.orderType === 'STOCK').length,
      OTHER: results.filter((r) => r.orderType === 'OTHER').length,
    },
    counts: {
      red: results.filter((r) => r.severity === SEVERITY.RED).length,
      yellow: results.filter((r) => r.severity === SEVERITY.YELLOW).length,
      green: results.filter((r) => r.severity === SEVERITY.GREEN).length,
      backorderOrOverdue: results.filter((r) => r.findings.some((f) => f.ruleId === 'PT-05')).length,
      receivedUninstalled: results.filter((r) => r.findings.some((f) => f.ruleId === 'PT-06')).length,
      wrongTypeOrDup: results.filter((r) => r.findings.some((f) => ['PT-01', 'PT-02', 'PT-03'].includes(f.ruleId))).length,
    },
    items: results,
    zaloForPartsTeam: partsLines.join('\n'),
    zaloByCvdv,
  };
}

// === src/revenue-report.js ===
/**
 * Module Báo cáo Doanh thu Dịch vụ Phụ tùng Hàng ngày – XDV VinFast Sa Đéc (S42001)
 * CHỈ ĐỌC (GET-only) từ dữ liệu Lệnh sửa chữa (work-orders) trên DMS.
 *
 * Cấu trúc 7 cột chuẩn theo bảng mẫu S42001:
 *   XDV XE VINFAST | TỔNG PS TRONG NGÀY | LUỸ KẾ T.<tháng> | CHỈ TIÊU T.<tháng> | % THỰC HIỆN | LUỸ KẾ <năm> | Đầu kì
 *
 * Đầy đủ 4 nhóm:
 *   1. Lượt xe vào XDV (1. Bảo hành + Trong đó Update PM · 2. SC · 3. ĐS)
 *   2. Doanh thu DVPT (1. BH [1.1 PT, 1.2 CLĐ, Trong đó Update PM] · 2. SC [2.1 PT, 2.2 CLĐ] · 3. ĐS [3.1 PT & VT sơn, 3.2 CLĐ] · 4. Nội bộ)
 *   3. Doanh thu Phụ kiện · Vỏ xe · Carcare
 *   4. Doanh thu theo từng CVDV (HỌ TÊN ĐẦY ĐỦ từ DMS, không nhầm 3 anh Phúc)
 */


function revToYmd(dt) {
  if (!dt) return '';
  const d = dt instanceof Date ? dt : new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function revFormatDateVi(ymdStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymdStr || '').trim());
  if (!m) return String(ymdStr || '');
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function revFmtInt(n) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '-';
  const rounded = Math.round(Number(n));
  if (rounded === 0) return '-';
  return rounded.toLocaleString('vi-VN');
}

function revFmtPct(pct) {
  if (pct === null || pct === undefined || !Number.isFinite(Number(pct))) return '--';
  return `${pct.toFixed(2).replace('.', ',')}%`;
}

function revStripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function revMatchesAny(haystackLower, keywords = []) {
  if (!haystackLower || !Array.isArray(keywords)) return false;
  return keywords.some((kw) => {
    const k = String(kw || '').toLowerCase();
    return k && haystackLower.includes(k);
  });
}

function revPickMoney(obj, vatMode = 'excl_tax', vatRate = 0.08, keysExcl = [], keysIncl = [], strictKeysOnly = false) {
  if (!obj || typeof obj !== 'object') return null;
  const exclList = strictKeysOnly
    ? keysExcl
    : [
        ...keysExcl,
        'amountExclTax',
        'amountBeforeTax',
        'amountAfterDiscount',
        'netAmount',
        'totalExclTax',
        'totalAmountExclTax',
        'subTotal',
        'subtotal',
      ];
  const inclList = strictKeysOnly
    ? keysIncl
    : [
        ...keysIncl,
        'amountInclTax',
        'totalInclTax',
        'totalAmountInclTax',
        'grandTotal',
        'totalAmount',
        'amount',
        'totalPrice',
      ];
  const excl = toNumberOrNull(pickFirst(obj, exclList));
  const incl = toNumberOrNull(pickFirst(obj, inclList));

  if (vatMode === 'incl_tax') {
    if (incl !== null) return incl;
    if (excl !== null) return Math.round(excl * (1 + vatRate));
    return null;
  }
  // Mặc định trước VAT (excl_tax)
  if (excl !== null) return excl;
  if (incl !== null) {
    const taxAmt = toNumberOrNull(pickFirst(obj, ['taxAmount', 'vatAmount', 'totalTaxAmount']));
    if (taxAmt !== null && !strictKeysOnly && incl >= taxAmt) return incl - taxAmt;
    return Math.round(incl / (1 + vatRate));
  }
  return null;
}

function revDetectBucketFromText(text, billClass, kwCfg) {
  const bc = String(billClass || '').trim().toUpperCase();
  const hay = String(text || '').toLowerCase();

  if (bc === 'I' || bc === 'INTERNAL' || bc === 'PDI' || revMatchesAny(hay, kwCfg.internal)) {
    return 'INTERNAL';
  }
  if (bc === 'W' || bc === 'WARRANTY' || bc === 'CAMPAIGN' || bc === 'RECALL' || /(bảo hành|warranty|chiến dịch|campaign|recall)/i.test(hay)) {
    return 'WARRANTY';
  }
  if (bc === 'BP' || bc === 'BODY' || bc === 'PAINT' || bc === 'INSURANCE' || revMatchesAny(hay, kwCfg.bodyPaint)) {
    return 'BODY_PAINT';
  }
  return 'REPAIR';
}

function revIsClosedOrInvoicedWo(wo, dateMode = 'invoiced') {
  const st = String(wo?.status || wo?.workOrderStatus || '').toUpperCase();
  if (/(CANCEL|VOID|DELETED|DRAFT|OPEN|NEW|HỦY|NHÁP)/i.test(st) && !wo?.invoicedDate) {
    return { eligible: false, accountingDate: null };
  }
  if (/(CANCEL|VOID|DELETED|HỦY)/i.test(st)) {
    return { eligible: false, accountingDate: null };
  }

  const invDt = toDateOrNull(pickFirst(wo, ['invoicedDate', 'invoiceDate', 'settledAt', 'paidAt']));
  const endDt = toDateOrNull(pickFirst(wo, ['serviceEndTime', 'completedAt', 'closedAt']));

  if (dateMode === 'service_end') {
    const dt = endDt || invDt;
    if (!dt) return { eligible: false, accountingDate: null };
    return { eligible: true, accountingDate: dt };
  }

  // Mặc định theo ngày quyết toán (invoicedDate); nếu DMS dùng trạng thái CLOSED/COMPLETED/INVOICED mà không tách trường invoicedDate thì fallback sang serviceEndTime
  if (invDt) return { eligible: true, accountingDate: invDt };
  if (/(CLOSED|COMPLETED|INVOICED|SETTLED|FINISHED|DONE|ĐÓNG|HOÀN THÀNH|QUYẾT TOÁN)/i.test(st) && endDt) {
    return { eligible: true, accountingDate: endDt };
  }
  return { eligible: false, accountingDate: null };
}

/**
 * Phân tích doanh thu và phân loại 1 Lệnh sửa chữa (WO) đã quyết toán / hoàn thành.
 */
function classifyWorkOrderRevenue(rawWo, config = {}, options = {}) {
  if (!rawWo || typeof rawWo !== 'object') return null;
  const revCfg = config?.revenueReport || {};
  const kwCfg = revCfg.keywords || {};
  const vatMode = options.vatMode || revCfg.defaultVatMode || 'excl_tax';
  const vatRate = Number(revCfg.vatRate ?? 0.08);
  const dateMode = options.dateMode || 'invoiced';

  const { eligible, accountingDate } = revIsClosedOrInvoicedWo(rawWo, dateMode);
  if (!eligible || !accountingDate) return null;

  const ymd = revToYmd(accountingDate);
  const cvdvFullName = String(
    pickFirst(rawWo, [
      'assignedServiceAdvisorName',
      'serviceAdvisorName',
      'serviceAdvisor.fullName',
      'serviceAdvisor.name',
      'advisorName',
      'createdByName',
    ]) || MISSING_DATA_LABEL
  ).trim();

  const woMetaText = [
    rawWo.workType,
    rawWo.orderType,
    rawWo.serviceType,
    rawWo.repairType,
    rawWo.jobType,
    rawWo.customerRequest,
    rawWo.serviceCampaignNo,
  ]
    .filter(Boolean)
    .join(' ');
  const woBillClass = pickFirst(rawWo, ['billClassification', 'paymentType', 'chargeType']) || '';
  const defaultBucket = revDetectBucketFromText(woMetaText, woBillClass, kwCfg);

  const laborLines =
    pickFirst(rawWo, ['workOrderLineItems', 'lineItems', 'laborItems', 'services']) || [];
  const partLines =
    pickFirst(rawWo, ['partLineItems', 'parts', 'materialItems', 'spareParts']) || [];

  const breakdown = {
    revWarrantyParts: 0,
    revWarrantyLabor: 0,
    revUpdatePm: 0,
    revRepairParts: 0,
    revRepairLabor: 0,
    revBodyPaintParts: 0,
    revBodyPaintLabor: 0,
    revInternal: 0,
    revAccessories: 0,
    revTires: 0,
    revCarcare: 0,
    hasUpdatePm: false,
    hasWarranty: false,
    hasBodyPaint: false,
    hasRepair: false,
    hasInternal: false,
  };

  let parsedLineTotal = 0;

  if (Array.isArray(laborLines) && laborLines.length > 0) {
    for (const li of laborLines) {
      if (!li || typeof li !== 'object') continue;
      const st = String(li.status || '').toUpperCase();
      if (/CANCEL|VOID|DELETED|REJECT/i.test(st)) continue;
      const name = String(pickFirst(li, ['laborName', 'serviceName', 'name', 'description']) || '');
      const code = String(pickFirst(li, ['laborCode', 'serviceCode', 'code']) || '');
      const bc = pickFirst(li, ['billClassification', 'paymentType', 'payType', 'chargeType']) || woBillClass;
      const hasCampaign = Array.isArray(li.campaigns) && li.campaigns.length > 0;
      const text = `${code} ${name} ${li.pscName || ''}`;
      const textLower = text.toLowerCase();

      const amt =
        revPickMoney(li, vatMode, vatRate, ['laborAmountExclTax', 'amountAfterDiscount'], ['laborAmountInclTax']) ??
        0;
      parsedLineTotal += amt;

      const bucket = hasCampaign ? 'WARRANTY' : revDetectBucketFromText(`${text} ${woMetaText}`, bc, kwCfg);
      const isPm = revMatchesAny(textLower, kwCfg.updatePm);
      const isCarcare = revMatchesAny(textLower, kwCfg.carcare);
      const isAcc = revMatchesAny(textLower, kwCfg.accessories);

      if (isCarcare && bucket !== 'WARRANTY' && bucket !== 'INTERNAL') {
        breakdown.revCarcare += amt;
      }
      if (isAcc && bucket !== 'WARRANTY' && bucket !== 'INTERNAL') {
        breakdown.revAccessories += amt;
      }

      if (bucket === 'INTERNAL') {
        breakdown.revInternal += amt;
        breakdown.hasInternal = true;
      } else if (bucket === 'WARRANTY') {
        breakdown.revWarrantyLabor += amt;
        breakdown.hasWarranty = true;
        if (isPm) {
          breakdown.revUpdatePm += amt;
          breakdown.hasUpdatePm = true;
        }
      } else if (bucket === 'BODY_PAINT') {
        breakdown.revBodyPaintLabor += amt;
        breakdown.hasBodyPaint = true;
      } else {
        breakdown.revRepairLabor += amt;
        breakdown.hasRepair = true;
      }
    }
  }

  if (Array.isArray(partLines) && partLines.length > 0) {
    for (const pi of partLines) {
      if (!pi || typeof pi !== 'object') continue;
      const st = String(pi.status || '').toUpperCase();
      if (/CANCEL|VOID|DELETED|REJECT/i.test(st)) continue;
      const name = String(pickFirst(pi, ['partName', 'productName', 'name', 'description']) || '');
      const code = String(pickFirst(pi, ['partCode', 'partNumber', 'sku', 'code']) || '');
      const cat = String(pickFirst(pi, ['category', 'partCategory', 'productCategory', 'groupName']) || '');
      const bc = pickFirst(pi, ['billClassification', 'paymentType', 'payType', 'chargeType']) || woBillClass;
      const text = `${code} ${name} ${cat}`;
      const textLower = text.toLowerCase();

      const amt =
        revPickMoney(pi, vatMode, vatRate, ['partAmountExclTax', 'amountAfterDiscount'], ['partAmountInclTax']) ??
        0;
      parsedLineTotal += amt;

      const bucket = revDetectBucketFromText(`${text} ${woMetaText}`, bc, kwCfg);
      if (bucket !== 'WARRANTY' && bucket !== 'INTERNAL') {
        if (revMatchesAny(textLower, kwCfg.accessories)) breakdown.revAccessories += amt;
        if (revMatchesAny(textLower, kwCfg.tires)) breakdown.revTires += amt;
        if (revMatchesAny(textLower, kwCfg.carcare)) breakdown.revCarcare += amt;
      }

      if (bucket === 'INTERNAL') {
        breakdown.revInternal += amt;
        breakdown.hasInternal = true;
      } else if (bucket === 'WARRANTY') {
        breakdown.revWarrantyParts += amt;
        breakdown.hasWarranty = true;
      } else if (bucket === 'BODY_PAINT') {
        breakdown.revBodyPaintParts += amt;
        breakdown.hasBodyPaint = true;
      } else {
        breakdown.revRepairParts += amt;
        breakdown.hasRepair = true;
      }
    }
  }

  // Fallback nếu WO trên danh sách không kèm lineItems/partLineItems -> đọc trực tiếp tổng tiền trên WO
  const hasLineItems =
    (Array.isArray(laborLines) && laborLines.length > 0) ||
    (Array.isArray(partLines) && partLines.length > 0);
  if (!hasLineItems || parsedLineTotal === 0) {
    const woLaborAmt =
      revPickMoney(
        rawWo,
        vatMode,
        vatRate,
        ['totalLaborAmountExclTax', 'laborAmountExclTax', 'requestedLaborAmountExclTax', 'laborAmount', 'totalLaborCost'],
        ['totalLaborAmountInclTax', 'laborAmountInclTax', 'requestedLaborAmountInclTax'],
        true
      ) || 0;
    const woPartsAmt =
      revPickMoney(
        rawWo,
        vatMode,
        vatRate,
        ['totalPartsAmountExclTax', 'partsAmountExclTax', 'requestedPartsAmountExclTax', 'partsAmount', 'totalPartsCost'],
        ['totalPartsAmountInclTax', 'partsAmountInclTax', 'requestedPartsAmountInclTax'],
        true
      ) || 0;
    const woTotalAmt =
      revPickMoney(
        rawWo,
        vatMode,
        vatRate,
        ['totalAmountExclTax', 'totalExclTax', 'totalAmountAfterDiscount', 'netTotal', 'subTotal'],
        ['totalAmountInclTax', 'totalInclTax', 'grandTotal', 'totalAmount', 'finalAmount']
      ) || 0;

    const effectiveLabor = woLaborAmt > 0 ? woLaborAmt : woPartsAmt === 0 ? woTotalAmt : Math.max(0, woTotalAmt - woPartsAmt);
    const effectiveParts = woPartsAmt;
    const isPmWo = revMatchesAny(woMetaText.toLowerCase(), kwCfg.updatePm);

    if (defaultBucket === 'INTERNAL') {
      breakdown.revInternal = effectiveLabor + effectiveParts;
      breakdown.hasInternal = true;
    } else if (defaultBucket === 'WARRANTY') {
      breakdown.revWarrantyLabor = effectiveLabor;
      breakdown.revWarrantyParts = effectiveParts;
      breakdown.hasWarranty = true;
      if (isPmWo) {
        breakdown.revUpdatePm = effectiveLabor + effectiveParts;
        breakdown.hasUpdatePm = true;
      }
    } else if (defaultBucket === 'BODY_PAINT') {
      breakdown.revBodyPaintLabor = effectiveLabor;
      breakdown.revBodyPaintParts = effectiveParts;
      breakdown.hasBodyPaint = true;
    } else {
      breakdown.revRepairLabor = effectiveLabor;
      breakdown.revRepairParts = effectiveParts;
      breakdown.hasRepair = true;
    }
  }

  const revWarranty = breakdown.revWarrantyParts + breakdown.revWarrantyLabor;
  const revRepair = breakdown.revRepairParts + breakdown.revRepairLabor;
  const revBodyPaint = breakdown.revBodyPaintParts + breakdown.revBodyPaintLabor;
  const revTotal = revWarranty + revRepair + revBodyPaint + breakdown.revInternal;

  // Xác định loại lượt xe chính của WO (ưu tiên nhóm chiếm doanh thu lớn nhất, đảm bảo 1 WO = 1 lượt xe chính)
  let primaryVisit = 'REPAIR';
  if (revBodyPaint > 0 && revBodyPaint >= revWarranty && revBodyPaint >= revRepair) {
    primaryVisit = 'BODY_PAINT';
  } else if (revWarranty > 0 && revWarranty >= revRepair) {
    primaryVisit = 'WARRANTY';
  } else if (breakdown.hasBodyPaint && !breakdown.hasWarranty && !breakdown.hasRepair) {
    primaryVisit = 'BODY_PAINT';
  } else if (breakdown.hasWarranty && !breakdown.hasRepair) {
    primaryVisit = 'WARRANTY';
  } else if (defaultBucket === 'BODY_PAINT') {
    primaryVisit = 'BODY_PAINT';
  } else if (defaultBucket === 'WARRANTY') {
    primaryVisit = 'WARRANTY';
  }

  return {
    workOrderNumber: String(pickFirst(rawWo, ['workOrderNumber', 'woNumber', 'code', 'id']) || ''),
    licensePlate: String(pickFirst(rawWo, ['licensePlate', 'plateNumber']) || ''),
    vin: String(pickFirst(rawWo, ['vin', 'vehicleVin']) || ''),
    cvdvFullName,
    ymd,
    primaryVisit,
    isUpdatePmVisit: breakdown.hasUpdatePm && primaryVisit === 'WARRANTY',
    hasLineItems,
    ...breakdown,
    revWarranty,
    revRepair,
    revBodyPaint,
    revTotal,
  };
}

function revMatchCvdvPreset(cvdvFullName, presets = []) {
  const norm = revStripAccents(cvdvFullName);
  if (!norm) return null;
  // Ưu tiên khớp cụm 2 từ trước (VD "hoang phuc", "hong phuc") để không bao giờ nhầm giữa 3 anh Phúc
  const sorted = [...presets].sort((a, b) => {
    const maxA = Math.max(...(a.matchKeywords || []).map((k) => k.length), 0);
    const maxB = Math.max(...(b.matchKeywords || []).map((k) => k.length), 0);
    return maxB - maxA;
  });
  for (const p of sorted) {
    for (const rawKw of p.matchKeywords || []) {
      const kw = revStripAccents(rawKw);
      if (!kw) continue;
      if (kw.includes(' ')) {
        if (norm.includes(kw)) return p;
      } else {
        // Khớp tên cuối (từ cuối cùng trong họ tên đầy đủ)
        const tokens = norm.split(/\s+/);
        if (tokens[tokens.length - 1] === kw) return p;
      }
    }
  }
  return null;
}

/**
 * Tổng hợp Báo cáo Doanh thu Dịch vụ Phụ tùng Hàng ngày theo đúng 7 cột mẫu S42001.
 */
function buildDailyRevenueReport(rawWoList = [], options = {}, config = {}) {
  const revCfg = config?.revenueReport || {};
  const reportDate = options.reportDate || revToYmd(new Date());
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reportDate);
  const year = dateParts ? Number(dateParts[1]) : new Date().getFullYear();
  const month = dateParts ? Number(dateParts[2]) : new Date().getMonth() + 1;
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;

  const targets = { ...(revCfg.monthlyTargets || {}), ...(options.monthlyTargetsOverride || {}) };
  const openings = { ...(revCfg.ytdOpening || {}), ...(options.ytdOpeningOverride || {}) };
  const cvdvPresets = Array.isArray(options.cvdvPresetsOverride) && options.cvdvPresetsOverride.length > 0
    ? options.cvdvPresetsOverride
    : revCfg.cvdvPresets || [];

  const metricKeys = [
    'visitsTotal',
    'visitsWarranty',
    'visitsUpdatePm',
    'visitsRepair',
    'visitsBodyPaint',
    'revTotal',
    'revWarranty',
    'revWarrantyParts',
    'revWarrantyLabor',
    'revUpdatePm',
    'revRepair',
    'revRepairParts',
    'revRepairLabor',
    'revBodyPaint',
    'revBodyPaintParts',
    'revBodyPaintLabor',
    'revInternal',
    'revAccessories',
    'revTires',
    'revCarcare',
  ];

  const day = Object.fromEntries(metricKeys.map((k) => [k, 0]));
  const mtd = Object.fromEntries(metricKeys.map((k) => [k, 0]));

  // Khởi tạo bảng CVDV theo thứ tự mẫu S42001 + tự mở rộng nếu có CVDV mới phát sinh trong tháng
  const cvdvMap = new Map();
  for (const p of cvdvPresets) {
    cvdvMap.set(p.key, {
      key: p.key,
      displayLabel: p.displayLabel,
      fullName: '',
      dayRev: 0,
      mtdRev: 0,
      monthlyTarget: p.monthlyTarget ?? null,
      ytdOpening: Number(p.ytdOpening || 0),
    });
  }

  let matchedWoDay = 0;
  let matchedWoMtd = 0;
  let missingLineItemsCount = 0;
  const seenWoNos = new Set();

  for (const rawWo of rawWoList || []) {
    const parsed = classifyWorkOrderRevenue(rawWo, config, options);
    if (!parsed) continue;
    // Chống trùng WO
    if (parsed.workOrderNumber && seenWoNos.has(parsed.workOrderNumber)) continue;
    if (parsed.workOrderNumber) seenWoNos.add(parsed.workOrderNumber);

    // Chỉ lấy các WO trong cùng tháng và <= ngày báo cáo
    if (!parsed.ymd.startsWith(monthPrefix) || parsed.ymd > reportDate) continue;

    matchedWoMtd += 1;
    if (!parsed.hasLineItems) missingLineItemsCount += 1;
    const isToday = parsed.ymd === reportDate;
    if (isToday) matchedWoDay += 1;

    const addBucket = (acc) => {
      acc.visitsTotal += 1;
      if (parsed.primaryVisit === 'WARRANTY') acc.visitsWarranty += 1;
      else if (parsed.primaryVisit === 'BODY_PAINT') acc.visitsBodyPaint += 1;
      else acc.visitsRepair += 1;
      if (parsed.isUpdatePmVisit) acc.visitsUpdatePm += 1;

      acc.revWarrantyParts += parsed.revWarrantyParts;
      acc.revWarrantyLabor += parsed.revWarrantyLabor;
      acc.revWarranty += parsed.revWarranty;
      acc.revUpdatePm += parsed.revUpdatePm;
      acc.revRepairParts += parsed.revRepairParts;
      acc.revRepairLabor += parsed.revRepairLabor;
      acc.revRepair += parsed.revRepair;
      acc.revBodyPaintParts += parsed.revBodyPaintParts;
      acc.revBodyPaintLabor += parsed.revBodyPaintLabor;
      acc.revBodyPaint += parsed.revBodyPaint;
      acc.revInternal += parsed.revInternal;
      acc.revTotal += parsed.revTotal;
      acc.revAccessories += parsed.revAccessories;
      acc.revTires += parsed.revTires;
      acc.revCarcare += parsed.revCarcare;
    };

    addBucket(mtd);
    if (isToday) addBucket(day);

    // Cộng doanh thu theo từng CVDV (khớp chính xác họ tên đầy đủ)
    const preset = revMatchCvdvPreset(parsed.cvdvFullName, cvdvPresets);
    const cvdvKey = preset ? preset.key : `extra:${revStripAccents(parsed.cvdvFullName) || 'unknown'}`;
    if (!cvdvMap.has(cvdvKey)) {
      cvdvMap.set(cvdvKey, {
        key: cvdvKey,
        displayLabel:
          parsed.cvdvFullName === MISSING_DATA_LABEL
            ? 'DT CVDV (Chưa rõ tên)'
            : `DT CVDV ${parsed.cvdvFullName}`,
        fullName: parsed.cvdvFullName,
        dayRev: 0,
        mtdRev: 0,
        monthlyTarget: null,
        ytdOpening: 0,
      });
    }
    const row = cvdvMap.get(cvdvKey);
    if (parsed.cvdvFullName && parsed.cvdvFullName !== MISSING_DATA_LABEL) {
      row.fullName = parsed.cvdvFullName;
      row.displayLabel = `DT CVDV ${parsed.cvdvFullName}`;
    }
    row.mtdRev += parsed.revTotal;
    if (isToday) row.dayRev += parsed.revTotal;
  }

  const makeRow = (code, label, key, style = 'normal') => {
    const dVal = Math.round(day[key] || 0);
    const mVal = Math.round(mtd[key] || 0);
    const targetVal = targets[key] !== null && targets[key] !== undefined && targets[key] !== '' ? Number(targets[key]) : null;
    const openVal = openings[key] !== null && openings[key] !== undefined && openings[key] !== '' ? Number(openings[key]) : 0;
    const pct = targetVal && targetVal > 0 ? (mVal / targetVal) * 100 : null;
    const ytdVal = openVal + mVal;
    return { code, label, key, style, day: dVal, mtd: mVal, target: targetVal, pct, ytd: ytdVal, opening: openVal };
  };

  const rows = [
    makeRow('', 'Lượt xe vào XDV', 'visitsTotal', 'section_visit'),
    makeRow('1', 'Lượt xe bảo hành', 'visitsWarranty', 'bold'),
    makeRow('Trong đó:', 'Lượt xe update PM', 'visitsUpdatePm', 'italic_green'),
    makeRow('2', 'Lượt xe SC', 'visitsRepair', 'bold'),
    makeRow('3', 'Lượt xe ĐS', 'visitsBodyPaint', 'bold'),

    makeRow('', 'Doanh thu DVPT', 'revTotal', 'section_rev'),
    makeRow('1', 'DT xe bảo hành', 'revWarranty', 'bold'),
    makeRow('1.1', 'DT phụ tùng bảo hành', 'revWarrantyParts', 'sub'),
    makeRow('1.2', 'CLĐ bảo hành', 'revWarrantyLabor', 'sub'),
    makeRow('Trong đó:', 'DT xe update PM', 'revUpdatePm', 'italic_green'),
    makeRow('2', 'DT xe SC', 'revRepair', 'bold'),
    makeRow('2.1', 'DT phụ tùng sửa chữa', 'revRepairParts', 'sub'),
    makeRow('2.2', 'CLĐ sửa chữa', 'revRepairLabor', 'sub'),
    makeRow('3', 'DT xe ĐS', 'revBodyPaint', 'bold'),
    makeRow('3.1', 'DT phụ tùng & vật tư sơn chữa', 'revBodyPaintParts', 'sub'),
    makeRow('3.2', 'CLĐ đồng sơn', 'revBodyPaintLabor', 'sub'),
    makeRow('4', 'DT Nội bộ', 'revInternal', 'bold'),

    makeRow('', 'DOANH THU PHỤ KIỆN', 'revAccessories', 'aux'),
    makeRow('', 'DOANH THU VỎ XE', 'revTires', 'aux'),
    makeRow('', 'DOANH THU CARCARE', 'revCarcare', 'aux'),
  ];

  const cvdvRows = [...cvdvMap.values()].map((r) => {
    const targetVal = r.monthlyTarget !== null && r.monthlyTarget !== undefined && r.monthlyTarget !== '' ? Number(r.monthlyTarget) : null;
    const openVal = Number(r.ytdOpening || 0);
    const pct = targetVal && targetVal > 0 ? (r.mtdRev / targetVal) * 100 : null;
    return {
      key: r.key,
      label: r.displayLabel,
      fullName: r.fullName || r.displayLabel.replace(/^DT CVDV\s+/i, ''),
      day: Math.round(r.dayRev),
      mtd: Math.round(r.mtdRev),
      target: targetVal,
      pct,
      ytd: Math.round(openVal + r.mtdRev),
      opening: Math.round(openVal),
    };
  });

  const title = `${revCfg.titlePrefix || 'BÁO CÁO DỊCH VỤ PHỤ TÙNG XE VINFAST SADEC'} - NGÀY ${revFormatDateVi(reportDate)}`;
  const monthLabel = `T.${month}`;

  // Bản tin nhắn Zalo gọn đẹp để gửi báo cáo doanh thu cuối ngày cho Ban Giám Đốc / nhóm xưởng
  const totalVisitRow = rows.find((r) => r.key === 'visitsTotal');
  const totalRevRow = rows.find((r) => r.key === 'revTotal');
  const bhRow = rows.find((r) => r.key === 'revWarranty');
  const scRow = rows.find((r) => r.key === 'revRepair');
  const dsRow = rows.find((r) => r.key === 'revBodyPaint');

  const zaloLines = [
    `${title}`,
    `1. Lượt xe vào xưởng: ${totalVisitRow.day} lượt (BH: ${day.visitsWarranty}, SC: ${day.visitsRepair}, ĐS: ${day.visitsBodyPaint}).`,
    `   Luỹ kế ${monthLabel}: ${totalVisitRow.mtd} lượt${totalVisitRow.target ? ` / ${totalVisitRow.target} (${revFmtPct(totalVisitRow.pct)})` : ''}.`,
    `2. Doanh thu DVPT trong ngày: ${revFmtInt(totalRevRow.day)}đ`,
    `   - Bảo hành: ${revFmtInt(bhRow.day)}đ (luỹ kế ${revFmtInt(bhRow.mtd)}đ${bhRow.pct !== null ? ` - ${revFmtPct(bhRow.pct)}` : ''})`,
    `   - Sửa chữa (SC): ${revFmtInt(scRow.day)}đ (luỹ kế ${revFmtInt(scRow.mtd)}đ${scRow.pct !== null ? ` - ${revFmtPct(scRow.pct)}` : ''})`,
    `   - Đồng sơn (ĐS): ${revFmtInt(dsRow.day)}đ (luỹ kế ${revFmtInt(dsRow.mtd)}đ${dsRow.pct !== null ? ` - ${revFmtPct(dsRow.pct)}` : ''})`,
    `   => Luỹ kế DT ${monthLabel}: ${revFmtInt(totalRevRow.mtd)}đ${totalRevRow.target ? ` / ${revFmtInt(totalRevRow.target)}đ (${revFmtPct(totalRevRow.pct)})` : ''}.`,
  ];

  const activeCvdvs = cvdvRows.filter((c) => c.day > 0 || c.mtd > 0 || c.target);
  if (activeCvdvs.length > 0) {
    zaloLines.push(`3. Doanh thu theo CVDV (${monthLabel}):`);
    activeCvdvs.forEach((c) => {
      const pctPart = c.pct !== null ? ` (${revFmtPct(c.pct)} chỉ tiêu)` : '';
      zaloLines.push(`   - ${c.fullName}: ngày ${revFmtInt(c.day)}đ, luỹ kế ${revFmtInt(c.mtd)}đ${pctPart}.`);
    });
  }

  // Dữ liệu xuất Excel (.xlsx) 5 cột tập trung tháng hiện tại
  const excelAoA = [
    [title, '', '', '', ''],
    ['XDV XE VINFAST', 'TỔNG PS TRONG NGÀY', `LUỸ KẾ ${monthLabel}`, `CHỈ TIÊU ${monthLabel}`, '% THỰC HIỆN'],
    ...rows.map((r) => [
      r.code ? `${r.code} ${r.label}` : r.label,
      r.day,
      r.mtd,
      r.target ?? '',
      r.pct !== null ? `${r.pct.toFixed(2)}%` : '',
    ]),
    ...cvdvRows.map((c) => [
      c.label,
      c.day,
      c.mtd,
      c.target ?? '',
      c.pct !== null ? `${c.pct.toFixed(2)}%` : '',
    ]),
  ];

  return {
    title,
    reportDate,
    year,
    month,
    monthLabel,
    vatMode: options.vatMode || revCfg.defaultVatMode || 'excl_tax',
    dateMode: options.dateMode || 'invoiced',
    matchedWoDay,
    matchedWoMtd,
    missingLineItemsCount,
    rows,
    cvdvRows,
    zaloMessage: zaloLines.join('\n'),
    excelAoA,
  };
}

// === src/vehicle-stock.js ===
/**
 * Module Quản lý Tổng tồn kho xe mới, Phân loại theo dòng xe, Xe đang đặt
 * & Đối chiếu công nợ bán hàng (receivable-reconciliations) — XDV VinFast S42001.
 *
 * Nguyên tắc bắt buộc:
 * - 100% CHỈ ĐỌC (GET-only), dùng phiên DMS đang đăng nhập, không lưu mật khẩu.
 * - Không bịa dữ liệu: nếu API DMS dùng đường dẫn/tên trường khác, xuất JSON chẩn đoán đã ẩn PII
 *   để ánh xạ chuẩn xác 100%.
 * - Tự đọc thụ động các đường dẫn API DMS đang chạy qua Performance Resource Timing API.
 */




const VEH_MS_PER_DAY = 24 * 60 * 60 * 1000;

function vehSleep(ms) {
  if (!ms || ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function vehFmtDateShort(dt) {
  if (!dt) return '';
  const d = dt instanceof Date ? dt : new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function vehFmtVnd(n) {
  const v = toNumberOrNull(n);
  if (v === null || v === 0) return '--';
  return `${Math.round(v).toLocaleString('vi-VN')}đ`;
}

function vehDiffDays(fromDt, toDt) {
  if (!fromDt || !toDt) return null;
  const a = new Date(fromDt);
  const b = new Date(toDt);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.floor((b.getTime() - a.getTime()) / VEH_MS_PER_DAY);
}

/**
 * Đọc thụ động (100% read-only) các đường dẫn API Bán hàng / Kho xe mới / Công nợ
 * mà DMS SPA vừa gọi, qua Performance Resource Timing API.
 */
function collectObservedSalesApiPaths(apiBaseUrl = 'https://dealer-portal-api.vinfast.com/api/') {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return {
      allPaths: [],
      receivableCandidates: [],
      vehicleInventoryCandidates: [],
      vehicleOrderCandidates: [],
      otherSalesCandidates: [],
    };
  }

  let baseOrigin = 'https://dealer-portal-api.vinfast.com';
  let basePathPrefix = '/api/';
  try {
    const u = new URL(apiBaseUrl);
    baseOrigin = u.origin;
    basePathPrefix = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`;
  } catch (_) {
    // giữ mặc định
  }

  const seen = new Set();
  const entries = performance.getEntriesByType('resource') || [];
  for (const e of entries) {
    const name = String(e?.name || '');
    if (!name.startsWith(baseOrigin)) continue;
    try {
      const u = new URL(name);
      if (!u.pathname.startsWith(basePathPrefix)) continue;
      const rel = u.pathname.slice(basePathPrefix.length).replace(/^\/+|\/+$/g, '');
      if (!rel) continue;
      const cleanRel = rel.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}(\/.*)?$/i, '');
      if (cleanRel) seen.add(cleanRel);
    } catch (_) {
      // bỏ qua URL lỗi
    }
  }

  const ignorePattern =
    /(work-orders|warranty\/|detail-technician-reports|files\/|auth\/|user-preferences|notifications|announcements|feature-ui-config|feature-config|pending-count|vehicle-model-codes|address-units|survey\/|navigation\/|users\/profile|knowledge-base|support-tickets|workshop-holding|kpi\b|^purchase-orders$)/i;

  const allPaths = [...seen].sort();
  const eligible = allPaths.filter((p) => !ignorePattern.test(p));

  const receivableCandidates = eligible.filter((p) => /(receivable|reconcil|cong-?no)/i.test(p));
  const vehicleOrderCandidates = eligible.filter(
    (p) =>
      /(sales\/.*order|vehicle.*order|dealer.*order|wholesale|allocation|booking|preorder|order-?vehicle)/i.test(p) &&
      !receivableCandidates.includes(p)
  );
  const vehicleInventoryCandidates = eligible.filter(
    (p) =>
      /(sales\/.*(vehicle|inv|stock|car)|vehicle.*(inv|stock)|dealer.*(vehicle|stock)|^vehicles\b|car-?stock|new-?vehicle|showroom)/i.test(p) &&
      !receivableCandidates.includes(p) &&
      !vehicleOrderCandidates.includes(p)
  );
  const otherSalesCandidates = eligible.filter(
    (p) =>
      /^sales\//i.test(p) &&
      !receivableCandidates.includes(p) &&
      !vehicleOrderCandidates.includes(p) &&
      !vehicleInventoryCandidates.includes(p)
  );

  return {
    allPaths,
    receivableCandidates,
    vehicleInventoryCandidates,
    vehicleOrderCandidates,
    otherSalesCandidates,
  };
}

/**
 * Chuẩn hóa tên dòng xe VinFast dễ đọc (giữ nguyên phiên bản Eco / Plus nếu có).
 */
function vehNormalizeModelName(rawModel, rawVariant = '') {
  const m = String(rawModel || '').trim();
  const v = String(rawVariant || '').trim();
  if (!m) return v || 'Chưa rõ dòng xe';

  let normalized = m
    .replace(/\s+/g, ' ')
    .replace(/^VF[\s\-_]?(\d+)\b/i, (_, num) => `VF ${num}`)
    .replace(/^VF[\s\-_]?e34\b/i, 'VF e34')
    .replace(/^MINIO[\s\-_]?GREEN\b/i, 'Minio Green')
    .replace(/^HERIO[\s\-_]?GREEN\b/i, 'Herio Green')
    .replace(/^NERIO[\s\-_]?GREEN\b/i, 'Nerio Green')
    .replace(/^LIMO[\s\-_]?GREEN\b/i, 'Limo Green')
    .replace(/^EC[\s\-_]?VAN\b/i, 'EC Van');

  if (v && !normalized.toLowerCase().includes(v.toLowerCase())) {
    normalized = `${normalized} ${v}`.trim();
  }
  return normalized;
}

/**
 * Phân loại trạng thái 1 xe / 1 đơn đặt xe vào 4 nhóm:
 * - IN_STOCK: Sẵn tại kho / Showroom sẵn giao
 * - ON_ORDER: Đang đặt nhà máy / Chờ phân bổ / Đang vận chuyển
 * - RESERVED: Đã giữ chỗ / Đặt cọc / Đã ghép hợp đồng chờ giao
 * - EXCLUDED: Đã giao khách / Đã bán / Đã hủy
 */
function vehClassifyStatus(rawStatus, sourceType = 'inventory') {
  const st = String(rawStatus || '').trim();
  const upper = st.toUpperCase();

  if (/(CANCEL|VOID|DELETED|REJECT|HỦY|TU CHOI|TỪ CHỐI)/i.test(upper)) {
    return { bucket: 'EXCLUDED', label: st || 'Đã hủy' };
  }
  if (/(DELIVERED|HANDED_OVER|HANDOVER_DONE|SOLD|COMPLETED|FINISHED|CLOSED|ĐÃ GIAO|ĐÃ BÁN|HOÀN TẤT)/i.test(upper)) {
    return { bucket: 'EXCLUDED', label: st || 'Đã giao' };
  }
  if (/(RESERVED|BOOKED|DEPOSIT|HOLD|MATCHED|CONTRACT|WAIT_HANDOVER|ALLOCATED_TO_CUSTOMER|GIỮ CHỖ|ĐẶT CỌC|CHỜ GIAO|GHÉP XE)/i.test(upper)) {
    return { bucket: 'RESERVED', label: st || 'Đã giữ chỗ / Chờ giao' };
  }
  if (
    /(ON_ORDER|ORDERED|IN_TRANSIT|TRANSIT|SHIPPING|DISPATCHED|ALLOCATED|PENDING|CONFIRMED|SUBMITTED|APPROVED|PROCESSING|PRODUCING|MANUFACTURING|DRAFT|WAIT_DELIVERY|WAIT_ALLOCATION|WAIT_APPROVAL|PURCHASED|ĐANG ĐẶT|CHỜ VỀ|ĐANG VẬN CHUYỂN|ĐÃ ĐẶT|CHỜ PHÂN BỔ|CHỜ DUYỆT|NHÁP)/i.test(
      upper
    )
  ) {
    return { bucket: 'ON_ORDER', label: st || 'Đang đặt / Chờ về' };
  }
  if (/(IN_STOCK|AVAILABLE|READY|ON_HAND|AT_DEALER|SHOWROOM|RECEIVED|ARRIVED|STORED|STOCK|WAREHOUSE|TỒN KHO|SẴN|TẠI KHO)/i.test(upper)) {
    return { bucket: 'IN_STOCK', label: st || 'Sẵn tại kho' };
  }

  if (sourceType === 'order') {
    return { bucket: 'ON_ORDER', label: st || 'Đang đặt' };
  }
  if (sourceType === 'receivable') {
    return { bucket: 'ON_ORDER', label: st || 'Đối chiếu / Chờ xử lý' };
  }
  return { bucket: 'IN_STOCK', label: st || 'Tồn kho' };
}

function vehExtractRow(raw, sourceType, now) {
  if (!raw || typeof raw !== 'object') return null;

  const rawStatus = pickFirst(raw, [
    'stockStatus',
    'inventoryStatus',
    'vehicleStatus',
    'orderStatus',
    'allocationStatus',
    'deliveryStatus',
    'reconciliationStatus',
    'statusLabel',
    'statusLabels.labelVi',
    'statusName',
    'status',
  ]);
  const cls = vehClassifyStatus(rawStatus, sourceType);

  const rawModel = pickFirst(raw, [
    'vehicleModelName',
    'modelName',
    'carModelName',
    'vehicle.modelName',
    'model.name',
    'productName',
    'vehicleName',
    'carModel',
    'model',
    'modelCode',
    'vehicleModelCode',
    'seriesName',
    'lineName',
    'skuName',
  ]);
  const rawVariant = pickFirst(raw, [
    'variantName',
    'trimName',
    'gradeName',
    'versionName',
    'vehicleVersion',
    'variant',
    'grade',
    'trim',
  ]);
  const model = vehNormalizeModelName(rawModel, rawVariant);

  const color = String(
    pickFirst(raw, [
      'exteriorColorName',
      'exteriorColor',
      'colorName',
      'vehicleColor',
      'color',
      'paintColor',
      'extColor',
    ]) || ''
  ).trim();
  const interiorColor = String(
    pickFirst(raw, ['interiorColorName', 'interiorColor', 'intColor']) || ''
  ).trim();

  const vin = String(pickFirst(raw, ['vin', 'chassisNumber', 'vehicleVin', 'vehicle.vin']) || '').trim().toUpperCase();
  const orderNumber = String(
    pickFirst(raw, [
      'orderNumber',
      'salesOrderNumber',
      'dealerOrderNumber',
      'purchaseNumber',
      'poNumber',
      'reconciliationNumber',
      'reconciliationCode',
      'documentNumber',
      'code',
      'contractNumber',
    ]) || ''
  ).trim();

  const warehouse = String(
    pickFirst(raw, [
      'warehouseName',
      'storageLocation',
      'slocName',
      'sloc',
      'locationName',
      'location',
      'branchName',
      'dealerName',
      'plantName',
    ]) || ''
  ).trim();

  const rawQty = toNumberOrNull(
    pickFirst(raw, [
      'remainingQuantity',
      'pendingQuantity',
      'orderQuantity',
      'totalOrderQuantity',
      'totalQuantity',
      'quantity',
      'qty',
      'vehicleCount',
      'unitCount',
    ])
  );
  const quantity = !vin && rawQty !== null && rawQty > 0 ? Math.round(rawQty) : 1;

  const etaDt = toDateOrNull(
    pickFirst(raw, [
      'expectedDeliveryDate',
      'estimatedDeliveryDate',
      'etaDate',
      'eta',
      'plannedDeliveryDate',
      'deliveryDate',
    ])
  );
  const orderDt = toDateOrNull(
    pickFirst(raw, ['orderDate', 'orderedAt', 'receivedDate', 'arrivalDate', 'inStockDate', 'createdAt'])
  );

  const amount =
    toNumberOrNull(
      pickFirst(raw, [
        'totalAmountInclTax',
        'totalAmount',
        'receivableAmount',
        'wholesalePrice',
        'dealerPrice',
        'retailPrice',
        'unitPrice',
        'price',
        'amount',
      ])
    ) || 0;

  const paidAmount =
    toNumberOrNull(pickFirst(raw, ['paidAmount', 'settledAmount', 'receivedAmount', 'depositAmount'])) || 0;
  const outstandingAmount =
    toNumberOrNull(pickFirst(raw, ['remainingAmount', 'outstandingAmount', 'unpaidAmount', 'balanceAmount', 'debtAmount'])) ??
    (amount > paidAmount ? amount - paidAmount : 0);

  const daysInStock = cls.bucket === 'IN_STOCK' && orderDt ? vehDiffDays(orderDt, now) : null;
  const note = String(pickFirst(raw, ['note', 'remark', 'remarks', 'description', 'reason']) || '').trim();

  // Nhận biết bản ghi có thông tin xe cụ thể hay chỉ là dòng đối chiếu tài chính thuần
  const hasVehicleIdentity = Boolean(vin || rawModel || color);

  return {
    id: String(raw.id || raw._id || vin || orderNumber || ''),
    sourceType,
    bucket: cls.bucket,
    statusRaw: String(rawStatus || ''),
    statusLabel: cls.label,
    model,
    rawModel: String(rawModel || ''),
    variant: String(rawVariant || ''),
    color: color || '--',
    interiorColor,
    vin,
    orderNumber,
    warehouse,
    quantity,
    etaDate: etaDt ? etaDt.toISOString() : null,
    orderDate: orderDt ? orderDt.toISOString() : null,
    daysInStock,
    amount,
    paidAmount,
    outstandingAmount,
    note,
    hasVehicleIdentity,
  };
}

/**
 * Bước 0 + Quét dò endpoint Bán hàng / Kho xe mới / Xe đang đặt / Đối chiếu công nợ (CHỈ ĐỌC GET).
 */
async function discoverVehicleStockApi({
  client,
  config = {},
  customInventoryEndpoint = '',
  customOrderEndpoint = '',
  customReceivableEndpoint = '',
  onProgress = () => {},
} = {}) {
  const isRealBrowser = typeof window !== 'undefined' && typeof performance !== 'undefined';
  const probeDelayMs = isRealBrowser ? 220 : 0;
  const vehCfg = config?.vehicleStock || {};
  const observed = collectObservedSalesApiPaths(config?.api?.baseUrl);

  const cleanList = (arr) =>
    [...new Set(arr.map((p) => String(p || '').trim().replace(/^\/+|\/+$/g, '')).filter(Boolean))];

  const receivablePool = cleanList([
    customReceivableEndpoint,
    vehCfg.customReceivableEndpoint,
    ...observed.receivableCandidates,
    ...(vehCfg.candidateReceivableEndpoints || []),
  ]);

  const inventoryPool = cleanList([
    customInventoryEndpoint,
    vehCfg.customInventoryEndpoint,
    ...observed.vehicleInventoryCandidates,
    ...observed.otherSalesCandidates,
    ...(vehCfg.candidateInventoryEndpoints || []),
  ]);

  const orderPool = cleanList([
    customOrderEndpoint,
    vehCfg.customOrderEndpoint,
    ...observed.vehicleOrderCandidates,
    ...observed.otherSalesCandidates,
    ...(vehCfg.candidateOrderEndpoints || []),
  ]);

  let sessionExpired = false;
  let rateLimited = false;
  const alreadySucceeded = new Map();

  async function probePool(pool, label, triedLog) {
    let winningEndpoint = null;
    let items = [];
    let sample = null;

    for (const ep of pool) {
      if (sessionExpired || rateLimited) break;
      if (alreadySucceeded.has(ep)) {
        const cached = alreadySucceeded.get(ep);
        triedLog.push({ endpoint: ep, status: 200, itemCount: cached.items.length, shape: cached.shape, reused: true });
        continue;
      }
      if (triedLog.length > 0 && probeDelayMs > 0) await vehSleep(probeDelayMs);
      onProgress(`Đang dò API ${label}: GET ${ep}...`);
      try {
        const payload = await client.get(ep, { page: 1, limit: 30 }, { retry429Max: 1 });
        const parsed = extractList(payload);
        triedLog.push({ endpoint: ep, status: 200, itemCount: parsed.items.length, shape: parsed.shape });
        if (parsed.items.length > 0 || parsed.shape !== 'unknown') {
          winningEndpoint = ep;
          items = parsed.items;
          sample = parsed.items.slice(0, 3);
          alreadySucceeded.set(ep, { items, shape: parsed.shape });
          break;
        }
      } catch (err) {
        const st = err?.status || 'ERR';
        triedLog.push({ endpoint: ep, status: st, error: String(err?.message || '').slice(0, 120) });
        if (st === 401) {
          sessionExpired = true;
          break;
        }
        if (st === 429) {
          rateLimited = true;
          break;
        }
      }
    }

    return { winningEndpoint, items, sample };
  }

  const triedReceivables = [];
  const triedInventory = [];
  const triedOrders = [];

  // Ưu tiên dò đúng receivable-reconciliations trước nếu user đang ở trang đó
  const recRes = await probePool(receivablePool, 'Đối chiếu công nợ', triedReceivables);
  const invRes = await probePool(inventoryPool, 'Tồn kho xe mới', triedInventory);
  const ordRes = await probePool(orderPool, 'Xe đang đặt', triedOrders);

  const diagnosticJson = {
    dealerCode: config?.dealer?.code || 'S42001',
    feature: 'vehicleStockDiscovery',
    currentPagePath: typeof window !== 'undefined' && window.location ? window.location.pathname : '',
    winningInventoryEndpoint: invRes.winningEndpoint,
    winningOrderEndpoint: ordRes.winningEndpoint,
    winningReceivableEndpoint: recRes.winningEndpoint,
    sessionExpired,
    rateLimited,
    observedDmsApiPaths: observed.allPaths,
    observedSalesCandidates: {
      receivable: observed.receivableCandidates,
      inventory: observed.vehicleInventoryCandidates,
      order: observed.vehicleOrderCandidates,
      otherSales: observed.otherSalesCandidates,
    },
    triedReceivables,
    triedInventory,
    triedOrders,
    inventorySampleSchema: invRes.sample && invRes.sample.length > 0 ? buildSchemaTree(invRes.sample) : null,
    orderSampleSchema: ordRes.sample && ordRes.sample.length > 0 ? buildSchemaTree(ordRes.sample) : null,
    receivableSampleSchema: recRes.sample && recRes.sample.length > 0 ? buildSchemaTree(recRes.sample) : null,
    distinctEnums: {
      inventory: invRes.items.length > 0 ? collectDistinctEnums(invRes.items) : null,
      order: ordRes.items.length > 0 ? collectDistinctEnums(ordRes.items) : null,
      receivable: recRes.items.length > 0 ? collectDistinctEnums(recRes.items) : null,
    },
  };

  return {
    winningInventoryEndpoint: invRes.winningEndpoint,
    winningOrderEndpoint: ordRes.winningEndpoint,
    winningReceivableEndpoint: recRes.winningEndpoint,
    inventoryItems: invRes.items,
    orderItems: ordRes.items,
    receivableItems: recRes.items,
    observedPaths: observed.allPaths,
    sessionExpired,
    rateLimited,
    diagnosticJson,
  };
}

/**
 * Tổng hợp Tổng tồn kho xe mới, phân theo Dòng xe (số lượng + màu sắc),
 * Danh sách Xe đang đặt, và tóm tắt Đối chiếu công nợ (receivable-reconciliations).
 */
function analyzeVehicleStock(
  { inventoryItems = [], orderItems = [], receivableItems = [] } = {},
  config = {},
  nowInput = new Date()
) {
  const now = toDateOrNull(nowInput) || new Date();
  const seenVins = new Set();

  const inStockList = [];
  const onOrderList = [];
  const reservedList = [];
  const excludedCount = { count: 0 };

  const pushNormalized = (item) => {
    if (!item) return;
    if (item.bucket === 'EXCLUDED') {
      excludedCount.count += item.quantity;
      return;
    }
    if (item.vin) {
      if (seenVins.has(item.vin)) return;
      seenVins.add(item.vin);
    }
    if (item.bucket === 'IN_STOCK') inStockList.push(item);
    else if (item.bucket === 'RESERVED') reservedList.push(item);
    else onOrderList.push(item);
  };

  for (const raw of inventoryItems || []) {
    const row = vehExtractRow(raw, 'inventory', now);
    if (row) pushNormalized(row);
  }

  for (const raw of orderItems || []) {
    const row = vehExtractRow(raw, 'order', now);
    if (row) pushNormalized(row);
  }

  // Xử lý dữ liệu Đối chiếu công nợ (receivable-reconciliations)
  const receivableList = [];
  let totalReceivableVnd = 0;
  let totalPaidVnd = 0;
  let totalOutstandingVnd = 0;

  for (const raw of receivableItems || []) {
    const row = vehExtractRow(raw, 'receivable', now);
    if (!row) continue;
    receivableList.push(row);
    totalReceivableVnd += row.amount || 0;
    totalPaidVnd += row.paidAmount || 0;
    totalOutstandingVnd += row.outstandingAmount || 0;

    // Nếu bản ghi đối chiếu có thông tin xe (VIN hoặc dòng xe) và chưa xuất hiện trong inventory/order -> đưa vào bảng tồn/đặt xe luôn!
    if (row.hasVehicleIdentity && row.bucket !== 'EXCLUDED') {
      pushNormalized(row);
    }
  }

  // Tổng hợp theo từng dòng xe
  const modelMap = new Map();
  const ensureModel = (modelName) => {
    const key = modelName || 'Chưa rõ dòng xe';
    if (!modelMap.has(key)) {
      modelMap.set(key, {
        model: key,
        inStock: 0,
        onOrder: 0,
        reserved: 0,
        total: 0,
        colorCounts: new Map(),
        sampleVins: [],
      });
    }
    return modelMap.get(key);
  };

  const addToModel = (item, field) => {
    const m = ensureModel(item.model);
    m[field] += item.quantity;
    m.total += item.quantity;
    if (item.color && item.color !== '--') {
      m.colorCounts.set(item.color, (m.colorCounts.get(item.color) || 0) + item.quantity);
    }
    if (item.vin && m.sampleVins.length < 5) {
      m.sampleVins.push(item.vin);
    }
  };

  for (const x of inStockList) addToModel(x, 'inStock');
  for (const x of onOrderList) addToModel(x, 'onOrder');
  for (const x of reservedList) addToModel(x, 'reserved');

  const byModel = [...modelMap.values()]
    .map((m) => {
      const colorsArr = [...m.colorCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([c, cnt]) => `${c} (${cnt})`);
      return {
        model: m.model,
        inStock: m.inStock,
        onOrder: m.onOrder,
        reserved: m.reserved,
        total: m.total,
        colorsText: colorsArr.join(', ') || '--',
        sampleVins: m.sampleVins,
      };
    })
    .sort((a, b) => b.total - a.total || a.model.localeCompare(b.model));

  const inStockCount = inStockList.reduce((s, x) => s + x.quantity, 0);
  const onOrderCount = onOrderList.reduce((s, x) => s + x.quantity, 0);
  const reservedCount = reservedList.reduce((s, x) => s + x.quantity, 0);
  const totalAll = inStockCount + onOrderCount + reservedCount;

  // Sắp xếp danh sách xe đang đặt theo ETA gần nhất trước
  onOrderList.sort((a, b) => {
    if (a.etaDate && b.etaDate) return a.etaDate.localeCompare(b.etaDate);
    if (a.etaDate) return -1;
    if (b.etaDate) return 1;
    return a.model.localeCompare(b.model);
  });

  // Sắp xếp xe sẵn kho theo số ngày tồn kho giảm dần (xe tồn lâu nổi lên trên)
  inStockList.sort((a, b) => (b.daysInStock ?? -1) - (a.daysInStock ?? -1) || a.model.localeCompare(b.model));

  const dealerName = config?.dealer?.name || 'XDV VinFast S42001';
  const dateStr = vehFmtDateShort(now);
  const zaloLines = [
    `BÁO CÁO TỒN KHO XE MỚI (${dealerName} - ${dateStr})`,
    `Tổng xe đang quản lý: ${totalAll} xe (Sẵn kho: ${inStockCount} | Đang đặt/chờ về: ${onOrderCount} | Giữ chỗ: ${reservedCount})`,
    '',
    '1. Chi tiết theo dòng xe:',
  ];
  if (byModel.length === 0) {
    zaloLines.push('Chưa đọc được dữ liệu xe mới từ DMS.');
  } else {
    byModel.forEach((m, idx) => {
      const parts = [];
      if (m.inStock > 0) parts.push(`sẵn kho ${m.inStock}`);
      if (m.onOrder > 0) parts.push(`đang đặt ${m.onOrder}`);
      if (m.reserved > 0) parts.push(`giữ chỗ ${m.reserved}`);
      const colorNote = m.colorsText && m.colorsText !== '--' ? ` [${m.colorsText}]` : '';
      zaloLines.push(`${idx + 1}. ${m.model}: ${m.total} xe (${parts.join(', ')})${colorNote}`);
    });
  }

  if (onOrderList.length > 0) {
    zaloLines.push('', `2. Xe đang đặt / chờ về (${onOrderCount} xe):`);
    onOrderList.slice(0, 12).forEach((o, idx) => {
      const code = o.orderNumber || o.vin || MISSING_DATA_LABEL;
      const eta = o.etaDate ? `, dự kiến về ${vehFmtDateShort(o.etaDate)}` : '';
      const qtyTxt = o.quantity > 1 ? ` x${o.quantity}` : '';
      zaloLines.push(`${idx + 1}. ${o.model}${qtyTxt} (${o.color}) - ${code}: ${o.statusLabel}${eta}`);
    });
    if (onOrderList.length > 12) {
      zaloLines.push(`... và ${onOrderList.length - 12} đơn/xe khác.`);
    }
  }

  if (receivableList.length > 0) {
    zaloLines.push(
      '',
      `3. Đối chiếu công nợ bán hàng: ${receivableList.length} dòng | Tổng công nợ: ${vehFmtVnd(totalReceivableVnd)} | Còn lại: ${vehFmtVnd(totalOutstandingVnd)}`
    );
  }

  const tsvRows = [
    ['Dòng xe', 'Sẵn tại kho', 'Đang đặt / Chờ về', 'Đã giữ chỗ', 'Tổng cộng', 'Phân bổ màu sắc'].join('\t'),
    ...byModel.map((m) => [m.model, m.inStock, m.onOrder, m.reserved, m.total, m.colorsText].join('\t')),
    ['TỔNG CỘNG', inStockCount, onOrderCount, reservedCount, totalAll, ''].join('\t'),
  ];

  return {
    analyzedAt: now.toISOString(),
    summary: {
      totalAll,
      inStockCount,
      onOrderCount,
      reservedCount,
      excludedCount: excludedCount.count,
      modelCount: byModel.length,
      receivableCount: receivableList.length,
      totalReceivableVnd,
      totalPaidVnd,
      totalOutstandingVnd,
    },
    byModel,
    inStockList,
    onOrderList,
    reservedList,
    receivableList,
    zaloMessage: zaloLines.join('\n'),
    tsvText: tsvRows.join('\n'),
  };
}

/**
 * Chuẩn bị dữ liệu 4 sheet để xuất Excel (SheetJS) khi người dùng bấm Xuất Excel.
 */
function buildVehicleStockExcelSheets(analysis) {
  if (!analysis) return [];
  const sheets = [];

  sheets.push({
    name: 'TongHop_DongXe',
    rows: (analysis.byModel || []).map((m, idx) => ({
      STT: idx + 1,
      'Dòng xe': m.model,
      'Sẵn tại kho': m.inStock,
      'Đang đặt / Chờ về': m.onOrder,
      'Đã giữ chỗ': m.reserved,
      'Tổng cộng': m.total,
      'Màu sắc': m.colorsText,
    })),
  });

  if ((analysis.onOrderList || []).length > 0) {
    sheets.push({
      name: 'Xe_DangDat',
      rows: analysis.onOrderList.map((o, idx) => ({
        STT: idx + 1,
        'Mã đơn / Hợp đồng': o.orderNumber || '--',
        'Dòng xe': o.model,
        'Màu ngoại thất': o.color,
        'Số lượng': o.quantity,
        VIN: o.vin || '--',
        'Trạng thái': o.statusLabel,
        'Ngày đặt': vehFmtDateShort(o.orderDate) || '--',
        'Dự kiến về (ETA)': vehFmtDateShort(o.etaDate) || '--',
        'Kho / Chi nhánh': o.warehouse || '--',
        'Giá trị (VNĐ)': o.amount ? Math.round(o.amount) : '',
      })),
    });
  }

  if ((analysis.inStockList || []).length > 0) {
    sheets.push({
      name: 'TonKho_SanGiao',
      rows: analysis.inStockList.map((v, idx) => ({
        STT: idx + 1,
        VIN: v.vin || '--',
        'Dòng xe': v.model,
        'Màu ngoại thất': v.color,
        'Nội thất': v.interiorColor || '--',
        'Số lượng': v.quantity,
        'Trạng thái': v.statusLabel,
        'Kho / Showroom': v.warehouse || '--',
        'Tồn kho (ngày)': v.daysInStock ?? '',
        'Giá trị (VNĐ)': v.amount ? Math.round(v.amount) : '',
      })),
    });
  }

  if ((analysis.receivableList || []).length > 0) {
    sheets.push({
      name: 'CongNo_DoiChieu',
      rows: analysis.receivableList.map((r, idx) => ({
        STT: idx + 1,
        'Mã chứng từ': r.orderNumber || r.id || '--',
        'Dòng xe': r.model,
        VIN: r.vin || '--',
        'Trạng thái': r.statusLabel,
        'Tổng tiền': r.amount ? Math.round(r.amount) : 0,
        'Đã thanh toán': r.paidAmount ? Math.round(r.paidAmount) : 0,
        'Còn phải thu/trả': r.outstandingAmount ? Math.round(r.outstandingAmount) : 0,
        'Ghi chú': r.note || '',
      })),
    });
  }

  return sheets;
}

// === src/report.js ===
/**
 * Report, DMS Return Comment, Zalo Messenger (gom theo họ tên đầy đủ CVDV),
 * TSV / Excel rows, Tổng quan & Bài học cấp 2.
 */


function formatVndShort(n) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '';
  return `${Math.round(Number(n)).toLocaleString('vi-VN')}đ`;
}

function formatDateVi(d) {
  if (!d) return '';
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatShortDateVi(d) {
  if (!d) return '';
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

/**
 * Làm mềm câu chữ kỹ thuật cho tự nhiên khi gửi Zalo nhắc CVDV (bỏ mũi tên, ngoặc mã rule kiểu robot).
 */
function humanizeZaloFix(rawText) {
  let s = String(rawText || '').trim();
  if (!s) return '';
  s = s
    .replace(/^\[Kinh nghiệm cấp 2\]\s*/i, '')
    .replace(/^\[Kiểm tra ảnh\/DTR\]\s*/i, '')
    .replace(/\s*\((?:WC|WT)-\d{2}\)\.?$/i, '')
    .replace(/\s*→\s*/g, ', ')
    .replace(/\s*–\s*/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  // Bỏ dấu chấm thừa cuối nếu đã có "nha"
  if (!/[.!?]$/.test(s)) s += '.';
  return s;
}

/**
 * Tạo câu comment trả về soạn sẵn để dán thẳng vào ô "Trả về" trên DMS.
 * Viết ngắn, đánh số, mỗi ý 1 việc cụ thể.
 */
function buildDmsReturnComment(evalResult) {
  const redItems = (evalResult.findings || []).filter((f) => f.severity === SEVERITY.RED);
  if (redItems.length === 0) return '';

  const seen = new Set();
  const uniqueActions = [];
  for (const f of redItems) {
    const text = String(f.commentItem || f.action || f.message || '').trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    uniqueActions.push(text);
  }

  return uniqueActions.map((txt, idx) => `${idx + 1}. ${txt}`).join(' ');
}

/**
 * Gom danh sách đề xuất cần sửa theo HỌ TÊN ĐẦY ĐỦ của CVDV (tuyệt đối không viết tắt).
 * Giọng nhắn Zalo tự nhiên, thân thiện kiểu quản lý xưởng nhắn nội bộ (không cứng kiểu AI).
 */
function groupMessagesByCvdv(evalResults, options = {}) {
  const includeNeedPhoto = Boolean(options.includeNeedPhoto);
  const grouped = new Map();

  for (const res of evalResults || []) {
    const isRed = res.verdict === VERDICT.NOT_OK;
    const isYellow = res.verdict === VERDICT.NEED_PHOTO;
    if (!isRed && !(includeNeedPhoto && isYellow)) continue;

    // Giữ nguyên họ tên đầy đủ CVDV, không bao giờ viết tắt (tránh nhầm 3 anh Phúc)
    const cvdvName = String(res.cvdvFullName || MISSING_DATA_LABEL).trim() || MISSING_DATA_LABEL;
    if (!grouped.has(cvdvName)) {
      grouped.set(cvdvName, []);
    }
    grouped.get(cvdvName).push(res);
  }

  const output = [];
  for (const [cvdvFullName, items] of grouped.entries()) {
    let earliestDeadline = null;
    for (const it of items) {
      const dl = it.deadline?.deadlineDate;
      if (dl && (!earliestDeadline || dl < earliestDeadline)) {
        earliestDeadline = dl;
      }
    }
    const dlShort = earliestDeadline ? formatShortDateVi(earliestDeadline) : '';
    const countPhrase = items.length === 1 ? 'hồ sơ này' : `${items.length} hồ sơ này`;
    const timePhrase = dlShort ? `trước ${dlShort}` : 'sớm';

    const lines = [];
    if (cvdvFullName === MISSING_DATA_LABEL) {
      lines.push(`Chưa rõ tên CVDV (check lại người tạo trên DMS), có ${countPhrase} cần sửa ${timePhrase} để a duyệt nha:`);
    } else {
      lines.push(`${cvdvFullName} ơi, check sửa dùm a ${countPhrase} ${timePhrase} để a duyệt lên cấp 2 nha:`);
    }

    items.forEach((it, itemIdx) => {
      const platePart = it.licensePlate && it.licensePlate !== MISSING_DATA_LABEL ? it.licensePlate : '';
      const woPart = it.workOrderNumber && it.workOrderNumber !== MISSING_DATA_LABEL ? `WO ${it.workOrderNumber}` : '';
      const metaInner = [platePart, woPart].filter(Boolean).join(' - ');
      const metaPart = metaInner ? ` (${metaInner})` : '';

      const redFindings = (it.findings || []).filter((f) => f.severity === SEVERITY.RED);
      const redFixes = [];
      const seenFix = new Set();
      const usedMemoryIds = new Set();

      for (const f of redFindings) {
        const clean = humanizeZaloFix(f.commentItem || f.action || f.message);
        if (!clean || seenFix.has(clean)) continue;
        seenFix.add(clean);
        // Nếu lỗi đỏ này trùng đúng loại lỗi từng bị cấp 2 trả về -> nối nhắc tự nhiên ngay cuối dòng (mỗi bài học nhắc 1 lần/hồ sơ)
        const matchedT2 = (it.tier2Reminders || []).find(
          (m) =>
            !usedMemoryIds.has(m.memoryId) &&
            Array.isArray(m.matchedRuleIds) &&
            m.matchedRuleIds.includes(String(f.ruleId || '').toUpperCase())
        );
        if (matchedT2 && !/cấp 2/i.test(clean)) {
          usedMemoryIds.add(matchedT2.memoryId);
          const ex = matchedT2.examples?.[0] ? ` như ca ${matchedT2.examples[0]}` : '';
          const base = clean.replace(/\.$/, '');
          redFixes.push(`${base}. Đợt trước cấp 2 từng trả về lỗi giống vầy${ex} đó.`);
        } else {
          redFixes.push(clean);
        }
      }

      // Nếu không có lỗi đỏ nhưng có lời nhắc giống cấp 2 trả về (hoặc bật gồm CẦN XEM ẢNH)
      const extraT2Notes = [];
      for (const m of it.tier2Reminders || []) {
        const alreadyCovered = redFindings.some(
          (f) => f.isTier2Memory || (Array.isArray(m.matchedRuleIds) && m.matchedRuleIds.includes(String(f.ruleId || '').toUpperCase()))
        );
        if (!alreadyCovered) {
          extraT2Notes.push(humanizeZaloFix(m.zaloHint || m.reminderText));
        }
      }

      const yellowFixes =
        redFixes.length === 0
          ? [
              ...extraT2Notes,
              ...(it.findings || [])
                .filter((f) => f.severity === SEVERITY.YELLOW && !f.isTier2Memory)
                .map((f) => humanizeZaloFix(f.action || f.message))
                .filter(Boolean),
            ]
          : extraT2Notes.slice(0, 1);

      const fixList = [...redFixes, ...yellowFixes].filter(Boolean).slice(0, 4);

      lines.push(`${itemIdx + 1}. ${it.code}${metaPart}:`);
      for (const txt of fixList) {
        lines.push(`   - ${txt}`);
      }
    });

    lines.push('Sửa xong báo lại a duyệt nha!');

    output.push({
      cvdvFullName,
      count: items.length,
      redCount: items.filter((i) => i.verdict === VERDICT.NOT_OK).length,
      yellowCount: items.filter((i) => i.verdict === VERDICT.NEED_PHOTO).length,
      earliestDeadline,
      items,
      zaloMessage: lines.join('\n'),
    });
  }

  output.sort((a, b) => b.redCount - a.redCount || b.count - a.count || a.cvdvFullName.localeCompare(b.cvdvFullName, 'vi'));
  return output;
}

/**
 * Chuẩn hóa từng dòng bảng chính theo đúng 14 cột ở mục 6.1.
 */
function buildReportRows(evalResults) {
  return (evalResults || []).map((res, idx) => {
    const issueFindings = (res.findings || []).filter(
      (f) => f.severity === SEVERITY.RED || f.severity === SEVERITY.YELLOW
    );
    const errorsText = issueFindings.map((f) => `[${f.ruleId}] ${f.message}`).join(' ; ');
    const fixText = issueFindings
      .map((f) => f.action)
      .filter(Boolean)
      .join(' ; ');
    const comment = buildDmsReturnComment(res);
    const remainingDays =
      res.deadline && res.deadline.remainingDays !== null && res.deadline.remainingDays !== undefined
        ? `${res.deadline.remainingDays} ngày`
        : '';

    return {
      stt: idx + 1,
      type: res.entityType,
      code: res.code,
      workOrderNumber: res.workOrderNumber,
      licensePlate: res.licensePlate,
      vin: res.vin,
      cvdvFullName: res.cvdvFullName,
      proposedAmount: res.proposedAmount !== null && res.proposedAmount !== undefined ? res.proposedAmount : '',
      expectedAmount: res.expectedAmount !== null && res.expectedAmount !== undefined ? res.expectedAmount : '',
      remainingDays,
      verdict: res.verdict,
      errorsText,
      fixText,
      returnComment: comment,
    };
  });
}

const TSV_HEADERS = [
  'STT',
  'Loại (WC/WT)',
  'Mã đề xuất',
  'Mã WO',
  'Biển số',
  'VIN',
  'CVDV (họ tên đầy đủ)',
  'Số tiền đề xuất',
  'Số tiền đúng theo app (WT)',
  'Hạn còn (ngày)',
  'Kết luận',
  'Lỗi phát hiện',
  'Cần chỉnh sửa gì',
  'Comment trả về soạn sẵn',
];

function sanitizeTsvCell(val) {
  return String(val ?? '')
    .replace(/\t/g, ' ')
    .replace(/\r?\n/g, ' | ');
}

/**
 * Xuất bảng dạng TSV để dán thẳng vào Excel / Zalo.
 */
function buildTsvTable(evalResults) {
  const rows = buildReportRows(evalResults);
  const lines = [TSV_HEADERS.join('\t')];
  for (const r of rows) {
    lines.push(
      [
        r.stt,
        r.type,
        r.code,
        r.workOrderNumber,
        r.licensePlate,
        r.vin,
        r.cvdvFullName,
        r.proposedAmount !== '' ? formatVndShort(r.proposedAmount) : '',
        r.expectedAmount !== '' ? formatVndShort(r.expectedAmount) : '',
        r.remainingDays,
        r.verdict,
        r.errorsText,
        r.fixText,
        r.returnComment,
      ]
        .map(sanitizeTsvCell)
        .join('\t')
    );
  }
  return lines.join('\n');
}

/**
 * WC-01: Xuất bảng riêng cho các WC ≥ 5.000.000đ ("Thẩm định – VF duyệt").
 */
function buildOver5mTable(wcResults) {
  return (wcResults || [])
    .filter((r) => r.entityType === 'WC' && r.authority?.requiresVfApproval === true)
    .map((r) => ({
      woAndWc: `${r.workOrderNumber} / ${r.code}`,
      cvdvFullName: r.cvdvFullName,
      amount: r.proposedAmount,
      verdict: r.verdict,
      issuesToVerify:
        (r.findings || [])
          .filter((f) => f.severity === SEVERITY.RED || f.severity === SEVERITY.YELLOW)
          .map((f) => `[${f.ruleId}] ${f.action || f.message}`)
          .join('; ') || 'Đối chiếu ảnh & STP trước khi gửi VF duyệt',
    }));
}

/**
 * Mục 3: Quét lịch sử trả về / từ chối cấp 2 (VF / BHTC / hậu kiểm) hoặc bị khóa,
 * gom comment theo từ khóa và đánh dấu "Lỗi mới – cần bổ sung rule" nếu chưa khớp nhóm nào.
 */
function analyzeTier2Lessons(normalizedRecords, config = {}) {
  return extractTier2ReturnEvents(normalizedRecords, config);
}

/**
 * Mục 6.4: Tổng hợp thống kê cho Tab Tổng quan.
 */
function buildOverviewStats(wcResults = [], wtResults = []) {
  const all = [...wcResults, ...wtResults];
  const countByVerdict = (list) => ({
    total: list.length,
    ok: list.filter((r) => r.verdict === VERDICT.OK).length,
    notOk: list.filter((r) => r.verdict === VERDICT.NOT_OK).length,
    needPhoto: list.filter((r) => r.verdict === VERDICT.NEED_PHOTO).length,
  });

  const urgentDeadlines = all.filter((r) => r.deadline && (r.deadline.isExpired || r.deadline.isUrgent));

  const ruleFreq = new Map();
  const cvdvErrorFreq = new Map();

  for (const r of all) {
    const reds = (r.findings || []).filter((f) => f.severity === SEVERITY.RED);
    if (reds.length > 0) {
      const name = r.cvdvFullName || MISSING_DATA_LABEL;
      cvdvErrorFreq.set(name, (cvdvErrorFreq.get(name) || 0) + 1);
    }
    for (const f of reds) {
      ruleFreq.set(f.ruleId, (ruleFreq.get(f.ruleId) || 0) + 1);
    }
  }

  const topRules = Array.from(ruleFreq.entries())
    .map(([ruleId, count]) => ({ ruleId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const topCvdvs = Array.from(cvdvErrorFreq.entries())
    .map(([cvdvFullName, count]) => ({ cvdvFullName, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    wc: countByVerdict(wcResults),
    wt: countByVerdict(wtResults),
    urgentCount: urgentDeadlines.length,
    urgentItems: urgentDeadlines,
    topRules,
    topCvdvs,
  };
}

// === src/sync.js ===
/**
 * Đồng bộ kết quả kiểm tra cấp 1 từ máy tính ở xưởng (đang mở DMS) sang App Điện thoại (PWA)
 * thông qua Private GitHub Gist (chỉ đọc/ghi lên Gist riêng của người dùng, TUYỆT ĐỐI không ghi lên DMS).
 *
 * Nguyên tắc bảo mật:
 * - Gist tạo ở chế độ public: false (Secret Gist).
 * - Không bao giờ đồng bộ mật khẩu, cookie, SĐT, CCCD hay tên khách hàng.
 * - Chỉ đồng bộ kết quả check cấp 1: mã WC/WT, WO, biển số, họ tên đầy đủ CVDV, kết luận, lỗi cần sửa,
 *   Comment trả về DMS và bản tin nhắn Zalo soạn sẵn để người duyệt copy gửi trên điện thoại.
 */
const SYNC_FILENAME = 's42001-duyet-cap-1-live.json';

function stripRawFindings(findings) {
  return (findings || [])
    .filter((f) => f.severity === SEVERITY.RED || f.severity === SEVERITY.YELLOW)
    .map((f) => ({
      ruleId: f.ruleId,
      severity: f.severity,
      message: f.message,
      action: f.action || '',
    }));
}

/**
 * Tạo gói snapshot gọn nhẹ, không chứa PII khách hàng để hiển thị tức thì trên điện thoại.
 */
function buildMobileSyncPayload(scanResult, options = {}) {
  const wcResults = scanResult?.wcResults || [];
  const wtResults = scanResult?.wtResults || [];
  const all = [...wcResults, ...wtResults];
  const includeNeedPhoto = Boolean(options.includeNeedPhoto);

  const stats = buildOverviewStats(wcResults, wtResults);
  const zaloGroups = groupMessagesByCvdv(all, { includeNeedPhoto }).map((g) => ({
    cvdvFullName: g.cvdvFullName,
    count: g.count,
    redCount: g.redCount,
    yellowCount: g.yellowCount,
    zaloMessage: g.zaloMessage,
  }));

  const mapItem = (r) => ({
    entityType: r.entityType,
    code: r.code,
    workOrderNumber: r.workOrderNumber,
    licensePlate: r.licensePlate,
    vin: r.vin,
    cvdvFullName: r.cvdvFullName,
    proposedAmount: r.proposedAmount,
    expectedAmount: r.expectedAmount,
    authorityLabel: r.authority?.label || null,
    remainingDays: r.deadline?.remainingDays ?? null,
    gmapsUrl: r.gmapsUrl || null,
    kmDms: r.record?.kmDms ?? null,
    manualGmapsKm: r.manualGmapsKm ?? null,
    rsaCode: r.record?.rsaCode || null,
    verdict: r.verdict,
    issues: stripRawFindings(r.findings),
    returnComment: buildDmsReturnComment(r),
    attachmentCount: (r.record?.attachments || []).length,
  });

  const effectiveWoOps = options.woOps || scanResult?.opsControl?.woOps || null;
  const effectiveReturned = options.returnedWatch || scanResult?.opsControl?.returnedWatch || null;
  const effectiveParts = options.partsAudit || null;
  const effectiveRev = options.dailyRevenue || null;
  const effectiveVeh = options.vehicleStock || null;

  const woMissingWc = (effectiveWoOps?.missingWcAlerts || []).map((m) => ({
    workOrderNumber: m.workOrderNumber,
    licensePlate: m.licensePlate,
    vin: m.vin,
    cvdvFullName: m.cvdvFullName,
    settledLabel: m.settledLabel || 'Đã quyết toán',
    settledAt: m.settledAt || m.completedAt || null,
    daysSinceCompleted: m.daysSinceCompleted ?? 0,
    remainingDays: m.remainingDays ?? 0,
    wCount: m.wCount || 0,
    wSummary: m.wSummary || m.warrantyLabel || '',
    wTotalAmount: m.wTotalAmount || 0,
    wcUploadStatus: m.wcUploadStatus || 'NO_WC',
    draftWcNumber: m.draftWcNumber || null,
    isOverdue: Boolean(m.isOverdue || (m.remainingDays != null && m.remainingDays < 0)),
  }));

  const returnedWatch = (effectiveReturned?.items || []).map((x) => ({
    entityType: x.entityType,
    code: x.code,
    workOrderNumber: x.workOrderNumber || '',
    licensePlate: x.licensePlate || '',
    cvdvFullName: x.cvdvFullName,
    remainingDays: x.remainingDays ?? null,
    returnCount: x.returnCount || 1,
    isLocked: Boolean(x.isLocked),
    reason: x.reason || '',
  }));

  const partsItems = (effectiveParts?.items || []).slice(0, 100).map((p) => ({
    orderNumber: p.orderNumber || '',
    orderType: p.orderType || 'STOCK',
    plate: p.licensePlate || '—',
    workOrderNumber: p.workOrderNumber || '—',
    cvdvFullName: p.cvdvFullName || '—',
    partSummary: p.summary || p.partSummary || '',
    statusLabel: p.statusLabel || '',
    etaDate: p.etaDate || null,
    severity: p.severity || 'GREEN',
  }));

  let dailyRevenue = null;
  if (effectiveRev) {
    const cvdvMap = {};
    for (const c of effectiveRev.cvdvRows || []) {
      if (c.key) cvdvMap[c.key] = { day: c.day || 0, mtd: c.mtd || 0 };
    }
    dailyRevenue = {
      reportDate: effectiveRev.reportDate || new Date().toISOString().slice(0, 10),
      day: effectiveRev.day || {},
      mtd: effectiveRev.mtd || {},
      cvdv: cvdvMap,
    };
  }

  const vehicleStock = effectiveVeh
    ? {
        summary: effectiveVeh.summary || null,
        byModel: effectiveVeh.byModel || [],
        inStockList: (effectiveVeh.inStockList || []).slice(0, 200),
        onOrderList: (effectiveVeh.onOrderList || []).slice(0, 200),
        reservedList: (effectiveVeh.reservedList || []).slice(0, 100),
        receivableList: (effectiveVeh.receivableList || []).slice(0, 100),
      }
    : null;

  return {
    schemaVersion: 2,
    dealerCode: 'S42001',
    syncedAt: new Date().toISOString(),
    scannedAt: scanResult?.scannedAt || new Date().toISOString(),
    mode: scanResult?.mode || 'pending_l1',
    stats: {
      wc: stats.wc,
      wt: stats.wt,
      urgentCount: stats.urgentCount,
      topRules: stats.topRules.slice(0, 5),
      topCvdvs: stats.topCvdvs.slice(0, 5),
    },
    zaloGroups,
    wcItems: wcResults.map(mapItem),
    wtItems: wtResults.map(mapItem),
    woMissingWc,
    returnedWatch,
    partsItems,
    dailyRevenue,
    vehicleStock,
  };
}

/**
 * Đẩy snapshot kết quả lên Secret GitHub Gist của người dùng.
 * Nếu chưa có gistId thì tự tạo 1 Secret Gist mới và trả về gistId đó.
 */
async function pushSnapshotToGist({
  token,
  gistId = '',
  payload,
  fetchFn = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null,
}) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) throw new Error('Chưa nhập GitHub Token (quyền gist).');
  if (!fetchFn) throw new Error('Thiếu hàm fetch().');

  const cleanId = String(gistId || '').trim();
  const isUpdate = Boolean(cleanId);
  const url = isUpdate
    ? `https://api.github.com/gists/${encodeURIComponent(cleanId)}`
    : 'https://api.github.com/gists';

  const body = {
    description: 'S42001 Trợ lý duyệt cấp 1 – Live sync (Private, no PII)',
    files: {
      [SYNC_FILENAME]: {
        content: JSON.stringify(payload, null, 2),
      },
    },
  };
  if (!isUpdate) body.public = false;

  const res = await fetchFn(url, {
    method: isUpdate ? 'PATCH' : 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cleanToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Đồng bộ Gist thất bại (HTTP ${res.status})${txt ? `: ${txt.slice(0, 140)}` : ''}`);
  }

  const data = await res.json();
  return {
    gistId: data.id,
    updatedAt: data.updated_at || new Date().toISOString(),
  };
}

/**
 * Đọc snapshot mới nhất từ Secret GitHub Gist về App Điện thoại.
 */
async function pullSnapshotFromGist({
  token,
  gistId,
  fetchFn = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null,
}) {
  const cleanToken = String(token || '').trim();
  const cleanId = String(gistId || '').trim();
  if (!cleanToken || !cleanId) {
    throw new Error('Cần nhập đủ Gist ID và GitHub Token (quyền gist).');
  }
  if (!fetchFn) throw new Error('Thiếu hàm fetch().');

  const res = await fetchFn(`https://api.github.com/gists/${encodeURIComponent(cleanId)}`, {
    method: 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cleanToken}`,
    },
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Không tải được dữ liệu đồng bộ (HTTP ${res.status})${txt ? `: ${txt.slice(0, 140)}` : ''}`);
  }

  const data = await res.json();
  const file = data?.files?.[SYNC_FILENAME] || Object.values(data?.files || {})[0];
  if (!file || !file.content) {
    throw new Error('Gist không chứa file dữ liệu đồng bộ hợp lệ.');
  }

  return JSON.parse(file.content);
}

// === src/scanner.js ===
/**
 * Bộ quét tự động dữ liệu DMS (CHỈ ĐỌC – GET ONLY).
 *
 * Chức năng:
 * 1. Quét toàn bộ danh sách WC (warranty/claims) và WT (warranty/towings) có phân trang đầy đủ.
 * 2. Lọc các đề xuất đang CHỜ DUYỆT CẤP 1 (hoặc chế độ thử nghiệm 5 WC + 5 WT gần nhất theo mục 7).
 * 3. Làm giàu thông tin chi tiết: detail WC/WT, WO liên kết, Asset theo VIN, BCKT, và kiểm tra WCS (WC-15)
 *    với giới hạn tối đa 5 request song song + cache theo phiên để tránh gọi lặp.
 * 4. Chạy Rule Engine (WC-01..15, WT-01..12) và trả ra kết quả chuẩn để render UI / sinh tin nhắn Zalo.
 */












function getRecordId(raw) {
  return pickFirst(raw, ['id', '_id', 'claimId', 'towingId', 'workOrderId', 'submissionId']);
}

/**
 * Quét & đánh giá tự động toàn bộ WC + WT đang chờ duyệt cấp 1 trên DMS.
 */
async function scanLevel1Queue(options = {}) {
  const config = options.config || {};
  const client = options.client || createDmsClient({
    baseUrl: config?.api?.baseUrl,
    pageLimit: config?.api?.pageLimit || 50,
    maxConcurrency: config?.api?.maxConcurrency || 5,
    fetchFn: options.fetchFn,
  });

  const mode = options.mode || 'pending_l1'; // 'pending_l1' | 'recent_5'
  const userInputs = options.userInputs || {}; // { gmapsKmByCode: {}, checkedPhotosByCode: {}, a1: number|null }
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};

  const errors = [];
  const woCache = new Map();
  const assetCache = new Map();
  const techReportCache = new Map();

  // 1. Lấy toàn bộ danh sách WC & WT (phân trang đến hết)
  onProgress('Đang tải danh sách Đề xuất bảo hành (WC)...');
  let rawWcList = [];
  try {
    const wcPages = await client.getAllWarrantyClaims({}, {
      maxPages: mode === 'recent_5' ? 2 : Infinity,
      onProgress: ({ page, totalCollected }) => onProgress(`WC: đã đọc trang ${page} (${totalCollected} bản ghi)...`),
    });
    rawWcList = wcPages.items || [];
  } catch (err) {
    errors.push({ scope: 'WC_LIST', message: err.message, status: err.status || null });
  }

  onProgress('Đang tải danh sách Đề xuất cứu hộ (WT)...');
  let rawWtList = [];
  try {
    const wtPages = await client.getAllTowings({}, {
      maxPages: mode === 'recent_5' ? 2 : Infinity,
      onProgress: ({ page, totalCollected }) => onProgress(`WT: đã đọc trang ${page} (${totalCollected} bản ghi)...`),
    });
    rawWtList = wtPages.items || [];
  } catch (err) {
    errors.push({ scope: 'WT_LIST', message: err.message, status: err.status || null });
  }

  // 2. Lấy bảng kê WCS gần đây để kiểm tra WC-15 (tái sử dụng cho phân hệ Kế toán)
  const wcToWcsMap = new Map();
  let rawWcsList = [];
  try {
    onProgress('Đang kiểm tra bảng kê WCS (WC-15)...');
    const wcsPage = await client.getClaimSubmissionsPage({ page: 1, limit: 30 });
    const wcsList = extractList(wcsPage).items || [];
    rawWcsList = wcsList;
    const activeWcs = wcsList.slice(0, 10);
    await client.mapWithConcurrency(activeWcs, async (wcs) => {
      const wcsId = getRecordId(wcs);
      const wcsNumber = pickFirst(wcs, ['submissionNumber', 'code', 'number', 'wcsNumber']) || String(wcsId || '');
      if (!wcsId) return;
      try {
        const rawDetail = await client.getClaimSubmissionDetail(wcsId);
        const detail = unwrapDetail(rawDetail).record || {};
        const claims = pickFirst(detail, ['lines', 'warrantyClaims', 'claims', 'claimItems', 'items', 'claimIds']) || [];
        if (Array.isArray(claims)) {
          for (const c of claims) {
            const cId = typeof c === 'object' ? (c.warrantyClaimId || getRecordId(c)) : c;
            const cCode = typeof c === 'object' ? pickFirst(c, ['warrantyClaimNumber', 'claimNumber', 'code', 'number']) : null;
            if (cId) wcToWcsMap.set(String(cId), wcsNumber);
            if (cCode) wcToWcsMap.set(String(cCode), wcsNumber);
          }
        }
      } catch (_) {
        // Bỏ qua nếu không đọc được detail của 1 WCS
      }
    });
  } catch (err) {
    errors.push({ scope: 'WCS_LIST', message: err.message, status: err.status || null });
  }

  // 3. Lọc mục tiêu cần check (Chờ duyệt cấp 1 hoặc 5 mẫu gần nhất)
  const targetWcs = mode === 'recent_5' ? rawWcList.slice(0, 5) : rawWcList.filter(isPendingLevel1);
  const targetWts = mode === 'recent_5' ? rawWtList.slice(0, 5) : rawWtList.filter(isPendingLevel1);

  // Chuẩn hóa sơ bộ danh sách lịch sử WC để check trùng lặp 90 ngày (WC-12)
  const historicalWcs = rawWcList.map((r) => normalizeWcRecord(r));

  async function fetchWoSafe(woId, woNumber) {
    const cacheKey = woId ? `id:${woId}` : woNumber ? `no:${woNumber}` : null;
    if (!cacheKey) return null;
    if (woCache.has(cacheKey)) return woCache.get(cacheKey);
    try {
      let wo = null;
      if (woId) {
        wo = unwrapDetail(await client.getWorkOrderDetail(woId)).record;
      } else if (woNumber) {
        const list = extractList(await client.getWorkOrders({ search: woNumber, limit: 5 })).items;
        wo = list.find((x) => x.workOrderNumber === woNumber) || list[0] || null;
      }
      woCache.set(cacheKey, wo);
      return wo;
    } catch (_) {
      woCache.set(cacheKey, null);
      return null;
    }
  }

  async function fetchAssetSafe(vin) {
    if (!vin || vin.length < 10) return null;
    const key = String(vin).toUpperCase();
    if (assetCache.has(key)) return assetCache.get(key);
    try {
      const res = await client.getAssetsByVin(key);
      const list = extractList(res).items;
      const asset = list.find((a) => String(a.vinNumber || a.vin || '').toUpperCase() === key) || list[0] || null;
      assetCache.set(key, asset);
      return asset;
    } catch (_) {
      assetCache.set(key, null);
      return null;
    }
  }

  async function fetchTechReportSafe(reportId) {
    if (!reportId) return null;
    const key = String(reportId);
    if (techReportCache.has(key)) return techReportCache.get(key);
    try {
      const tr = unwrapDetail(await client.getTechnicianReportDetail(key)).record;
      techReportCache.set(key, tr);
      return tr;
    } catch (_) {
      techReportCache.set(key, null);
      return null;
    }
  }

  // 3b. Tự động học ngầm từ các ca bị Cấp 2 trả về gần đây (tận dụng luôn danh sách WC/WT vừa tải, không phải quét lại từ đầu)
  let activeMemories = Array.isArray(userInputs.tier2Memories) ? userInputs.tier2Memories : [];
  let tier2AutoScan = null;
  if (mode === 'pending_l1' && userInputs.shouldAutoRefreshTier2) {
    try {
      const cutoff = new Date();
      cutoff.setMonth(cutoff.getMonth() - Number(config?.tier2Lessons?.defaultScanMonths || 6));
      const t2WcCands = rawWcList.filter((r) => isWcTier2Candidate(r, cutoff)).slice(0, 15);
      const t2WtCands = rawWtList.filter((r) => isWtTier2Candidate(r, cutoff)).slice(0, 15);
      if (t2WcCands.length > 0 || t2WtCands.length > 0) {
        onProgress(`Đang tự cập nhật kinh nghiệm Cấp 2 trả về (${t2WcCands.length} WC, ${t2WtCands.length} WT)...`);
        const [t2WcDetails, t2WtDetails] = await Promise.all([
          client.mapWithConcurrency(t2WcCands, async (item) => {
            const id = getRecordId(item);
            try {
              const raw = id ? unwrapDetail(await client.getWarrantyClaimDetail(id)).record || item : item;
              return normalizeWcRecord(raw);
            } catch (_) {
              return normalizeWcRecord(item);
            }
          }),
          client.mapWithConcurrency(t2WtCands, async (item) => {
            const id = getRecordId(item);
            try {
              const raw = id ? unwrapDetail(await client.getTowingDetail(id)).record || item : item;
              return normalizeWtRecord(raw, { listItem: item });
            } catch (_) {
              return normalizeWtRecord(item, { listItem: item });
            }
          }),
        ]);
        tier2AutoScan = extractTier2ReturnEvents([...t2WcDetails, ...t2WtDetails], config);
        tier2AutoScan.months = Number(config?.tier2Lessons?.defaultScanMonths || 6);
        const learned = learnMemoriesFromTier2Events(tier2AutoScan.events || [], activeMemories, config);
        activeMemories = learned.memories;
      }
    } catch (_) {
      // Không để lỗi phụ cản trở việc quét chờ duyệt cấp 1
    }
  }

  // 4. Tải chi tiết & chấm điểm WC
  onProgress(`Đang kiểm tra ${targetWcs.length} đề xuất WC...`);
  const wcResults = await client.mapWithConcurrency(targetWcs, async (item, idx) => {
    const id = getRecordId(item);
    let rawDetail = item;
    if (id) {
      try {
        rawDetail = unwrapDetail(await client.getWarrantyClaimDetail(id)).record || item;
      } catch (err) {
        errors.push({ scope: `WC_DETAIL:${id}`, message: err.message, status: err.status || null });
      }
    }

    const woId = pickFirst(rawDetail, ['workOrderId', 'woId', 'workOrder.id', 'work_order_id']);
    const woNumber = pickFirst(rawDetail, ['workOrderNumber', 'woNumber', 'workOrder.workOrderNumber']);
    // Key thật từ Bước 0: dealerTechnicianReportId & detailTechnicalReport.id
    const techReportId = pickFirst(rawDetail, [
      'dealerTechnicianReportId',
      'detailTechnicalReport.id',
      'detailTechnicianReportId',
      'technicianReportId',
      'techReportId',
      'bcktId',
    ]);
    const rawVin = pickFirst(rawDetail, ['vin', 'vehicleVin', 'asset.vin', 'vehicle.vin']);

    const [wo, techReport] = await Promise.all([
      fetchWoSafe(woId, woNumber),
      fetchTechReportSafe(techReportId),
    ]);
    const vin = rawVin || pickFirst(wo, ['vin']);
    const asset = await fetchAssetSafe(vin);

    const code = pickFirst(rawDetail, ['warrantyClaimNumber', 'claimNumber', 'code', 'number']);
    const wcsCode =
      pickFirst(rawDetail, ['linkedWcsNumber']) ||
      (id && wcToWcsMap.get(String(id))) ||
      (code && wcToWcsMap.get(String(code))) ||
      null;

    const normalized = normalizeWcRecord(rawDetail, { workOrder: wo, asset, technicianReport: techReport, wcsCode });
    // Bổ sung ảnh/video quét sâu từ cả WC & DTR để WC-07/WC-08 không bỏ sót ô upload riêng
    const deepMedia = [
      ...extractMediaItems(techReport, 'DTR'),
      ...extractMediaItems(rawDetail, 'WC'),
    ];
    if (deepMedia.length > normalized.attachments.length) {
      normalized.attachments = deepMedia.map((m) => ({
        name: m.name,
        docType: m.docType || '',
        category: `${m.source} ${m.section}`,
        mimeType: m.mimeType,
        fileId: m.fileId || null,
        url: m.url,
      }));
    }

    onProgress(`WC (${idx + 1}/${targetWcs.length}): đã chấm ${normalized.code}`);
    const evaluated = evaluateWcClaim(normalized, { historicalWcs, now: options.now || new Date() }, config);
    const manualMedia = userInputs.mediaDefectsByCode ? userInputs.mediaDefectsByCode[normalized.code] : null;
    const withMedia = manualMedia ? applyManualMediaDefects(evaluated, manualMedia) : evaluated;
    return activeMemories.length > 0
      ? applyTier2MemoryReminders(withMedia, activeMemories)
      : withMedia;
  });

  // 5. Tải chi tiết & chấm điểm WT
  onProgress(`Đang kiểm tra ${targetWts.length} đề xuất WT...`);
  const wtResults = await client.mapWithConcurrency(targetWts, async (item, idx) => {
    const id = getRecordId(item);
    let rawDetail = item;
    if (id) {
      try {
        rawDetail = unwrapDetail(await client.getTowingDetail(id)).record || item;
      } catch (err) {
        errors.push({ scope: `WT_DETAIL:${id}`, message: err.message, status: err.status || null });
      }
    }

    const woId = pickFirst(rawDetail, ['workOrderId', 'woId', 'workOrder.id', 'work_order_id']);
    const woNumber = pickFirst(rawDetail, ['workOrderNumber', 'woNumber', 'workOrder.workOrderNumber']);
    const rawVin = pickFirst(rawDetail, ['vin', 'vehicleVin', 'asset.vin', 'vehicle.vin']);

    const wo = await fetchWoSafe(woId, woNumber);
    const vin = rawVin || pickFirst(wo, ['vin']);
    const asset = await fetchAssetSafe(vin);

    const normalized = normalizeWtRecord(rawDetail, { workOrder: wo, asset, listItem: item });
    const deepMedia = extractMediaItems(rawDetail, 'WT');
    if (deepMedia.length > normalized.attachments.length) {
      normalized.attachments = deepMedia.map((m) => ({
        name: m.name,
        docType: m.docType || '',
        category: m.section,
        mimeType: m.mimeType,
        fileId: m.fileId || null,
        url: m.url,
      }));
    }

    const gmapsKm = userInputs.gmapsKmByCode ? userInputs.gmapsKmByCode[normalized.code] : null;
    const checkedPhotoIds = userInputs.checkedPhotosByCode ? userInputs.checkedPhotosByCode[normalized.code] : [];

    onProgress(`WT (${idx + 1}/${targetWts.length}): đã chấm ${normalized.code}`);
    const evaluated = evaluateWtClaim(
      normalized,
      {
        gmapsKm,
        checkedPhotoIds,
        a1: userInputs.a1,
      },
      config
    );
    const manualMedia = userInputs.mediaDefectsByCode ? userInputs.mediaDefectsByCode[normalized.code] : null;
    const withMedia = manualMedia ? applyManualMediaDefects(evaluated, manualMedia) : evaluated;
    return activeMemories.length > 0
      ? applyTier2MemoryReminders(withMedia, activeMemories)
      : withMedia;
  });

  // 5. Quét thêm danh sách WO gần đây & chạy bộ kiểm soát vận hành DMS (Giai đoạn 1 & 3)
  let rawWoList = [];
  if (mode === 'pending_l1' && typeof client.getAllWorkOrders === 'function') {
    try {
      const woMaxPages = Number(config?.opsControl?.woScanMaxPages || 4);
      onProgress(`Đang quét lệnh sửa chữa (WO) để săn sót WC & xe nằm xưởng...`);
      const woPages = await client.getAllWorkOrders({}, { maxPages: woMaxPages });
      rawWoList = woPages.items || [];
    } catch (err) {
      errors.push({ scope: 'WO_LIST', message: err.message, status: err.status || null });
    }
  }

  const returnedWatch = analyzeReturnedWatchlist(rawWcList, rawWtList, config);
  const woOps = analyzeWorkOrdersOps(rawWoList, rawWcList, config);
  const unbilled = analyzeUnbilledApproved(rawWcList, rawWtList);
  const retentionParts = analyzeRetentionParts(rawWcList, config);
  const cvdvKpi = buildCvdvKpiBoard({
    rawWcList,
    rawWtList,
    wcResults,
    wtResults,
    tier2Events: tier2AutoScan?.events || userInputs.tier2Events || [],
    missingWcAlerts: woOps.missingWcAlerts,
    config,
  });
  const morningBriefing = buildMorningBriefing({
    wcResults,
    wtResults,
    returnedWatch,
    woOps,
    unbilled,
    partsAudit: userInputs.partsAudit || null,
  });

  onProgress(`Hoàn tất! Tìm thấy ${wcResults.length} WC và ${wtResults.length} WT.`);

  return {
    scannedAt: new Date().toISOString(),
    mode,
    totalRawWc: rawWcList.length,
    totalRawWt: rawWtList.length,
    totalRawWo: rawWoList.length,
    rawWcList,
    rawWoList,
    rawWcsList,
    wcResults,
    wtResults,
    opsControl: {
      returnedWatch,
      woOps,
      unbilled,
      retentionParts,
      cvdvKpi,
      morningBriefing,
    },
    tier2AutoScan,
    updatedTier2Memories: tier2AutoScan ? activeMemories : null,
    errors,
  };
}

/**
 * Giai đoạn 2: Dò API & Quét kiểm soát Đặt hàng Phụ tùng (Đơn thường – VOR – Urgent VOR – Tồn kho).
 */
async function scanPartsOrders(options = {}) {
  const config = options.config || {};
  const client = options.client || createDmsClient({
    baseUrl: config?.api?.baseUrl,
    pageLimit: config?.api?.pageLimit || 50,
    maxConcurrency: config?.api?.maxConcurrency || 5,
    fetchFn: options.fetchFn,
  });
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};

  const discovery = await discoverPartsApi({
    client,
    config,
    customOrderEndpoint: options.customOrderEndpoint,
    customInventoryEndpoint: options.customInventoryEndpoint,
    onProgress,
  });

  let allOrders = discovery.orderItems || [];
  if (discovery.winningOrderEndpoint && !discovery.sessionExpired) {
    try {
      onProgress(`Đang tải đơn đặt hàng phụ tùng từ ${discovery.winningOrderEndpoint}...`);
      const pages = await client.getAllPages(discovery.winningOrderEndpoint, {}, { maxPages: 4, limit: 50 });
      if ((pages.items || []).length > 0) allOrders = pages.items;
    } catch (_) {
      // Giữ lại danh sách trang đầu từ bước dò
    }
  }

  let allInventory = discovery.inventoryItems || [];
  if (discovery.winningInventoryEndpoint && !discovery.sessionExpired) {
    try {
      onProgress(`Đang đọc tồn kho phụ tùng từ ${discovery.winningInventoryEndpoint}...`);
      const invPages = await client.getAllPages(discovery.winningInventoryEndpoint, {}, { maxPages: 4, limit: 50 });
      if ((invPages.items || []).length > 0) allInventory = invPages.items;
    } catch (_) {
      // Giữ lại danh sách trang đầu từ bước dò
    }
  }

  let rawWoList = Array.isArray(options.rawWoList) ? options.rawWoList : [];
  if (rawWoList.length === 0 && typeof client.getAllWorkOrders === 'function' && !discovery.sessionExpired) {
    try {
      const woPages = await client.getAllWorkOrders({}, { maxPages: 3 });
      rawWoList = woPages.items || [];
    } catch (_) {
      rawWoList = [];
    }
  }

  const audit =
    allOrders.length > 0
      ? evaluatePartOrders(allOrders, { rawWoList, rawInventoryList: allInventory }, config)
      : null;

  return {
    discovery,
    audit,
    rawOrders: allOrders,
    rawOrderCount: allOrders.length,
    rawInventoryCount: allInventory.length,
  };
}

/**
 * Báo cáo Doanh thu Dịch vụ Phụ tùng Hàng ngày (CHỈ ĐỌC GET-only từ work-orders).
 * Tự phân trang toàn bộ WO trong tháng, làm giàu chi tiết (work-orders/{id}) khi danh sách chưa tách dòng PT/CLĐ,
 * và trả ra cả danh sách WO đã làm giàu để đổi ngày / bật tắt VAT tức thì không cần tải lại.
 */
async function scanDailyRevenueData(options = {}) {
  const config = options.config || {};
  const pageLimit = Number(config?.api?.pageLimit || 50);
  const isMockFetch = typeof options.fetchFn === 'function' || Boolean(options.client);
  const client = options.client || createDmsClient({
    baseUrl: config?.api?.baseUrl,
    pageLimit,
    maxConcurrency: 2,
    fetchFn: options.fetchFn,
  });
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const reportDate = options.reportDate || new Date().toISOString().slice(0, 10);
  const mMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reportDate);
  const monthStart = mMatch
    ? new Date(Number(mMatch[1]), Number(mMatch[2]) - 1, 1)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  // Lùi thêm 5 ngày phòng trường hợp WO mở cuối tháng trước nhưng quyết toán trong tháng này
  const safeCutoff = new Date(monthStart.getTime() - 5 * 24 * 60 * 60 * 1000);
  const maxPages = Number(options.maxPages || config?.revenueReport?.woScanMaxPages || 16);

  // Tận dụng lại danh sách WO đã tải ở lần Quét toàn xưởng để tránh gọi trùng trang 1..4 gây HTTP 429
  const cachedWos = Array.isArray(options.cachedWoList) ? options.cachedWoList : [];
  const rawWoList = [...cachedWos];
  const seenWoIds = new Set(rawWoList.map((w) => String(getRecordId(w) || w.workOrderNumber || '')).filter(Boolean));
  const startPage = cachedWos.length >= pageLimit ? Math.floor(cachedWos.length / pageLimit) + 1 : 1;

  // Kiểm tra xem cache đã đủ phủ qua đầu tháng chưa
  let cacheAlreadyCoversMonth = false;
  if (cachedWos.length >= pageLimit) {
    const tail = cachedWos.slice(-pageLimit);
    const tailHasRecent = tail.some((wo) => {
      const dt = toDateOrNull(pickFirst(wo, ['invoicedDate', 'serviceEndTime', 'updatedAt', 'createdAt']));
      return !dt || dt >= safeCutoff;
    });
    if (!tailHasRecent) cacheAlreadyCoversMonth = true;
  }

  let consecutiveOldPages = 0;
  let sessionExpired = false;
  let rateLimited = false;

  if (!cacheAlreadyCoversMonth && startPage <= maxPages) {
    onProgress(
      cachedWos.length > 0
        ? `Dùng sẵn ${cachedWos.length} WO từ bộ nhớ, tải tiếp từ trang ${startPage}...`
        : 'Đang tải danh sách Lệnh sửa chữa (WO) trong tháng từ DMS...'
    );
    try {
      const woPages = await client.getAllWorkOrders(
        {},
        {
          startPage,
          maxPages: Math.max(1, maxPages - startPage + 1),
          pageDelayMs: options.pageDelayMs ?? (isMockFetch ? 0 : 500),
          stopOnRateLimit: true,
          onRateLimitWait: ({ attempt, maxAttempts, waitMs }) =>
            onProgress(`DMS giới hạn tốc độ (429), tự chờ ${Math.ceil(waitMs / 1000)}s rồi tải tiếp (${attempt}/${maxAttempts})...`),
          onProgress: ({ page, totalCollected }) =>
            onProgress(`Doanh thu: đã đọc trang ${page} (${cachedWos.length + totalCollected} WO)...`),
          shouldStop: ({ lastPageItems }) => {
            if (!Array.isArray(lastPageItems) || lastPageItems.length === 0) return true;
            let hasRecent = false;
            for (const wo of lastPageItems) {
              const dt = toDateOrNull(
                pickFirst(wo, ['invoicedDate', 'serviceEndTime', 'updatedAt', 'createdAt'])
              );
              if (!dt || dt >= safeCutoff) {
                hasRecent = true;
                break;
              }
            }
            if (!hasRecent) consecutiveOldPages += 1;
            else consecutiveOldPages = 0;
            return consecutiveOldPages >= 2;
          },
        }
      );
      if (woPages.rateLimited) rateLimited = true;
      for (const item of woPages.items || []) {
        const key = String(getRecordId(item) || item.workOrderNumber || '');
        if (key && seenWoIds.has(key)) continue;
        if (key) seenWoIds.add(key);
        rawWoList.push(item);
      }
    } catch (err) {
      if (err?.status === 401) sessionExpired = true;
      else if (err?.status === 429) rateLimited = true;
      else if (rawWoList.length === 0) throw err;
    }
  }

  // Lọc các WO có khả năng thuộc tháng báo cáo để làm giàu chi tiết (tách PT vs CLĐ, BH/SC/ĐS)
  const monthPrefix = reportDate.slice(0, 7); // YYYY-MM
  const monthCandidates = rawWoList.filter((wo) => {
    const st = String(wo?.status || wo?.workOrderStatus || '').toUpperCase();
    if (/CANCEL|VOID|DELETED|HỦY/i.test(st)) return false;
    const invDt = toDateOrNull(pickFirst(wo, ['invoicedDate', 'invoiceDate', 'serviceEndTime', 'completedAt', 'closedAt', 'updatedAt']));
    if (!invDt) return false;
    const ym = `${invDt.getFullYear()}-${String(invDt.getMonth() + 1).padStart(2, '0')}`;
    return ym === monthPrefix;
  });

  // Ưu tiên làm giàu chi tiết các WO của ĐÚNG NGÀY BÁO CÁO trước, sau đó mới tới các ngày khác trong tháng
  const needDetail = monthCandidates
    .filter((wo) => {
      const hasLabor = Array.isArray(wo.lineItems) && wo.lineItems.length > 0;
      const hasWorkLabor = Array.isArray(wo.workOrderLineItems) && wo.workOrderLineItems.length > 0;
      const hasParts = Array.isArray(wo.partLineItems) && wo.partLineItems.length > 0;
      return !hasLabor && !hasWorkLabor && !hasParts && Boolean(getRecordId(wo));
    })
    .sort((a, b) => {
      const da = toDateOrNull(pickFirst(a, ['invoicedDate', 'serviceEndTime', 'updatedAt']));
      const db = toDateOrNull(pickFirst(b, ['invoicedDate', 'serviceEndTime', 'updatedAt']));
      const ya = da ? `${da.getFullYear()}-${String(da.getMonth() + 1).padStart(2, '0')}-${String(da.getDate()).padStart(2, '0')}` : '';
      const yb = db ? `${db.getFullYear()}-${String(db.getMonth() + 1).padStart(2, '0')}-${String(db.getDate()).padStart(2, '0')}` : '';
      if (ya === reportDate && yb !== reportDate) return -1;
      if (yb === reportDate && ya !== reportDate) return 1;
      return yb.localeCompare(ya);
    });

  const detailById = new Map();
  let sampleDetailRec = null;
  if (needDetail.length > 0 && !sessionExpired && !rateLimited && options.hydrateDetails !== false) {
    const hydrateList = needDetail.slice(0, 120);
    onProgress(`Đang tách chi tiết PT / CLĐ cho ${hydrateList.length} WO (chế độ êm chống 429)...`);
    await client.mapWithConcurrency(
      hydrateList,
      async (wo, idx) => {
        if (sessionExpired || rateLimited) return;
        const id = getRecordId(wo);
        if (!id) return;
        if ((idx + 1) % 5 === 0 || idx === hydrateList.length - 1) {
          onProgress(`Đang tách doanh thu chi tiết WO (${idx + 1}/${hydrateList.length})...`);
        }
        try {
          const det = unwrapDetail(await client.getWorkOrderDetail(id)).record;
          if (det) {
            detailById.set(String(id), det);
            if (!sampleDetailRec) sampleDetailRec = det;
          }
        } catch (err) {
          if (err?.status === 401) sessionExpired = true;
          else if (err?.status === 429) rateLimited = true;
        }
      },
      2,
      isMockFetch ? 0 : 350
    );
  }

  const enrichedWos = monthCandidates.map((wo) => {
    const id = getRecordId(wo);
    const det = id ? detailById.get(String(id)) : null;
    return det ? { ...wo, ...det } : wo;
  });

  const report = buildDailyRevenueReport(
    enrichedWos,
    {
      reportDate,
      vatMode: options.vatMode,
      dateMode: options.dateMode,
      monthlyTargetsOverride: options.monthlyTargetsOverride,
      ytdOpeningOverride: options.ytdOpeningOverride,
      cvdvPresetsOverride: options.cvdvPresetsOverride,
    },
    config
  );

  const diagnosticJson = {
    dealerCode: config?.dealer?.code || 'S42001',
    reportDate,
    totalScannedWos: rawWoList.length,
    reusedCachedWos: cachedWos.length,
    monthCandidateCount: monthCandidates.length,
    hydratedDetailCount: detailById.size,
    sessionExpired,
    rateLimited,
    woListSampleSchema: monthCandidates.length > 0 ? buildSchemaTree(monthCandidates.slice(0, 3)) : null,
    woDetailSampleSchema: sampleDetailRec ? buildSchemaTree([sampleDetailRec]) : null,
  };

  return {
    scannedAt: new Date().toISOString(),
    sessionExpired,
    rateLimited,
    enrichedWos,
    report,
    diagnosticJson,
  };
}

/**
 * Mục 3: Quét lịch sử trả về / từ chối / hậu kiểm / khóa ở Cấp 2 (mặc định 6 tháng)
 * để tổng hợp Tab "🧠 Cấp 2 trả về" & tự rút kinh nghiệm vào Sổ tay ghi nhớ.
 */
async function scanTier2History(options = {}) {
  const config = options.config || {};
  const months = Number(options.months || config?.tier2Lessons?.defaultScanMonths || 6);
  const client = options.client || createDmsClient({
    baseUrl: config?.api?.baseUrl,
    pageLimit: config?.api?.pageLimit || 50,
    maxConcurrency: config?.api?.maxConcurrency || 5,
    fetchFn: options.fetchFn,
  });
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};

  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);

  onProgress(`Đang quét danh sách WC & WT trong ${months} tháng gần nhất...`);
  const [wcPages, wtPages] = await Promise.all([
    client.getAllWarrantyClaims({}, { maxPages: 30 }),
    client.getAllTowings({}, { maxPages: 30 }),
  ]);

  const wcCandidates = (wcPages.items || []).filter((r) => isWcTier2Candidate(r, cutoff));
  const wtCandidates = (wtPages.items || []).filter((r) => isWtTier2Candidate(r, cutoff));

  onProgress(`Tìm thấy ${wcCandidates.length} WC & ${wtCandidates.length} WT có dấu hiệu cấp 2 trả về/khóa. Đang đọc chi tiết lịch sử duyệt...`);

  const wcDetails = await client.mapWithConcurrency(wcCandidates, async (item, idx) => {
    const id = getRecordId(item);
    if ((idx + 1) % 5 === 0 || idx === wcCandidates.length - 1) {
      onProgress(`Đang đọc lịch sử WC cấp 2 (${idx + 1}/${wcCandidates.length})...`);
    }
    try {
      const raw = id ? unwrapDetail(await client.getWarrantyClaimDetail(id)).record || item : item;
      return normalizeWcRecord(raw);
    } catch (_) {
      return normalizeWcRecord(item);
    }
  });

  const wtDetails = await client.mapWithConcurrency(wtCandidates, async (item, idx) => {
    const id = getRecordId(item);
    if ((idx + 1) % 5 === 0 || idx === wtCandidates.length - 1) {
      onProgress(`Đang đọc lịch sử WT cấp 2 (${idx + 1}/${wtCandidates.length})...`);
    }
    try {
      const raw = id ? unwrapDetail(await client.getTowingDetail(id)).record || item : item;
      return normalizeWtRecord(raw, { listItem: item });
    } catch (_) {
      return normalizeWtRecord(item, { listItem: item });
    }
  });

  const result = extractTier2ReturnEvents([...wcDetails, ...wtDetails], config);
  return {
    ...result,
    months,
    scannedWcCandidates: wcCandidates.length,
    scannedWtCandidates: wtCandidates.length,
  };
}

/**
 * Dò sâu các Lệnh sửa chữa (WO) trạng thái ĐÃ QUYẾT TOÁN có hạng mục W (Bảo hành / Chiến dịch)
 * nhưng CHƯA úp hồ sơ bảo hành lên WC (hoặc mới để bản nháp DRAFT chưa nộp).
 *
 * CHỈ ĐỌC (GET-only), tái sử dụng cache WC/WO đã quét + tự giãn nhịp chống HTTP 429,
 * và chỉ gọi GET work-orders/{id} cho các WO đã quyết toán chưa có WC nộp thật.
 */
async function scanSettledWoMissingWc(options = {}) {
  const config = options.config || {};
  const pageLimit = Number(config?.api?.pageLimit || 50);
  const isMockFetch = typeof options.fetchFn === 'function' || Boolean(options.client);
  const client =
    options.client ||
    createDmsClient({
      baseUrl: config?.api?.baseUrl,
      pageLimit,
      maxConcurrency: 2,
      fetchFn: options.fetchFn,
    });
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const now = toDateOrNull(options.now) || new Date();
  const lookbackDays = Math.max(1, Number(options.lookbackDays ?? config?.opsControl?.woMissingWcLookbackDays ?? 30));
  const maxWoPages = Number(options.maxWoPages || 16);
  const maxWcPages = Number(options.maxWcPages || 12);
  const maxHydrate = Math.max(1, Number(options.maxHydrate ?? config?.opsControl?.woMissingWcMaxHydrate ?? 100));
  const settledOnly = Boolean(options.settledOnly);

  const safeCutoff = new Date(now.getTime() - (lookbackDays + 5) * 24 * 60 * 60 * 1000);
  const exactCutoff = new Date(now.getTime() - lookbackDays * 24 * 60 * 60 * 1000);

  let sessionExpired = false;
  let rateLimited = false;

  // 1. Tải hoặc tái sử dụng danh sách WC để đối chiếu chính xác WO nào đã nộp WC
  let rawWcList = Array.isArray(options.cachedWcList) ? [...options.cachedWcList] : [];
  if (rawWcList.length === 0) {
    onProgress('Đang tải danh sách hồ sơ bảo hành (WC) để đối chiếu...');
    try {
      const wcPages = await client.getAllWarrantyClaims(
        {},
        {
          maxPages: maxWcPages,
          pageDelayMs: options.pageDelayMs ?? (isMockFetch ? 0 : 400),
          stopOnRateLimit: true,
          onRateLimitWait: ({ attempt, maxAttempts, waitMs }) =>
            onProgress(`DMS giới hạn tốc độ (429) khi đọc WC, tự chờ ${Math.ceil(waitMs / 1000)}s (${attempt}/${maxAttempts})...`),
          onProgress: ({ page, totalCollected }) =>
            onProgress(`Đối chiếu WC: đã đọc trang ${page} (${totalCollected} hồ sơ WC)...`),
        }
      );
      if (wcPages.rateLimited) rateLimited = true;
      rawWcList = wcPages.items || [];
    } catch (err) {
      if (err?.status === 401) sessionExpired = true;
      else if (err?.status === 429) rateLimited = true;
      else throw err;
    }
  }

  // 2. Gom sẵn WO đã biết (ưu tiên bản đã có chi tiết dòng hạng mục từ Doanh thu / lần dò trước)
  const woByKey = new Map();
  const putWo = (wo) => {
    if (!wo || typeof wo !== 'object') return;
    const id = getRecordId(wo);
    const woNo = String(pickFirst(wo, ['workOrderNumber', 'woNumber', 'code']) || '').trim().toUpperCase();
    const key = id ? `id:${id}` : woNo ? `no:${woNo}` : '';
    if (!key) return;
    const prev = woByKey.get(key);
    if (!prev) {
      woByKey.set(key, wo);
    } else if (!hasWoLineItemDetails(prev) && hasWoLineItemDetails(wo)) {
      woByKey.set(key, { ...prev, ...wo });
    }
  };

  const cachedWos = Array.isArray(options.cachedWoList) ? options.cachedWoList : [];
  const cachedHydrated = Array.isArray(options.cachedHydratedWos) ? options.cachedHydratedWos : [];
  for (const w of cachedWos) putWo(w);
  for (const w of cachedHydrated) putWo(w);

  // Kiểm tra cache WO hiện tại đã phủ tới mốc lookbackDays chưa
  let cacheCoversWindow = false;
  if (cachedWos.length >= pageLimit) {
    const tail = cachedWos.slice(-pageLimit);
    const tailHasRecent = tail.some((wo) => {
      const dt = toDateOrNull(pickFirst(wo, ['invoicedDate', 'serviceEndTime', 'updatedAt', 'createdAt']));
      return !dt || dt >= safeCutoff;
    });
    if (!tailHasRecent) cacheCoversWindow = true;
  }

  const startPage = cachedWos.length >= pageLimit ? Math.floor(cachedWos.length / pageLimit) + 1 : 1;
  let consecutiveOldPages = 0;

  if (!sessionExpired && !cacheCoversWindow && startPage <= maxWoPages) {
    onProgress(
      cachedWos.length > 0
        ? `Dùng sẵn ${cachedWos.length} WO từ bộ nhớ, tải thêm từ trang ${startPage} (${lookbackDays} ngày)...`
        : `Đang tải danh sách lệnh WO trong ${lookbackDays} ngày gần nhất...`
    );
    try {
      const woPages = await client.getAllWorkOrders(
        {},
        {
          startPage,
          maxPages: Math.max(1, maxWoPages - startPage + 1),
          pageDelayMs: options.pageDelayMs ?? (isMockFetch ? 0 : 500),
          stopOnRateLimit: true,
          onRateLimitWait: ({ attempt, maxAttempts, waitMs }) =>
            onProgress(`DMS giới hạn tốc độ (429) khi đọc WO, tự chờ ${Math.ceil(waitMs / 1000)}s (${attempt}/${maxAttempts})...`),
          onProgress: ({ page, totalCollected }) =>
            onProgress(`Dò WO: đã đọc trang ${page} (${woByKey.size + totalCollected} WO)...`),
          shouldStop: ({ lastPageItems }) => {
            if (!Array.isArray(lastPageItems) || lastPageItems.length === 0) return true;
            let hasRecent = false;
            for (const wo of lastPageItems) {
              const dt = toDateOrNull(pickFirst(wo, ['invoicedDate', 'serviceEndTime', 'updatedAt', 'createdAt']));
              if (!dt || dt >= safeCutoff) {
                hasRecent = true;
                break;
              }
            }
            if (!hasRecent) consecutiveOldPages += 1;
            else consecutiveOldPages = 0;
            return consecutiveOldPages >= 2;
          },
        }
      );
      if (woPages.rateLimited) rateLimited = true;
      for (const item of woPages.items || []) putWo(item);
    } catch (err) {
      if (err?.status === 401) sessionExpired = true;
      else if (err?.status === 429) rateLimited = true;
      else if (woByKey.size === 0) throw err;
    }
  }

  // 3. Lập tập WO đã nộp WC thật (bỏ CANCELLED và bỏ DRAFT để bắt luôn các WC mới tạo nháp chưa nộp)
  const submittedWoNumbers = new Set();
  const submittedWoIds = new Set();
  for (const wc of rawWcList) {
    const st = String(wc?.status || '').toUpperCase();
    if (/CANCELLED|VOID|DELETED|^DRAFT$|NHÁP/i.test(st)) continue;
    const woNo = pickFirst(wc, ['workOrderNumber', 'woNumber']);
    const woId = pickFirst(wc, ['workOrderId', 'woId']);
    if (woNo) submittedWoNumbers.add(String(woNo).trim().toUpperCase());
    if (woId) submittedWoIds.add(String(woId).trim());
  }

  // 4. Lọc CHỈ những WO đã quyết toán trong khoảng lookbackDays mà CHƯA có WC nộp thật
  const allWos = Array.from(woByKey.values());
  const candidateSettled = [];
  let reusedHydratedCount = 0;

  for (const wo of allWos) {
    const settled = isWoSettled(wo);
    if (settled.cancelled) continue;
    const eligible = settledOnly ? settled.isStrictlyInvoiced : settled.isSettled;
    if (!eligible) continue;
    const settledDt = settled.settledAt || toDateOrNull(wo.updatedAt);
    if (!settledDt || settledDt < exactCutoff) continue;

    const woNo = String(pickFirst(wo, ['workOrderNumber', 'woNumber', 'code']) || '').trim().toUpperCase();
    const woId = getRecordId(wo) ? String(getRecordId(wo)).trim() : '';
    const hasSubmitted = (woNo && submittedWoNumbers.has(woNo)) || (woId && submittedWoIds.has(woId));
    if (hasSubmitted) continue;

    if (hasWoLineItemDetails(wo)) {
      reusedHydratedCount += 1;
      continue;
    }
    if (woId) {
      candidateSettled.push({ wo, woId, settledDt });
    }
  }

  // Ưu tiên kiểm tra các WO quyết toán gần nhất trước
  candidateSettled.sort((a, b) => b.settledDt.getTime() - a.settledDt.getTime());

  // 5. Tải chi tiết work-orders/{id} (chế độ êm concurrency=2, giãn nhịp 350ms) để đọc chính xác từng dòng hạng mục W
  const detailById = new Map();
  let sampleDetailRec = null;
  const hydrateTargets = candidateSettled.slice(0, maxHydrate);

  if (hydrateTargets.length > 0 && !sessionExpired && !rateLimited && options.hydrateDetails !== false) {
    onProgress(`Đang soi chi tiết hạng mục W cho ${hydrateTargets.length} WO đã quyết toán chưa có WC...`);
    await client.mapWithConcurrency(
      hydrateTargets,
      async (entry, idx) => {
        if (sessionExpired || rateLimited) return;
        if ((idx + 1) % 5 === 0 || idx === hydrateTargets.length - 1) {
          onProgress(`Đang soi hạng mục W trên WO (${idx + 1}/${hydrateTargets.length})...`);
        }
        try {
          const det = unwrapDetail(await client.getWorkOrderDetail(entry.woId)).record;
          if (det) {
            detailById.set(String(entry.woId), det);
            if (!sampleDetailRec) sampleDetailRec = det;
          }
        } catch (err) {
          if (err?.status === 401) sessionExpired = true;
          else if (err?.status === 429) rateLimited = true;
        }
      },
      2,
      options.detailDelayMs ?? (isMockFetch ? 0 : 350)
    );
  }

  const enrichedWos = allWos.map((wo) => {
    const id = getRecordId(wo);
    const det = id ? detailById.get(String(id)) : null;
    return det ? { ...wo, ...det } : wo;
  });

  const woOps = analyzeWorkOrdersOps(enrichedWos, rawWcList, config, now, {
    lookbackDays,
    minDays: 0,
    settledOnly,
  });

  const diagnosticJson = {
    dealerCode: config?.dealer?.code || 'S42001',
    feature: 'scanSettledWoMissingWc',
    lookbackDays,
    settledOnly,
    totalWosScanned: enrichedWos.length,
    totalWcsChecked: rawWcList.length,
    candidateSettledCount: candidateSettled.length,
    hydratedCount: detailById.size,
    reusedHydratedCount,
    missingWcFound: woOps.missingWcAlerts.length,
    noWcCount: woOps.noWcCount,
    draftOnlyWcCount: woOps.draftOnlyWcCount,
    sessionExpired,
    rateLimited,
    woListSampleSchema: allWos.length > 0 ? buildSchemaTree(allWos.slice(0, 2)) : null,
    woDetailSampleSchema: sampleDetailRec ? buildSchemaTree([sampleDetailRec]) : null,
  };

  onProgress(
    `Dò xong ${enrichedWos.length} WO (soi chi tiết ${detailById.size + reusedHydratedCount} WO đã quyết toán): phát hiện ${woOps.missingWcAlerts.length} WO có hạng mục W chưa úp WC.`
  );

  return {
    scannedAt: new Date().toISOString(),
    lookbackDays,
    settledOnly,
    totalWosScanned: enrichedWos.length,
    totalWcsChecked: rawWcList.length,
    candidateSettledCount: candidateSettled.length,
    hydratedCount: detailById.size,
    reusedHydratedCount,
    sessionExpired,
    rateLimited,
    woOps,
    enrichedWos,
    rawWcList,
    diagnosticJson,
  };
}

/**
 * Quét Tổng tồn kho xe mới, Phân loại dòng xe, Xe đang đặt & Đối chiếu công nợ bán hàng
 * (CHỈ ĐỌC GET-only, tự dò endpoint từ phiên DMS hiện tại + phân trang êm chống HTTP 429).
 */
async function scanVehicleStock(options = {}) {
  const config = options.config || {};
  const pageLimit = Number(config?.api?.pageLimit || 50);
  const maxPages = Number(options.maxPages || config?.vehicleStock?.maxPages || 10);
  const isMockFetch = typeof options.fetchFn === 'function' || Boolean(options.client);
  const client =
    options.client ||
    createDmsClient({
      baseUrl: config?.api?.baseUrl,
      pageLimit,
      maxConcurrency: 2,
      fetchFn: options.fetchFn,
    });
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};

  const discovery = await discoverVehicleStockApi({
    client,
    config,
    customInventoryEndpoint: options.customInventoryEndpoint,
    customOrderEndpoint: options.customOrderEndpoint,
    customReceivableEndpoint: options.customReceivableEndpoint,
    onProgress,
  });

  let sessionExpired = Boolean(discovery.sessionExpired);
  let rateLimited = Boolean(discovery.rateLimited);

  const paginateEndpoint = async (endpoint, initialItems, label) => {
    if (!endpoint || sessionExpired || rateLimited) return initialItems || [];
    try {
      onProgress(`Đang tải đầy đủ dữ liệu ${label} từ ${endpoint}...`);
      const pages = await client.getAllPages(
        endpoint,
        {},
        {
          maxPages,
          limit: pageLimit,
          pageDelayMs: options.pageDelayMs ?? (isMockFetch ? 0 : 400),
          stopOnRateLimit: true,
          onRateLimitWait: ({ attempt, maxAttempts, waitMs }) =>
            onProgress(`DMS giới hạn tốc độ (429) khi đọc ${label}, tự chờ ${Math.ceil(waitMs / 1000)}s (${attempt}/${maxAttempts})...`),
          onProgress: ({ page, totalCollected }) =>
            onProgress(`${label}: đã đọc trang ${page} (${totalCollected} dòng)...`),
        }
      );
      if (pages.rateLimited) rateLimited = true;
      return (pages.items || []).length > 0 ? pages.items : initialItems || [];
    } catch (err) {
      if (err?.status === 401) sessionExpired = true;
      else if (err?.status === 429) rateLimited = true;
      return initialItems || [];
    }
  };

  const inventoryItems = await paginateEndpoint(
    discovery.winningInventoryEndpoint,
    discovery.inventoryItems,
    'Tồn kho xe mới'
  );
  const orderItems = await paginateEndpoint(
    discovery.winningOrderEndpoint,
    discovery.orderItems,
    'Xe đang đặt'
  );
  const receivableItems = await paginateEndpoint(
    discovery.winningReceivableEndpoint,
    discovery.receivableItems,
    'Đối chiếu công nợ'
  );

  const hasAnyData = inventoryItems.length > 0 || orderItems.length > 0 || receivableItems.length > 0;
  const analysis = hasAnyData
    ? analyzeVehicleStock({ inventoryItems, orderItems, receivableItems }, config, options.now)
    : null;

  onProgress(
    analysis
      ? `Kho xe mới: tổng ${analysis.summary.totalAll} xe (Sẵn kho ${analysis.summary.inStockCount} • Đang đặt ${analysis.summary.onOrderCount} • Giữ chỗ ${analysis.summary.reservedCount}).`
      : 'Chưa thấy API Kho xe mới / Xe đang đặt — mở trang Kho xe / Đặt xe / Công nợ trên DMS rồi bấm Quét lại.'
  );

  return {
    scannedAt: new Date().toISOString(),
    discovery,
    analysis,
    rawInventoryCount: inventoryItems.length,
    rawOrderCount: orderItems.length,
    rawReceivableCount: receivableItems.length,
    sessionExpired,
    rateLimited,
  };
}

  // ========================================================================
  // DIRECT BRIDGE ADAPTER (unsafeWindow.__S42001_DMS_BRIDGE__ + postMessage)
  // ========================================================================
  let _postMsgBridgeVersion = null;

  function detectPostMessageBridge(timeoutMs = 350) {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || typeof window.postMessage !== "function") {
        resolve(null);
        return;
      }
      const reqId = "ping_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        resolve(null);
      }, timeoutMs);
      function onMsg(ev) {
        if (ev.source !== window || !ev.data || ev.data.type !== "S42001_DMS_BRIDGE_PONG" || ev.data.reqId !== reqId) return;
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        _postMsgBridgeVersion = ev.data.version || "1.0.0";
        _postMsgSupportsRelay = Boolean(ev.data.supportsRelay);
        resolve({ version: _postMsgBridgeVersion, supportsRelay: _postMsgSupportsRelay, mode: "postMessage" });
      }
      window.addEventListener("message", onMsg);
      window.postMessage({ type: "S42001_DMS_BRIDGE_PING", reqId }, "*");
    });
  }

  let _postMsgSupportsRelay = false;

  function hasDirectBridgeSync() {
    return Boolean(
      (typeof window !== "undefined" && window.__S42001_DMS_BRIDGE__ && typeof window.__S42001_DMS_BRIDGE__.get === "function") ||
      _postMsgBridgeVersion
    );
  }

  async function detectBridge(timeoutMs = 350) {
    if (typeof window !== "undefined" && window.__S42001_DMS_BRIDGE__ && typeof window.__S42001_DMS_BRIDGE__.get === "function") {
      return {
        version: window.__S42001_DMS_BRIDGE__.version || "1.0.0",
        supportsRelay: Boolean(window.__S42001_DMS_BRIDGE__.supportsRelay),
        mode: "direct",
      };
    }
    if (_postMsgBridgeVersion) {
      return { version: _postMsgBridgeVersion, supportsRelay: _postMsgSupportsRelay, mode: "postMessage" };
    }
    return detectPostMessageBridge(timeoutMs);
  }

  async function consumeStoredPayload() {
    if (typeof window !== "undefined" && window.__S42001_DMS_BRIDGE__ && typeof window.__S42001_DMS_BRIDGE__.consumePayload === "function") {
      return window.__S42001_DMS_BRIDGE__.consumePayload();
    }
    return new Promise((resolve) => {
      if (typeof window === "undefined" || typeof window.postMessage !== "function") {
        resolve(null);
        return;
      }
      const reqId = "consume_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMsg);
        resolve(null);
      }, 600);
      function onMsg(ev) {
        if (ev.source !== window || !ev.data || ev.data.type !== "S42001_DMS_BRIDGE_PAYLOAD_RES" || ev.data.reqId !== reqId) return;
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        resolve(ev.data.payload || null);
      }
      window.addEventListener("message", onMsg);
      window.postMessage({ type: "S42001_DMS_BRIDGE_CONSUME_PAYLOAD", reqId }, "*");
    });
  }

  function bridgeGetRaw(url, opts = {}) {
    if (typeof window !== "undefined" && window.__S42001_DMS_BRIDGE__ && typeof window.__S42001_DMS_BRIDGE__.get === "function") {
      return window.__S42001_DMS_BRIDGE__.get(url, opts);
    }
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || typeof window.postMessage !== "function") {
        reject(new Error("Chưa cài Cầu nối DMS (dms-bridge.user.js)."));
        return;
      }
      const reqId = "get_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMsg);
        reject(new Error("Quá thời gian chờ phản hồi từ Cầu nối DMS."));
      }, Number(opts.timeoutMs) || 30000);
      function onMsg(ev) {
        if (ev.source !== window || !ev.data || ev.data.type !== "S42001_DMS_BRIDGE_RES" || ev.data.reqId !== reqId) return;
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        if (ev.data.ok) resolve(ev.data.response);
        else reject(new Error(ev.data.error || "Cầu nối DMS báo lỗi."));
      }
      window.addEventListener("message", onMsg);
      window.postMessage({ type: "S42001_DMS_BRIDGE_GET", reqId, url, opts }, "*");
    });
  }

  async function bridgeFetch(url, init = {}) {
    const method = String((init && init.method) || "GET").toUpperCase();
    if (method !== "GET") {
      throw new Error("VI PHẠM CHỈ ĐỌC: Cầu nối DMS chỉ cho phép GET.");
    }
    const resp = await bridgeGetRaw(String(url), { headers: (init && init.headers) || {} });
    const hdrs = (resp && resp.headers) || {};
    const bodyText = typeof resp?.text === "string" ? resp.text : "";
    return {
      ok: Boolean(resp && resp.ok),
      status: Number(resp && resp.status) || 0,
      headers: {
        get(name) {
          return hdrs[String(name || "").toLowerCase()] ?? null;
        },
      },
      async text() {
        return bodyText;
      },
      async json() {
        return bodyText ? JSON.parse(bodyText) : {};
      },
    };
  }

  /**
   * Quét trực tiếp toàn bộ 6 phân hệ từ VinFast DMS qua Cầu nối (CHỈ ĐỌC GET)
   * và trả về gói dữ liệu schemaVersion 2 chuẩn cho tro-ly-dms.js.
   */
  async function syncAllFromDms(options = {}) {
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    let chosenFetchFn = null;
    let bridge = null;
    if (options.useNativeFetch) {
      chosenFetchFn = typeof options.fetchFn === "function"
        ? options.fetchFn
        : (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);
      if (!chosenFetchFn) throw new Error("Không tìm thấy fetch() trên trang DMS.");
    } else if (typeof options.fetchFn === "function") {
      chosenFetchFn = options.fetchFn;
    } else {
      bridge = await detectBridge(450);
      if (!bridge) {
        const err = new Error("Chưa cài Cầu nối DMS (dms-bridge.user.js) trên trình duyệt này.");
        err.code = "BRIDGE_NOT_INSTALLED";
        throw err;
      }
      chosenFetchFn = bridgeFetch;
    }

    const client = createDmsClient({
      baseUrl: CONFIG?.api?.baseUrl,
      pageLimit: CONFIG?.api?.pageLimit || 50,
      maxConcurrency: 2,
      retry429Max: 3,
      retry429BaseDelayMs: Number(options.retry429BaseDelayMs ?? 2500),
      pageDelayMs: Number(options.pageDelayMs ?? 350),
      fetchFn: chosenFetchFn,
    });

    // Bước 0: Kiểm tra nhanh phiên đăng nhập DMS trước khi quét 5 phân hệ
    onProgress("🔑 Đang kiểm tra phiên đăng nhập VinFast DMS...");
    try {
      await client.get("warranty/claims", { page: 1, limit: 1 }, { retry429Max: 1 });
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        const authErr = new Error("Phiên đăng nhập VinFast DMS đã hết hạn hoặc chưa đăng nhập trên trình duyệt này.");
        authErr.code = "DMS_AUTH_REQUIRED";
        authErr.status = err.status;
        throw authErr;
      }
      // Nếu lỗi khác (vd 429) vẫn báo rõ
      throw err;
    }

    let sessionExpired = false;
    let rateLimited = false;
    const errors = [];

    // Bước 1: Quét hàng đợi Duyệt Cấp 1 (WC/WT + trả về 3 ngày + danh sách WO/WC ban đầu)
    onProgress("1/6 📋 Đang quét WC/WT chờ duyệt cấp 1 & hồ sơ trả về...");
    let level1Res = { wcResults: [], wtResults: [], rawWcList: [], rawWoList: [], opsControl: {} };
    try {
      level1Res = await scanLevel1Queue({
        config: CONFIG,
        client,
        mode: "pending_l1",
        onProgress: (m) => onProgress("1/6 " + m),
      });
      if (Array.isArray(level1Res.errors) && level1Res.errors.some((e) => e.status === 401)) {
        sessionExpired = true;
      }
    } catch (err) {
      if (err?.status === 401) sessionExpired = true;
      else errors.push({ step: "level1", message: err?.message || String(err) });
    }

    // Bước 2: Quét Doanh thu tháng (5 cột + 5 CVDV), tận dụng sẵn rawWoList
    let revRes = null;
    if (!sessionExpired) {
      onProgress("2/6 💰 Đang tổng hợp Doanh thu tháng & 5 CVDV từ DMS...");
      try {
        revRes = await scanDailyRevenueData({
          config: CONFIG,
          client,
          cachedWoList: level1Res.rawWoList || [],
          pageDelayMs: Number(options.pageDelayMs ?? 450),
          detailDelayMs: Number(options.detailDelayMs ?? 120),
          onProgress: (m) => onProgress("2/6 " + m),
        });
        if (revRes?.sessionExpired) sessionExpired = true;
        if (revRes?.rateLimited) rateLimited = true;
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "revenue", message: err?.message || String(err) });
      }
    }

    // Bước 3: Dò sâu WO đã quyết toán có hạng mục W chưa úp WC (tái sử dụng WC & WO đã làm giàu)
    let woRes = null;
    if (!sessionExpired) {
      onProgress("3/6 🔎 Đang dò WO tồn W chưa úp WC...");
      try {
        woRes = await scanSettledWoMissingWc({
          config: CONFIG,
          client,
          cachedWcList: level1Res.rawWcList || [],
          cachedWoList: (revRes && Array.isArray(revRes.enrichedWos) && revRes.enrichedWos.length > 0)
            ? revRes.enrichedWos
            : (level1Res.rawWoList || []),
          pageDelayMs: Number(options.pageDelayMs ?? 400),
          onProgress: (m) => onProgress("3/6 " + m),
        });
        if (woRes?.sessionExpired) sessionExpired = true;
        if (woRes?.rateLimited) rateLimited = true;
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "wo_missing", message: err?.message || String(err) });
      }
    }

    // Bước 4: Quét Phụ tùng VOR (purchase-orders)
    let partsRes = null;
    if (!sessionExpired) {
      onProgress("4/6 🚚 Đang quét Phụ tùng VOR từ DMS...");
      try {
        partsRes = await scanPartsOrders({
          config: CONFIG,
          client,
          rawWoList: (woRes && Array.isArray(woRes.enrichedWos) && woRes.enrichedWos.length > 0)
            ? woRes.enrichedWos
            : (revRes && Array.isArray(revRes.enrichedWos) && revRes.enrichedWos.length > 0)
              ? revRes.enrichedWos
              : (level1Res.rawWoList || []),
          onProgress: (m) => onProgress("4/6 " + m),
        });
        if (partsRes?.discovery?.sessionExpired) sessionExpired = true;
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "parts", message: err?.message || String(err) });
      }
    }

    // Bước 5: Quét Tổng tồn kho xe mới, xe đang đặt & công nợ bán hàng
    let vehRes = null;
    if (!sessionExpired) {
      onProgress("5/6 🚗 Đang quét Kho Xe Mới & Xe Đang Đặt...");
      try {
        vehRes = await scanVehicleStock({
          config: CONFIG,
          client,
          pageDelayMs: Number(options.pageDelayMs ?? 350),
          onProgress: (m) => onProgress("5/6 " + m),
        });
        if (vehRes?.sessionExpired) sessionExpired = true;
        if (vehRes?.rateLimited) rateLimited = true;
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "vehicles", message: err?.message || String(err) });
      }
    }

    // Bước 6: Quét Lịch hẹn dịch vụ (service-appointments) để tự đổ về trang Lịch hẹn DMS
    let apptRes = null;
    if (!sessionExpired) {
      onProgress("6/6 📅 Đang quét Lịch hẹn dịch vụ từ DMS...");
      try {
        apptRes = await scanServiceAppointments({
          client,
          pageDelayMs: Number(options.pageDelayMs ?? 300),
          onProgress: (m) => onProgress("6/6 " + m),
        });
        if (apptRes?.sessionExpired) sessionExpired = true;
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "appointments", message: err?.message || String(err) });
      }
    }

    if (sessionExpired && (!level1Res.wcResults?.length && !revRes?.report && !vehRes?.analysis && !(apptRes?.items?.length))) {
      const authErr = new Error("Phiên đăng nhập VinFast DMS đã hết hạn giữa chừng.");
      authErr.code = "DMS_AUTH_REQUIRED";
      throw authErr;
    }

    const payload = buildMobileSyncPayload(level1Res, {
      includeNeedPhoto: true,
      woOps: woRes?.woOps || level1Res.opsControl?.woOps || null,
      returnedWatch: level1Res.opsControl?.returnedWatch || null,
      partsAudit: partsRes?.audit || null,
      dailyRevenue: revRes?.report || null,
      vehicleStock: vehRes?.analysis || null,
    });
    payload.syncSource = "direct_dms_bridge";
    payload.serviceAppointments = Array.isArray(apptRes?.items) ? apptRes.items : [];
    payload.serviceAppointmentsMeta = {
      endpoint: apptRes?.endpoint || "",
      count: payload.serviceAppointments.length,
    };

    const accountingWosSource =
      (revRes && Array.isArray(revRes.enrichedWos) && revRes.enrichedWos.length > 0)
        ? revRes.enrichedWos
        : (woRes && Array.isArray(woRes.enrichedWos) && woRes.enrichedWos.length > 0)
          ? woRes.enrichedWos
          : (level1Res.rawWoList || []);
    payload.accountingDms = buildAccountingDmsSnapshot({
      enrichedWos: accountingWosSource,
      rawWcsList: level1Res.rawWcsList || [],
      rawPartOrders: partsRes?.rawOrders || [],
      revReport: revRes?.report || null,
      vehicleStock: vehRes?.analysis || payload.vehicleStock || null,
    });

    return {
      payload,
      sessionExpired,
      rateLimited,
      errors,
      stats: {
        wcCount: (payload.wcItems || []).length,
        wtCount: (payload.wtItems || []).length,
        woMissingCount: (payload.woMissing || []).length,
        partsCount: (payload.partsItems || []).length,
        vehicleTotal: Number(payload.vehicleStock?.summary?.totalAll || 0),
        appointmentsCount: payload.serviceAppointments.length,
        accountingWoCount: (payload.accountingDms?.settledWos || []).length,
        accountingWcsCount: (payload.accountingDms?.wcsSubmissions || []).length,
        accountingPoCount: (payload.accountingDms?.purchaseOrders || []).length,
      },
    };
  }

  // ========================================================================
  // SERVICE APPOINTMENTS SCANNER (CHỈ ĐỌC GET — tự dò endpoint New DMS)
  // ========================================================================
  const APPT_CANDIDATE_ENDPOINTS = [
    "service-appointments",
    "aftersales/service-appointments",
    "appointments",
    "service/appointments",
    "dealer/service-appointments",
    "dealer/aftersales/service-appointments",
  ];

  function toVnDateParts(raw) {
    if (!raw) return { date: "", time: "" };
    const s = String(raw).trim();
    if (!s) return { date: "", time: "" };
    // Nếu có ISO kèm Z hoặc timezone offset -> đổi sang giờ Việt Nam (UTC+7)
    if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(s) && /(Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
      const dt = new Date(s);
      if (!Number.isNaN(dt.getTime())) {
        const vn = new Date(dt.getTime() + 7 * 60 * 60 * 1000);
        const yyyy = vn.getUTCFullYear();
        const mm = String(vn.getUTCMonth() + 1).padStart(2, "0");
        const dd = String(vn.getUTCDate()).padStart(2, "0");
        const hh = String(vn.getUTCHours()).padStart(2, "0");
        const mi = String(vn.getUTCMinutes()).padStart(2, "0");
        const time = hh === "00" && mi === "00" ? "" : `${hh}:${mi}`;
        return { date: `${yyyy}-${mm}-${dd}`, time };
      }
    }
    // Dạng dd/mm/yyyy hh:mm(:ss)
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
    if (dmy) {
      const date = `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
      const time = dmy[4] && !(dmy[4] === "00" && dmy[5] === "00") ? `${dmy[4].padStart(2, "0")}:${dmy[5]}` : "";
      return { date, time };
    }
    // Dạng yyyy-mm-dd hh:mm(:ss) (không timezone -> giữ nguyên giờ địa phương)
    const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
    if (ymd) {
      const date = `${ymd[1]}-${ymd[2]}-${ymd[3]}`;
      const time = ymd[4] && !(ymd[4] === "00" && ymd[5] === "00") ? `${ymd[4].padStart(2, "0")}:${ymd[5]}` : "";
      return { date, time };
    }
    return { date: "", time: "" };
  }

  function normalizeDmsAppointment(raw) {
    if (!raw || typeof raw !== "object") return null;
    const str = (v) => (v == null ? "" : String(v).trim());
    const startRaw = pickFirst(raw, [
      "startTime",
      "scheduledStartTime",
      "appointmentStartTime",
      "appointmentTime",
      "scheduledDate",
      "appointmentDate",
      "startDate",
    ]);
    const origRaw = pickFirst(raw, [
      "originalStartTime",
      "originalAppointmentTime",
      "initialStartTime",
      "originalScheduledStartTime",
      "originalTime",
    ]);
    const createdRaw = pickFirst(raw, ["createdAt", "createdDate", "bookedAt"]);
    const arrivedRaw = pickFirst(raw, ["arrivedAt", "arrivalTime", "actualArrivalTime", "checkInTime", "checkedInAt"]);
    const updatedRaw = pickFirst(raw, ["updatedAt", "modifiedAt", "modifiedOn", "lastModifiedDate"]);

    const startP = toVnDateParts(startRaw);
    const origP = toVnDateParts(origRaw);
    const createdP = toVnDateParts(createdRaw);
    const arrivedP = toVnDateParts(arrivedRaw);
    const updatedP = toVnDateParts(updatedRaw);

    const doiGoc = Boolean(
      origP.date &&
        startP.date &&
        (origP.date !== startP.date || (origP.time && startP.time && origP.time !== startP.time))
    );

    const cancelReason = str(pickFirst(raw, ["cancelReason", "cancellationReason", "cancelReasonCode"]));
    const cancelNote = str(pickFirst(raw, ["cancelNote", "cancellationNote", "cancelRemark"]));
    const dmsNote = str(pickFirst(raw, ["note", "notes", "remark", "customerNote", "description"]));

    const maDatHen = str(
      pickFirst(raw, [
        "appointmentNumber",
        "serviceAppointmentNumber",
        "bookingNumber",
        "appointmentCode",
        "code",
        "number",
      ])
    );
    const bienSo = str(
      pickFirst(raw, ["licensePlate", "plateNumber", "vehicle.licensePlate", "vehicle.plateNumber", "asset.licensePlate"])
    );
    const khachHang = str(
      pickFirst(raw, [
        "customerName",
        "customer.fullName",
        "customer.name",
        "contactName",
        "bookedByName",
        "bookedBy",
      ])
    );
    const sdt = str(
      pickFirst(raw, [
        "customerPhone",
        "customerPhoneNumber",
        "phoneNumber",
        "phone",
        "contactPhone",
        "customer.phone",
        "customer.phoneNumber",
        "customer.mobile",
      ])
    );
    if (!maDatHen && !bienSo && !khachHang && !sdt) return null;

    return {
      maDatHen,
      trangThai: str(pickFirst(raw, ["status", "appointmentStatus", "state"])),
      bienSo,
      vin: str(pickFirst(raw, ["vin", "vehicle.vin", "asset.vin"])),
      model: str(
        pickFirst(raw, [
          "vehicleModelName",
          "modelName",
          "vehicleModel",
          "vehicle.modelName",
          "vehicle.model",
          "carModel",
        ])
      ),
      khachHang,
      sdt,
      ngayTaoHen: createdP.date,
      thoiDiemDen: arrivedP.date,
      gocNgay: doiGoc ? origP.date : "",
      gocGio: doiGoc ? origP.time : "",
      ngayDatHen: startP.date,
      gio: startP.time,
      cvdv: str(
        pickFirst(raw, [
          "serviceAdvisorName",
          "advisorName",
          "serviceAdvisor.fullName",
          "serviceAdvisor.name",
          "advisor.fullName",
          "advisor.name",
        ])
      ),
      ngayCapNhat: updatedP.date,
      lenhSC: str(
        pickFirst(raw, ["workOrderNumber", "workOrder.workOrderNumber", "workOrder.code", "roNumber"])
      ),
      bookingSource: str(
        pickFirst(raw, ["bookingSource", "sourceName", "source", "bookingChannel", "channel"])
      ),
      serviceType: str(
        pickFirst(raw, ["serviceTypeName", "serviceType.name", "serviceType", "serviceTypeCode", "appointmentType"])
      ),
      cancelReason,
      cancelNote,
      ghichu: dmsNote,
    };
  }

  async function scanServiceAppointments(options = {}) {
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    const client = options.client;
    if (!client) throw new Error("Thiếu DMS client để quét lịch hẹn.");
    const maxPages = Math.max(1, Number(options.maxPages || 6));
    const pageDelayMs = Number(options.pageDelayMs ?? 300);

    let winningEndpoint = "";
    let firstPageItems = [];
    let sessionExpired = false;

    for (const ep of APPT_CANDIDATE_ENDPOINTS) {
      try {
        onProgress(`Đang dò lịch hẹn tại ${ep}...`);
        const payload = await client.get(ep, { page: 1, limit: 50 }, { retry429Max: 1 });
        const parsed = extractList(payload);
        if (parsed && Array.isArray(parsed.items)) {
          winningEndpoint = ep;
          firstPageItems = parsed.items;
          break;
        }
      } catch (err) {
        if (err && (err.status === 401 || err.status === 403)) {
          sessionExpired = true;
          break;
        }
      }
    }

    if (!winningEndpoint || sessionExpired) {
      return { endpoint: winningEndpoint, items: [], rawCount: 0, sessionExpired };
    }

    let rawItems = firstPageItems;
    try {
      const allPages = await client.getAllPages(
        winningEndpoint,
        {},
        {
          maxPages,
          limit: 50,
          pageDelayMs,
          stopOnRateLimit: true,
          onProgress: ({ page, totalCollected }) =>
            onProgress(`Lịch hẹn (${winningEndpoint}): trang ${page} (${totalCollected} lịch)...`),
        }
      );
      if (Array.isArray(allPages.items) && allPages.items.length >= rawItems.length) {
        rawItems = allPages.items;
      }
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) sessionExpired = true;
    }

    const items = rawItems.map(normalizeDmsAppointment).filter(Boolean);
    return {
      endpoint: winningEndpoint,
      items,
      rawCount: rawItems.length,
      sessionExpired,
    };
  }

  async function syncAppointmentsOnly(options = {}) {
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    let chosenFetchFn = null;
    if (options.useNativeFetch) {
      chosenFetchFn = typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null;
    } else if (typeof options.fetchFn === "function") {
      chosenFetchFn = options.fetchFn;
    } else {
      const bridge = await detectBridge(450);
      if (!bridge) {
        const err = new Error("Chưa cài Cầu nối DMS (dms-bridge.user.js) trên trình duyệt này.");
        err.code = "BRIDGE_NOT_INSTALLED";
        throw err;
      }
      chosenFetchFn = bridgeFetch;
    }
    const client = createDmsClient({
      baseUrl: CONFIG?.api?.baseUrl,
      pageLimit: 50,
      maxConcurrency: 2,
      retry429Max: 2,
      retry429BaseDelayMs: Number(options.retry429BaseDelayMs ?? 2000),
      pageDelayMs: Number(options.pageDelayMs ?? 300),
      fetchFn: chosenFetchFn,
    });
    const res = await scanServiceAppointments({ client, onProgress, maxPages: options.maxPages || 6, pageDelayMs: options.pageDelayMs });
    if (res.sessionExpired) {
      const authErr = new Error("Phiên đăng nhập VinFast DMS đã hết hạn hoặc chưa đăng nhập.");
      authErr.code = "DMS_AUTH_REQUIRED";
      throw authErr;
    }
    return res;
  }

  // ========================================================================
  // ACCOUNTING DMS SNAPSHOT & FAST SYNC (CHỈ ĐỌC GET — không chứa SĐT/PII KH)
  // ========================================================================
  function normalizeWcsForAccounting(raw) {
    if (!raw || typeof raw !== "object") return null;
    const str = (v) => (v == null ? "" : String(v).trim());
    const wcsNumber = str(pickFirst(raw, ["submissionNumber", "wcsNumber", "code", "number", "id"]));
    if (!wcsNumber) return null;
    const rawStatus = str(pickFirst(raw, ["status", "submissionStatus", "approvalStatus", "paymentStatus", "state"]));
    const statusUp = rawStatus.toUpperCase();
    let statusLabel = rawStatus || "Đang xử lý";
    if (/PAID|SETTLED|COMPLETED/i.test(statusUp)) statusLabel = "VF Đã thanh toán";
    else if (/APPROVED|ACCEPT/i.test(statusUp)) statusLabel = "VF Đã phê duyệt";
    else if (/SUBMIT|PENDING|REVIEW/i.test(statusUp)) statusLabel = "Chờ VF duyệt / TT";
    else if (/REJECT|RETURN|DECLIN/i.test(statusUp)) statusLabel = "Bị trả về / Từ chối";
    else if (/DRAFT/i.test(statusUp)) statusLabel = "Bản nháp";

    const lines = pickFirst(raw, ["lines", "warrantyClaims", "claims", "claimItems", "items"]) || [];
    const claimCount =
      Number(pickFirst(raw, ["claimCount", "totalClaims", "numberOfClaims", "lineCount"])) ||
      (Array.isArray(lines) ? lines.length : 0);

    const totalAmount =
      Math.round(
        Number(
          pickFirst(raw, [
            "totalAmountInclTax",
            "totalApprovedAmountInclTax",
            "totalRequestedAmountInclTax",
            "totalAmount",
            "requestedAmount",
            "totalAmountExclTax",
            "amount",
            "grandTotal",
          ])
        ) || 0
      );
    const approvedAmount =
      Math.round(
        Number(
          pickFirst(raw, [
            "approvedAmountInclTax",
            "approvedAmount",
            "totalApprovedAmount",
            "paidAmount",
            "settledAmount",
          ])
        ) || 0
      );

    const createdP = toVnDateParts(pickFirst(raw, ["submittedAt", "submissionDate", "createdAt", "createdDate", "updatedAt"]));
    const period = str(pickFirst(raw, ["period", "submissionPeriod", "billingMonth", "month"])) || (createdP.date ? createdP.date.slice(0, 7) : "");

    return {
      wcsNumber,
      status: rawStatus,
      statusLabel,
      claimCount,
      totalAmount,
      approvedAmount: approvedAmount || (/APPROVED|PAID|SETTLED/i.test(statusUp) ? totalAmount : 0),
      date: createdP.date || "",
      period,
    };
  }

  function normalizePoForAccounting(raw) {
    if (!raw || typeof raw !== "object") return null;
    const norm = normalizePartOrderRecord(raw, CONFIG);
    if (!norm || !norm.orderNumber || norm.orderNumber === MISSING_DATA_LABEL) return null;

    let totalAmount =
      Number(
        pickFirst(raw, [
          "totalAmountInclTax",
          "grandTotal",
          "totalAmount",
          "totalCost",
          "totalValue",
          "totalPrice",
          "totalAmountExclTax",
          "subTotal",
          "amount",
        ])
      ) || 0;

    if (!totalAmount) {
      const rawLines = pickFirst(raw, ["items", "orderItems", "lineItems", "partOrderItems", "parts", "details"]) || [];
      if (Array.isArray(rawLines) && rawLines.length > 0) {
        totalAmount = rawLines.reduce((sum, li) => {
          const lineAmt = Number(pickFirst(li, ["totalAmountInclTax", "totalAmount", "totalPrice", "lineTotal", "amount", "extendedPrice"])) || 0;
          if (lineAmt > 0) return sum + lineAmt;
          const price = Number(pickFirst(li, ["unitPriceInclTax", "unitPrice", "price", "cost", "dealerPrice"])) || 0;
          const qty = Number(pickFirst(li, ["orderedQty", "quantity", "qty", "requestedQuantity"])) || 1;
          return sum + price * qty;
        }, 0);
      }
    }

    const dtP = toVnDateParts(pickFirst(raw, ["receivedAt", "deliveredAt", "orderDate", "createdAt", "orderedAt"]));
    const rawStatus = String(pickFirst(raw, ["status", "orderStatus", "poStatus", "deliveryStatus"]) || norm.statusGroup || "").trim();
    const statusMap = {
      RECEIVED: "Đã nhập kho",
      DELIVERED: "Đã giao",
      PARTIAL: "Giao một phần",
      BACKORDER: "Đang Backorder",
      IN_TRANSIT: "Đang vận chuyển",
      ORDERED: "Đã đặt hàng",
      OPEN: "Đang mở",
      CANCELLED: "Đã hủy",
    };

    return {
      poNumber: norm.orderNumber,
      orderType: norm.orderType || "NORMAL",
      orderTypeLabel: norm.orderTypeLabel || norm.orderType || "Đơn thường",
      status: rawStatus,
      statusLabel: statusMap[norm.statusGroup] || rawStatus || "Đang xử lý",
      date: dtP.date || "",
      workOrderNumber: norm.workOrderNumber || "",
      plate: norm.licensePlate || "",
      itemCount: Array.isArray(norm.items) ? norm.items.length : 0,
      partSummary: Array.isArray(norm.items) && norm.items.length > 0
        ? norm.items.slice(0, 2).map((i) => i.partName || i.partCode).filter(Boolean).join("; ")
        : "",
      totalAmount: Math.round(totalAmount),
      supplier: String(pickFirst(raw, ["supplierName", "vendorName", "warehouseName"]) || "VinFast Phụ tùng").trim(),
    };
  }

  function buildAccountingDmsSnapshot({ enrichedWos = [], rawWcsList = [], rawPartOrders = [], revReport = null, vehicleStock = null } = {}) {
    const vatRate = Number(CONFIG?.revenueReport?.vatRate ?? 0.08);
    const seenWo = new Set();
    const settledWos = [];

    for (const rawWo of Array.isArray(enrichedWos) ? enrichedWos : []) {
      const cls = classifyWorkOrderRevenue(rawWo, CONFIG);
      if (!cls || !cls.workOrderNumber) continue;
      const key = String(cls.workOrderNumber).trim().toUpperCase();
      if (seenWo.has(key)) continue;
      seenWo.add(key);

      const netAmount = Math.round(Number(cls.revTotal) || 0);
      if (netAmount <= 0) continue;

      const rawGross = Number(
        pickFirst(rawWo, ["totalAmountInclTax", "totalInclTax", "grandTotal", "finalAmount"])
      ) || 0;
      const partsAmount = Math.round(
        (Number(cls.revWarrantyParts) || 0) +
        (Number(cls.revRepairParts) || 0) +
        (Number(cls.revBodyPaintParts) || 0)
      );
      const laborAmount = Math.round(
        (Number(cls.revWarrantyLabor) || 0) +
        (Number(cls.revRepairLabor) || 0) +
        (Number(cls.revBodyPaintLabor) || 0)
      );
      const grossAmount = rawGross >= netAmount ? Math.round(rawGross) : Math.round(netAmount * (1 + vatRate));

      settledWos.push({
        woNumber: cls.workOrderNumber,
        date: cls.ymd || "",
        plate: cls.licensePlate || "",
        vin: cls.vin || "",
        cvdv: cls.cvdvFullName && cls.cvdvFullName !== MISSING_DATA_LABEL ? cls.cvdvFullName : "",
        category: cls.primaryVisit || "REPAIR",
        revWarranty: Math.round(Number(cls.revWarranty) || 0),
        revRepair: Math.round(Number(cls.revRepair) || 0),
        revBodyPaint: Math.round(Number(cls.revBodyPaint) || 0),
        revInternal: Math.round(Number(cls.revInternal) || 0),
        partsAmount,
        laborAmount,
        netAmount,
        grossAmount,
        vatRatePct: Math.round(vatRate * 100),
      });
    }

    settledWos.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.woNumber).localeCompare(String(a.woNumber)));

    const wcsSubmissions = (Array.isArray(rawWcsList) ? rawWcsList : [])
      .map(normalizeWcsForAccounting)
      .filter(Boolean)
      .slice(0, 40);

    const purchaseOrders = (Array.isArray(rawPartOrders) ? rawPartOrders : [])
      .map(normalizePoForAccounting)
      .filter(Boolean)
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 60);

    const receivables = Array.isArray(vehicleStock?.receivableList)
      ? vehicleStock.receivableList.slice(0, 60).map((r) => ({
          orderNumber: String(r.orderNumber || r.vin || "—"),
          vin: String(r.vin || ""),
          model: String(r.model || "—"),
          statusLabel: String(r.statusLabel || "—"),
          amount: Math.round(Number(r.amount) || 0),
          outstandingAmount: Math.round(Number(r.outstandingAmount) || 0),
        }))
      : [];

    return {
      syncedAt: new Date().toISOString(),
      settledWos: settledWos.slice(0, 250),
      wcsSubmissions,
      purchaseOrders,
      receivables,
      revenueSummary: revReport
        ? {
            reportDate: revReport.reportDate || "",
            day: revReport.day || {},
            mtd: revReport.mtd || {},
            cvdv: revReport.cvdv || {},
          }
        : null,
    };
  }

  /**
   * Quét nhanh riêng dữ liệu DMS cho Kế toán (3 bước, bỏ qua ảnh WC/WT & lịch hẹn):
   * 1) WO đã quyết toán + Doanh thu tháng, 2) Bảng kê Bảo hành WCS, 3) Đơn đặt hàng Phụ tùng (PO) + Công nợ bán hàng.
   */
  async function syncAccountingOnly(options = {}) {
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    let chosenFetchFn = null;
    if (options.useNativeFetch) {
      chosenFetchFn = typeof options.fetchFn === "function"
        ? options.fetchFn
        : (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);
    } else if (typeof options.fetchFn === "function") {
      chosenFetchFn = options.fetchFn;
    } else {
      const bridge = await detectBridge(450);
      if (!bridge) {
        const err = new Error("Chưa cài Cầu nối DMS (dms-bridge.user.js) trên trình duyệt này.");
        err.code = "BRIDGE_NOT_INSTALLED";
        throw err;
      }
      chosenFetchFn = bridgeFetch;
    }

    const client = createDmsClient({
      baseUrl: CONFIG?.api?.baseUrl,
      pageLimit: CONFIG?.api?.pageLimit || 50,
      maxConcurrency: 2,
      retry429Max: 3,
      retry429BaseDelayMs: Number(options.retry429BaseDelayMs ?? 2500),
      pageDelayMs: Number(options.pageDelayMs ?? 350),
      fetchFn: chosenFetchFn,
    });

    onProgress("🔑 Đang kiểm tra phiên VinFast DMS...");
    try {
      await client.get("warranty/claims", { page: 1, limit: 1 }, { retry429Max: 1 });
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        const authErr = new Error("Phiên đăng nhập VinFast DMS đã hết hạn hoặc chưa đăng nhập.");
        authErr.code = "DMS_AUTH_REQUIRED";
        authErr.status = err.status;
        throw authErr;
      }
      throw err;
    }

    let sessionExpired = false;
    let rateLimited = false;
    const errors = [];

    // Bước 1: WO đã quyết toán & Doanh thu tháng
    onProgress("1/3 💰 Đang quét WO đã quyết toán & Doanh thu tháng...");
    let revRes = null;
    try {
      revRes = await scanDailyRevenueData({
        config: CONFIG,
        client,
        pageDelayMs: Number(options.pageDelayMs ?? 400),
        detailDelayMs: Number(options.detailDelayMs ?? 120),
        onProgress: (m) => onProgress("1/3 " + m),
      });
      if (revRes?.sessionExpired) sessionExpired = true;
      if (revRes?.rateLimited) rateLimited = true;
    } catch (err) {
      if (err?.status === 401) sessionExpired = true;
      else errors.push({ step: "revenue", message: err?.message || String(err) });
    }

    // Bước 2: Bảng kê Bảo hành WCS
    let rawWcsList = [];
    if (!sessionExpired) {
      onProgress("2/3 📑 Đang đọc Bảng kê Bảo hành WCS...");
      try {
        const wcsPage = await client.getClaimSubmissionsPage({ page: 1, limit: 30 });
        rawWcsList = extractList(wcsPage).items || [];
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "wcs", message: err?.message || String(err) });
      }
    }

    // Bước 3: Đơn đặt Phụ tùng (PO) + Công nợ bán hàng (nếu có)
    let partsRes = null;
    let vehRes = null;
    if (!sessionExpired) {
      onProgress("3/3 📦 Đang đọc Đơn mua Phụ tùng (PO) & Công nợ đối chiếu...");
      try {
        partsRes = await scanPartsOrders({
          config: CONFIG,
          client,
          rawWoList: revRes?.enrichedWos || [],
          onProgress: (m) => onProgress("3/3 " + m),
        });
        if (partsRes?.discovery?.sessionExpired) sessionExpired = true;
      } catch (err) {
        if (err?.status === 401) sessionExpired = true;
        else errors.push({ step: "parts", message: err?.message || String(err) });
      }
      if (!sessionExpired) {
        try {
          vehRes = await scanVehicleStock({
            config: CONFIG,
            client,
            maxPages: 2,
            pageDelayMs: Number(options.pageDelayMs ?? 300),
            onProgress: () => {},
          });
        } catch (_) {
          // Không chặn nếu tài khoản kế toán không có quyền xem kho xe bán hàng
        }
      }
    }

    if (sessionExpired && !(revRes?.enrichedWos?.length) && !rawWcsList.length && !(partsRes?.rawOrders?.length)) {
      const authErr = new Error("Phiên đăng nhập VinFast DMS đã hết hạn giữa chừng.");
      authErr.code = "DMS_AUTH_REQUIRED";
      throw authErr;
    }

    const accountingDms = buildAccountingDmsSnapshot({
      enrichedWos: revRes?.enrichedWos || [],
      rawWcsList,
      rawPartOrders: partsRes?.rawOrders || [],
      revReport: revRes?.report || null,
      vehicleStock: vehRes?.analysis || null,
    });

    return {
      accountingDms,
      dailyRevenue: revRes?.report || null,
      sessionExpired,
      rateLimited,
      errors,
      stats: {
        accountingWoCount: accountingDms.settledWos.length,
        accountingWcsCount: accountingDms.wcsSubmissions.length,
        accountingPoCount: accountingDms.purchaseOrders.length,
        receivableCount: accountingDms.receivables.length,
      },
    };
  }

  async function backupToGist({ token, gistId, payload }) {
    // Tuyệt đối không đẩy danh sách Lịch hẹn (có tên + SĐT KH) lên GitHub Gist
    const safePayload = payload && typeof payload === "object" ? Object.assign({}, payload) : payload;
    if (safePayload && "serviceAppointments" in safePayload) {
      delete safePayload.serviceAppointments;
    }
    return pushSnapshotToGist({ token, gistId, payload: safePayload });
  }

  const engineApi = {
    version: "1.9.0-direct-kt",
    config: CONFIG,
    hasDirectBridgeSync,
    detectBridge,
    consumeStoredPayload,
    syncAllFromDms,
    syncAppointmentsOnly,
    syncAccountingOnly,
    backupToGist,
  };
  if (typeof window !== "undefined") window.S42001DmsEngine = engineApi;
  if (typeof globalThis !== "undefined") globalThis.S42001DmsEngine = engineApi;
})();
