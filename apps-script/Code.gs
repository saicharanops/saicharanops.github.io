/**
 * Portfolio contact form backend (Google Apps Script).
 *
 * Paste this into Extensions → Apps Script of a Google Sheet, then deploy it
 * as a web app (see CONTACT-FORM-SETUP.md). Each form submission:
 *   1. adds a row to the "Inquiries" tab, with a Status dropdown for tracking;
 *   2. emails the sheet owner, with Reply-To set to the person who wrote in.
 *
 * Nothing here needs editing. The notification goes to the Google account that
 * deploys the script. To send it somewhere else, set NOTIFY_TO below.
 */

const NOTIFY_TO = '';            // leave empty to use the deploying account's address
const SHEET_ID = '';             // for a standalone script: the ID from the sheet's URL (/d/<ID>/edit)
const SHEET_NAME = 'Inquiries';
const HEADERS = ['Received', 'Reference', 'Status', 'Name', 'Email', 'Company',
                 'Where it runs', 'What they need', 'Timeline', 'Message', 'Page', 'Notes'];
const STATUSES = ['New', 'Replied', 'In discussion', 'Won', 'Closed'];
const LIMITS = { name: 100, email: 200, company: 150, cloud: 60, service: 80,
                 timeline: 60, message: 5000, page: 200 };

function doPost(e) {
  const p = (e && e.parameter) || {};

  // Spam guards: hidden honeypot field, and forms submitted in under 3 seconds.
  if (p.website || Number(p.elapsed || 0) < 3) return json_({ ok: true });

  const d = {};
  Object.keys(LIMITS).forEach(function (k) {
    d[k] = String(p[k] || '').trim().slice(0, LIMITS[k]);
  });
  if (!d.name || d.message.length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
    return json_({ ok: false, error: 'invalid' });
  }

  // Ignore repeat submissions from the same address within two minutes.
  const cache = CacheService.getScriptCache();
  const key = 'sent:' + d.email.toLowerCase();
  if (cache.get(key)) return json_({ ok: true });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return json_({ ok: false, error: 'busy' });
  try {
    const sheet = getSheet_();
    const ref = 'REQ-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMdd') +
                '-' + String(sheet.getLastRow()).padStart(3, '0');
    sheet.appendRow([new Date(), ref, 'New', safe_(d.name), safe_(d.email), safe_(d.company),
                     safe_(d.cloud), safe_(d.service), safe_(d.timeline), safe_(d.message),
                     safe_(d.page), '']);

    const to = NOTIFY_TO || Session.getEffectiveUser().getEmail();
    MailApp.sendEmail({
      to: to,
      replyTo: d.email,
      name: 'Portfolio contact form',
      subject: 'New project request ' + ref + ': ' + d.name + (d.company ? ' (' + d.company + ')' : ''),
      body: [
        'New request from your portfolio site.',
        '',
        'Reference:     ' + ref,
        'Name:          ' + d.name,
        'Email:         ' + d.email,
        'Company:       ' + (d.company || '-'),
        'Where it runs: ' + d.cloud,
        'What they need:' + ' ' + d.service,
        'Timeline:      ' + d.timeline,
        '',
        'Message:',
        d.message,
        '',
        'Reply to this email to answer them directly.',
        'Track it in your sheet: ' + ss_().getUrl()
      ].join('\n')
    });

    cache.put(key, '1', 120);
    return json_({ ok: true, id: ref });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

/** A quick health check: opening the web-app URL in a browser shows this. */
function doGet() {
  return json_({ ok: true, service: 'portfolio contact form' });
}

/** Run once from the editor to create the tab and grant permissions. */
function setup() {
  getSheet_();
}

function ss_() {
  return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_() {
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME, 0);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight('bold').setBackground('#0b1220').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(10, 420);
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm');
    sheet.getRange('J:J').setWrap(true);
    const rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build();
    sheet.getRange(2, 3, 1000, 1).setDataValidation(rule);
    const range = sheet.getRange('C2:C1000');
    sheet.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('New').setBackground('#fff4d6').setRanges([range]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Won').setBackground('#d9f7e8').setRanges([range]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Closed').setBackground('#eeeeee').setRanges([range]).build()
    ]);
  }
  return sheet;
}

/** Stop a value from being read as a spreadsheet formula. */
function safe_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
