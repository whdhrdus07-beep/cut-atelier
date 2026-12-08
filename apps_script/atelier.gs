/**
 * Cut Atelier 레시피 - Apps Script 웹 앱
 *
 * cut-atelier 의 index.html 이 이 스크립트에서 레시피를 읽고(GET), 새 코드를 씁니다(POST).
 * free-hub 의 archive.gs 와 같은 방식이에요.
 *
 * 준비 (한 번만)
 * 1. 구글 시트 「Cut Atelier 레시피」를 엽니다.
 *    https://docs.google.com/spreadsheets/d/1GOJVMjmUNXNnHUTbZhhy90Nom3zjKPsUPIlQggDEhG8/edit
 * 2. 확장 프로그램 > Apps Script 를 엽니다.
 * 3. 기본으로 들어 있는 Code.gs 내용을 모두 지우고 이 파일 내용을 그대로 붙여 넣고 저장합니다.
 * 4. 아래 ▼ 비밀코드 칸의 '여기에_원하는_핀번호' 를 원하는 숫자·글자로 바꿉니다. (예: '4821')
 * 5. 배포 > 새 배포 > 유형: 웹 앱
 *    - 설명: atelier
 *    - 다음 사용자 인증 정보로 실행: 나
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 6. 나온 웹 앱 주소(.../exec)를 cut-atelier 화면의 「시트 연결」에 붙여 넣고 비밀코드를 넣습니다.
 *
 * 시트 구조 (시트1)
 *   A id | B title | C tool | D category | E property | F desc | G code | H note | I createdAt
 *   머리글 이름을 보고 열을 찾기 때문에 열 순서를 바꿔도 됩니다. (없는 열은 건너뜀)
 *
 * 읽기(GET)
 *   .../exec                 → 전체 레시피 목록 (누구나, 비밀코드 없이)
 *   .../exec?action=ping     → 살아 있는지 확인
 *   .../exec?callback=cb     → JSONP (스크립트 태그로 부를 때)
 *
 * 쓰기(POST, JSON 본문)
 *   { action: "add",    item: { id, title, tool, category, property, desc, code, note } }
 *   { action: "update", id, item: {...} }        또는 { action: "update", row, item: {...} }
 *   { action: "delete", id }                     또는 { action: "delete", row }
 *   모두 pin 이 필요합니다.
 *   같은 id 가 이미 있으면 add 는 새 줄을 만들지 않고 그 줄을 고칩니다(재전송해도 중복 없음).
 */

var SHEET_ID = '1GOJVMjmUNXNnHUTbZhhy90Nom3zjKPsUPIlQggDEhG8';
var SHEET_NAME = '시트1';
var HEADER_ROWS = 1;                 // 1행은 머리글
var COLUMNS = ['id', 'title', 'tool', 'category', 'property', 'desc', 'code', 'note', 'createdAt'];

/*  ▼▼▼  여기에만 비밀코드(핀번호)를 넣으면 됩니다  ▼▼▼
 *  아래 따옴표 안의 '여기에_원하는_핀번호' 를 지우고 원하는 숫자·글자로 바꾸세요. 예: '4821'
 *  이 칸이 그대로면 시트 쓰기 기능은 열리지 않아요 (pin_not_set).
 *  바꾼 뒤에는 꼭 배포 > 배포 관리 > 수정 > 버전: 새 버전 으로 다시 배포해 주세요.
 *  (같은 배포를 수정하면 /exec 주소가 그대로라 화면에 다시 넣을 필요가 없어요)
 *  스크립트 속성으로 따로 보관하고 싶으면 프로젝트 설정 > 스크립트 속성에
 *  이름 ATELIER_PIN, 값 (핀번호) 을 넣으면 이 줄보다 우선해서 쓰여요.
 */
var ATELIER_PIN = '여기에_원하는_핀번호';

var MAX = { title: 120, code: 20000, short: 200, note: 1000 };

/** 전체 레시피 목록. GET .../exec */
function doGet(e) {
  var params = (e && e.parameter) || {};
  try {
    var action = params.action || 'list';
    if (action === 'ping') return out_({ ok: true, pong: true, at: new Date().toISOString() }, params.callback);

    var data = list_();
    return out_({ ok: true, sheet: SHEET_NAME, items: data.items, count: data.items.length, updated: new Date().toISOString() }, params.callback);
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message ? err.message : err) }, params.callback);
  }
}

/** 추가 · 수정 · 삭제. POST 본문은 JSON 문자열. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = readBody_(e);
    var action = body.action || 'add';
    var bad = pinCheck_(body.pin);
    if (bad) return json_(bad);

    if (action === 'add' || action === 'save') return json_(save_(body));
    if (action === 'update') return json_(update_(body));
    if (action === 'delete') return json_(remove_(body));
    return json_({ ok: false, error: '알 수 없는 action: ' + action });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/** CORS 사전 요청이 와도 막히지 않게 열어 둡니다. */
function doOptions(e) {
  return ContentService.createTextOutput('').setMimeType(ContentService.MimeType.TEXT);
}

/** ───────── 읽기 ───────── */

function list_() {
  var sh = sheet_();
  var map = headerMap_(sh);
  var last = sh.getLastRow();
  var items = [];
  if (last > HEADER_ROWS) {
    var width = Math.max(sh.getLastColumn(), COLUMNS.length);
    var values = sh.getRange(HEADER_ROWS + 1, 1, last - HEADER_ROWS, width).getValues();
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      var item = {
        row: HEADER_ROWS + 1 + i,
        id: cell_(r, map, 'id'),
        title: cell_(r, map, 'title'),
        tool: cell_(r, map, 'tool') || 'ae',
        category: cell_(r, map, 'category'),
        property: cell_(r, map, 'property'),
        desc: cell_(r, map, 'desc'),
        code: cellRaw_(r, map, 'code'),
        note: cell_(r, map, 'note'),
        createdAt: stamp_(r[map.createdAt])
      };
      // 제목도 코드도 없는 빈 줄은 목록에서 뺍니다
      if (!item.title && !item.code) continue;
      items.push(item);
    }
  }
  items.reverse();  // 최근 것이 위로
  return { items: items };
}

/** ───────── 쓰기 ───────── */

function save_(body) {
  var it = clean_(body.item || body);
  if (!it.title) return { ok: false, error: '제목이 비어 있어요' };
  if (!it.code) return { ok: false, error: '코드가 비어 있어요' };

  var sh = sheet_();
  var map = headerMap_(sh);
  var found = it.id ? findById_(sh, map, it.id) : null;

  if (found) {
    // 같은 id 가 이미 있으면 그 줄을 고쳐요 (재전송해도 중복이 생기지 않음)
    writeRow_(sh, map, found.row, it, it.createdAt || found.createdAt);
    SpreadsheetApp.flush();
    return { ok: true, row: found.row, updated: true, item: pick_(it, found.row) };
  }

  var row = Math.max(sh.getLastRow(), HEADER_ROWS) + 1;
  writeRow_(sh, map, row, it, it.createdAt || stamp_(new Date()));
  SpreadsheetApp.flush();
  return { ok: true, row: row, added: true, item: pick_(it, row) };
}

function update_(body) {
  var it = clean_(body.item || body);
  if (!it.id) it.id = clip_(body.id, 80);
  var sh = sheet_();
  var map = headerMap_(sh);
  var found = null;
  if (body.row) found = { row: Number(body.row) };
  else if (it.id) found = findById_(sh, map, it.id);
  if (!found || !found.row || found.row <= HEADER_ROWS || found.row > sh.getLastRow()) {
    return { ok: false, error: '고칠 줄을 찾지 못했어요' };
  }
  var before = readRow_(sh, map, found.row);
  var merged = {};
  for (var k in before) merged[k] = before[k];
  for (var k2 in it) { if (it[k2] !== '' && it[k2] !== null && it[k2] !== undefined) merged[k2] = it[k2]; }
  writeRow_(sh, map, found.row, merged, merged.createdAt || before.createdAt);
  SpreadsheetApp.flush();
  return { ok: true, row: found.row, updated: true, item: pick_(merged, found.row) };
}

function remove_(body) {
  var sh = sheet_();
  var map = headerMap_(sh);
  var row = Number(body.row) || 0;
  if (!row && body.id) {
    var found = findById_(sh, map, String(body.id));
    row = found ? found.row : 0;
  }
  if (!row || row <= HEADER_ROWS || row > sh.getLastRow()) return { ok: false, error: '지울 줄을 찾지 못했어요' };
  var gone = readRow_(sh, map, row);
  sh.deleteRow(row);
  SpreadsheetApp.flush();
  return { ok: true, deleted: row, item: gone };
}

/** 항목을 한 줄에 씁니다. 머리글에 있는 열만 손대고, 모르는 열은 그대로 둬요. */
function writeRow_(sh, map, row, it, createdAt) {
  var width = Math.max(sh.getLastColumn(), COLUMNS.length);
  var values = [];
  var c;
  for (c = 0; c < width; c++) values.push('');
  // 이미 있는 줄이면 지금 값을 읽어 두고 바꿀 칸만 덮어써요
  if (row <= sh.getLastRow()) values = sh.getRange(row, 1, 1, width).getValues()[0];
  for (var i = 0; i < COLUMNS.length; i++) {
    var name = COLUMNS[i];
    if (!map[name]) continue;
    var col = Number(map[name]) - 1;
    if (col < 0 || col >= width) continue;
    if (name === 'createdAt') { if (createdAt) values[col] = createdAt; continue; }
    if (it[name] !== undefined && it[name] !== null) values[col] = it[name];
  }
  sh.getRange(row, 1, 1, width).setValues([values]);
}

function readRow_(sh, map, row) {
  var width = Math.max(sh.getLastColumn(), COLUMNS.length);
  var r = sh.getRange(row, 1, 1, width).getValues()[0];
  return {
    id: cell_(r, map, 'id'),
    title: cell_(r, map, 'title'),
    tool: cell_(r, map, 'tool') || 'ae',
    category: cell_(r, map, 'category'),
    property: cell_(r, map, 'property'),
    desc: cell_(r, map, 'desc'),
    code: cellRaw_(r, map, 'code'),
    note: cell_(r, map, 'note'),
    createdAt: stamp_(r[map.createdAt])
  };
}

function findById_(sh, map, id) {
  var last = sh.getLastRow();
  if (last <= HEADER_ROWS) return null;
  var width = Math.max(sh.getLastColumn(), COLUMNS.length);
  var ids = sh.getRange(HEADER_ROWS + 1, 1, last - HEADER_ROWS, width).getValues();
  var want = String(id).trim();
  for (var i = 0; i < ids.length; i++) {
    if (cell_(ids[i], map, 'id') === want) {
      var raw = ids[i];
      return {
        row: HEADER_ROWS + 1 + i,
        createdAt: stamp_(raw[map.createdAt])
      };
    }
  }
  return null;
}

/** 들어온 값을 다듬고 길이를 제한해요. */
function clean_(src) {
  src = src || {};
  var tool = String(src.tool || 'ae').trim();
  if (tool !== 'ae' && tool !== 'pr' && tool !== 'tip') tool = 'ae';
  return {
    id: clip_(src.id, 80),
    title: clip_(src.title, MAX.title),
    tool: tool,
    category: clip_(src.category, 40) || '익스프레션',
    property: clip_(src.property, 80),
    desc: clip_(src.desc, MAX.short),
    code: clip_(src.code, MAX.code),
    note: clip_(src.note, MAX.note),
    createdAt: clip_(src.createdAt, 40)
  };
}

function clip_(v, n) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/\r\n/g, '\n').trim().slice(0, n);
}

function pick_(it, row) {
  return {
    row: row,
    id: it.id, title: it.title, tool: it.tool, category: it.category,
    property: it.property, desc: it.desc, code: it.code, note: it.note,
    createdAt: it.createdAt
  };
}

/** ───────── 비밀코드 ───────── */

/**
 * 통과하면 null, 아니면 돌려줄 오류 JSON.
 *   pin_not_set  : 위쪽 ATELIER_PIN 을 아직 안 정했어요
 *   pin_mismatch : 적어 보낸 비밀코드가 달라요
 */
function pinCheck_(got) {
  var want = pin_();
  if (!want) return { ok: false, error: 'pin_not_set' };
  if (String(got === null || got === undefined ? '' : got).trim() !== want) return { ok: false, error: 'pin_mismatch' };
  return null;
}

/** 스크립트 속성 ATELIER_PIN 이 있으면 그걸, 없으면 위쪽 var ATELIER_PIN 을 씀. */
function pin_() {
  var fromProps = '';
  try { fromProps = PropertiesService.getScriptProperties().getProperty('ATELIER_PIN') || ''; } catch (ignore) {}
  var pin = String(fromProps || ATELIER_PIN || '').trim();
  if (pin === '여기에_원하는_핀번호') pin = '';   // 자리표시자 그대로면 아직 안 정한 것으로 봐요
  return pin;
}

/** ───────── 시트 도구 ───────── */

function sheet_(name) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(name || SHEET_NAME);
  if (!sheet) throw new Error('시트를 찾지 못했어요: ' + (name || SHEET_NAME));
  if (sheet.getLastRow() < HEADER_ROWS) {
    sheet.getRange(HEADER_ROWS, 1, 1, COLUMNS.length).setValues([COLUMNS]);
  }
  return sheet;
}

/** 머리글 이름 → 열 번호(1부터). 빠진 이름은 끝에 덧붙이고, 있던 순서는 건드리지 않아요. */
function headerMap_(sh) {
  var width = Math.max(sh.getLastColumn(), COLUMNS.length);
  var head = sh.getRange(HEADER_ROWS, 1, 1, width).getValues()[0];
  var map = {};
  for (var c = 0; c < head.length; c++) {
    var name = String(head[c]).trim();
    if (name) map[name] = c + 1;
  }
  // 빠진 머리글은 비어 있는 칸에 먼저 채우고, 자리가 없을 때만 끝에 덧붙여요.
  for (var i = 0; i < COLUMNS.length; i++) {
    if (map[COLUMNS[i]]) continue;
    var slot = -1;
    for (var j = 0; j < head.length; j++) {
      if (!String(head[j]).trim() && !usedCol_(map, j + 1)) { slot = j; break; }
    }
    if (slot < 0) { head.push(COLUMNS[i]); slot = head.length - 1; }
    head[slot] = COLUMNS[i];
    map[COLUMNS[i]] = slot + 1;
    sh.getRange(HEADER_ROWS, slot + 1).setValue(COLUMNS[i]);
  }
  return map;
}

function usedCol_(map, col) {
  for (var k in map) { if (Number(map[k]) === col) return true; }
  return false;
}

function cell_(row, map, name) {
  return text_(row[Number(map[name]) - 1]);
}

/** 코드는 줄바꿈을 살려야 해서 text_ 대신 그대로 문자열로 */
function cellRaw_(row, map, name) {
  var v = row[Number(map[name]) - 1];
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  }
  return String(v);
}

function readBody_(e) {
  if (e && e.postData && e.postData.contents) {
    var raw = e.postData.contents;
    try { return JSON.parse(raw); } catch (ignore) {}
    try {
      if (e.parameter && e.parameter.payload) return JSON.parse(e.parameter.payload);
    } catch (ignore2) {}
    throw new Error('본문을 읽지 못했어요');
  }
  if (e && e.parameter && e.parameter.payload) return JSON.parse(e.parameter.payload);
  return {};
}

function stamp_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  }
  return String(v).trim();
}

function text_(v) {
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  }
  return String(v).trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** callback 파라미터가 있으면 JSONP 로 감싸 돌려줍니다. */
function out_(obj, callback) {
  var name = String(callback || '').replace(/[^\w.$]/g, '').slice(0, 60);
  if (name) {
    return ContentService.createTextOutput(name + '(' + JSON.stringify(obj) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(obj);
}

/** 편의용: 앱에서 한 번 실행하면 머리글을 맞춰 둡니다. */
function ensureHeader() {
  var sh = sheet_();
  sh.getRange(HEADER_ROWS, 1, 1, COLUMNS.length).setValues([COLUMNS]);
}
