/**
 * 어와나 달란트 파티 암송판 - 저장 서버 (Google Apps Script)
 * 이 스크립트는 구글 시트에 붙여서 '웹 앱'으로 배포합니다. (README 참고)
 * - 명단: '지급 달란트' 탭의 B열(부서), C열(이름)을 읽기만 합니다.
 * - 기록: '암송기록' 탭에 체크 1회당 한 줄을 추가합니다. (없으면 자동 생성)
 * - 현장 추가 명단: '추가명단' 탭에 저장합니다. (없으면 자동 생성)
 */
var ROSTER_SHEET = '지급 달란트';
var LOG_SHEET = '암송기록';
var EXTRA_SHEET = '추가명단';
var DEPTS = ['커비스', '스팍스', '티앤티'];

function doGet(e) {
  return json_(state_());
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var dept = clean_(body.dept), name = clean_(body.name);
    if (body.action === 'add') {
      if (DEPTS.indexOf(dept) < 0 || !name) return json_({ ok: false, error: 'bad_input' });
      var id = clean_(body.id) || Utilities.getUuid();
      sheet_(LOG_SHEET, ['id', '시간', '부서', '이름', '횟수', '담당 스텝'])
        .appendRow([id, new Date(), dept, name, 1, clean_(body.staff)]);
    } else if (body.action === 'del') {
      var sh = sheet_(LOG_SHEET, ['id', '시간', '부서', '이름', '횟수', '담당 스텝']);
      var ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
      for (var i = ids.length - 1; i >= 1; i--) {
        if (String(ids[i][0]) === String(body.id)) { sh.deleteRow(i + 1); break; }
      }
    } else if (body.action === 'addName') {
      if (DEPTS.indexOf(dept) < 0 || !name) return json_({ ok: false, error: 'bad_input' });
      sheet_(EXTRA_SHEET, ['부서', '이름', '추가 시간']).appendRow([dept, name, new Date()]);
    } else {
      return json_({ ok: false, error: 'unknown_action' });
    }
  } finally {
    lock.releaseLock();
  }
  return json_(state_());
}

function state_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var roster = [];
  var rs = ss.getSheetByName(ROSTER_SHEET);
  if (rs) {
    rs.getRange(1, 2, rs.getLastRow(), 2).getValues().forEach(function (r) {
      var d = clean_(r[0]), n = clean_(r[1]);
      if (DEPTS.indexOf(d) >= 0 && n && n !== '이름') roster.push({ dept: d, name: n });
    });
  }
  var es = ss.getSheetByName(EXTRA_SHEET);
  if (es && es.getLastRow() > 1) {
    es.getRange(2, 1, es.getLastRow() - 1, 2).getValues().forEach(function (r) {
      var d = clean_(r[0]), n = clean_(r[1]);
      if (DEPTS.indexOf(d) >= 0 && n) roster.push({ dept: d, name: n, extra: true });
    });
  }
  var checks = [];
  var ls = ss.getSheetByName(LOG_SHEET);
  if (ls && ls.getLastRow() > 1) {
    ls.getRange(2, 1, ls.getLastRow() - 1, 6).getValues().forEach(function (r) {
      if (!r[0]) return;
      checks.push({ id: String(r[0]), at: r[1] instanceof Date ? r[1].getTime() : 0, dept: String(r[2]), name: String(r[3]), n: Number(r[4]) || 1, staff: String(r[5] || '') });
    });
  }
  return { ok: true, roster: roster, checks: checks, now: Date.now() };
}

function sheet_(title, header) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(title);
  if (!sh) { sh = ss.insertSheet(title); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}
function clean_(v) { return String(v == null ? '' : v).trim().slice(0, 20); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
