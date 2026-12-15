/**
 * Sembang Studio — order requests, manual approval, WhatsApp confirmation and private tracking.
 * Sheet tab: Orders. Run setupOrdersSheet() once after adding this script.
 *
 * Workflow:
 * 1. Customer submits the website form. A row is added with Approval = Pending and no Order ID.
 * 2. Studio reviews the request and changes Approval to Confirmed in the sheet.
 * 3. onEdit generates the next SS-YYYY-0001 ID and creates a WhatsApp message link.
 * 4. Studio clicks the WhatsApp Link cell to open the prefilled message and sends it.
 * 5. Customer can track the order using Order ID + phone number.
 */
const SHEET_NAME = 'Orders';
const HEADERS = [
  'Order ID', 'Customer', 'Phone', 'Item', 'Details', 'Approval', 'Status',
  'Order Date', 'Updated At', 'Expected Delivery', 'Note', 'WhatsApp Link'
];

function setupOrdersSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  const firstRow = sheet.getLastColumn() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0].map(v => String(v).trim()) : [];
  if (firstRow.every(v => !v)) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  } else {
    // Preserve existing data and headings; append only missing required columns.
    const existing = firstRow.map(v => v.toLowerCase());
    HEADERS.forEach(header => {
      if (!existing.includes(header.toLowerCase())) {
        const nextCol = sheet.getLastColumn() + 1;
        sheet.getRange(1, nextCol).setValue(header);
        existing.push(header.toLowerCase());
      }
    });
  }
  const finalHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0].map(v => v.trim());
  const phoneCol = finalHeaders.indexOf('Phone') + 1;
  if (phoneCol > 0) sheet.getRange(1, phoneCol, sheet.getMaxRows(), 1).setNumberFormat('@');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, sheet.getLastColumn());
}

function doPost(e) {
  try {
    const p = e.parameter || {};
    const customer = String(p.customer || '').trim();
    const phone = String(p.phone || '').trim();
    const item = String(p.item || '').trim();
    const details = String(p.details || '').trim();
    if (!customer || !phone || !item) return json({ ok: false, message: 'Please complete your name, phone number and project type.' });
    if (normalizePhone(phone).length !== 10) return json({ ok: false, message: 'Please enter a valid 10-digit phone number.' });

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return json({ ok: false, message: 'The Orders sheet is not set up. Run setupOrdersSheet() first.' });
    sheet.appendRow(['', customer, phone, item, details, 'Pending', 'Awaiting confirmation', new Date(), new Date(), '', '', '']);
    return json({ ok: true, message: 'Your request has been received.' });
  } catch (err) {
    return json({ ok: false, message: 'Unable to save your request. Please try again.' });
  }
}

// Simple spreadsheet edit trigger. When an admin changes Approval to Confirmed,
// this generates an ID once and creates a click-to-send WhatsApp message link.
function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_NAME || e.range.getRow() < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0].map(h => h.trim());
  const approvalCol = headers.indexOf('Approval') + 1;
  if (e.range.getColumn() !== approvalCol || String(e.value || '').trim().toLowerCase() !== 'confirmed') return;

  const rowNum = e.range.getRow();
  const lock = LockService.getDocumentLock();
  lock.waitLock(10000);
  try {
    const row = sheet.getRange(rowNum, 1, 1, headers.length).getDisplayValues()[0];
    const idx = name => headers.indexOf(name);
    let orderId = row[idx('Order ID')];
    if (!orderId) {
      orderId = nextOrderId_(sheet, idx('Order ID') + 1);
      sheet.getRange(rowNum, idx('Order ID') + 1).setValue(orderId);
    }
    const customer = row[idx('Customer')];
    const phone = row[idx('Phone')];
    const item = row[idx('Item')];
    const statusCell = sheet.getRange(rowNum, idx('Status') + 1);
    if (!statusCell.getValue() || statusCell.getValue() === 'Awaiting confirmation') statusCell.setValue('Order received');
    sheet.getRange(rowNum, idx('Updated At') + 1).setValue(new Date());
    const internationalPhone = toWhatsAppPhone_(phone);
    const message = `Hi ${customer}, your order with Sembang Studio is confirmed!\n\nYour Order ID: ${orderId}\nItem: ${item}\n\nKeep this ID safe. You can track your order using this ID and your registered phone number. Thank you for choosing Sembang Studio!`;
    const waUrl = 'https://wa.me/' + internationalPhone + '?text=' + encodeURIComponent(message);
    sheet.getRange(rowNum, idx('WhatsApp Link') + 1).setFormula(`=HYPERLINK("${waUrl}","Send WhatsApp confirmation")`);
  } finally {
    lock.releaseLock();
  }
}

function nextOrderId_(sheet, orderIdCol) {
  const year = new Date().getFullYear();
  const lastRow = sheet.getLastRow();
  const ids = lastRow > 1 ? sheet.getRange(2, orderIdCol, lastRow - 1, 1).getDisplayValues().flat() : [];
  let max = 0;
  ids.forEach(id => {
    const match = String(id).match(new RegExp('^SS-' + year + '-(\\d+)$'));
    if (match) max = Math.max(max, Number(match[1]));
  });
  return `SS-${year}-${String(max + 1).padStart(4, '0')}`;
}

function doGet(e) {
  const orderId = String((e.parameter.orderId || '')).trim().toLowerCase();
  const phone = normalizePhone(e.parameter.phone || '');
  if (!orderId || !phone) return json({ ok: false, message: 'Enter your order ID and phone number.' });
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return json({ ok: false, message: 'Order sheet is not configured.' });
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return json({ ok: false, message: 'No confirmed orders are available yet.' });
  const headers = values[0].map(h => String(h).trim().toLowerCase());
  const col = name => headers.indexOf(name.toLowerCase());
  const required = ['order id', 'phone', 'customer', 'item', 'status', 'updated at', 'expected delivery', 'note', 'approval'];
  if (required.some(name => col(name) === -1)) return json({ ok: false, message: 'The Orders sheet headers are incomplete. Run setupOrdersSheet().' });

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (String(row[col('approval')]).trim().toLowerCase() === 'confirmed' &&
        String(row[col('order id')]).trim().toLowerCase() === orderId && normalizePhone(row[col('phone')]) === phone) {
      return json({ ok: true, order: {
        orderId: row[col('order id')], customer: row[col('customer')], item: row[col('item')],
        status: row[col('status')], updatedAt: row[col('updated at')],
        expected: row[col('expected delivery')], note: row[col('note')]
      }});
    }
  }
  return json({ ok: false, message: 'We could not find a confirmed order matching those details.' });
}

function normalizePhone(value) {
  return String(value).replace(/\D/g, '').slice(-10);
}

function toWhatsAppPhone_(value) {
  const digits = String(value).replace(/\D/g, '');
  return digits.length === 10 ? '91' + digits : digits;
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
