// Local-only application exports. Never upload the file or password.
const utf8 = new TextEncoder();
const magic = utf8.encode('NXCSV1');
const maxBytes = 32 * 1024 * 1024;
const headerSize = magic.length + 16 + 12;
export const maxFileSize = maxBytes + headerSize + 16;

async function fileKey(password, salt, usage) {
  if (typeof password !== 'string' || password.trim().length < 14 || password.length > 256) {
    throw new Error('Use a passphrase of 14 to 256 characters.');
  }
  const bytes = utf8.encode(password);
  try {
    const raw = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
    return await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
      raw, { name: 'AES-GCM', length: 256 }, false, [usage]
    );
  } finally {
    bytes.fill(0);
  }
}

function join(...parts) {
  const result = new Uint8Array(parts.reduce((n, part) => n + part.byteLength, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

export async function encryptCSV(csv, password) {
  const data = utf8.encode(csv);
  try {
    if (!data.length || data.length > maxBytes) throw new Error('Invalid export size');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const header = join(magic, salt, iv);
    const key = await fileKey(password, salt, 'encrypt');
    const ciphertext = await crypto.subtle.encrypt(
      {name: 'AES-GCM', iv, additionalData: header}, key, data
    );
    return join(header, new Uint8Array(ciphertext));
  } finally {
    data.fill(0);
  }
}

export async function decryptCSV(bytes, password) {
  if (!(bytes instanceof Uint8Array) || bytes.length <= headerSize + 16 ||
      bytes.length > maxFileSize || !magic.every((n, i) => bytes[i] === n)) {
    throw new Error('Invalid Nexwith export');
  }
  const header = bytes.slice(0, headerSize);
  const key = await fileKey(password, header.slice(magic.length, -12), 'decrypt');
  const data = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: header.slice(-12), additionalData: header},
    key, bytes.subarray(headerSize)
  );
  return new Uint8Array(data);
}

function csvField(value) {
  // Neutralise formula prefixes, including whitespace before them and full-width variants.
  let text = String(value ?? '').replaceAll('\0', '');
  if (/^[\s\u200B-\u200F]*[=+\-@＝＋－＠\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function toCSV(rows) {
  return '\uFEFF' + rows.map(row => row.map(csvField).join(',')).join('\r\n');
}

// One worksheet, literal inline strings only. No macros, external data, formulas or links.
function cellText(value) {
  return String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/_x([0-9a-f]{4})_/gi, '_x005F_x$1_')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
export function toExcel(rows) {
  const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const links = (type, path) =>
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="' + rel + '/' + type + '" Target="' + path + '"/></Relationships>';
  const sheet = rows.map(row => '<row>' + row.map(value =>
    '<c t="inlineStr"><is><t xml:space="preserve">' + cellText(value) + '</t></is></c>'
  ).join('') + '</row>').join('');
  return storeZip({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' + mime + 'sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + mime + 'worksheet+xml"/></Types>',
    '_rels/.rels': links('officeDocument', 'xl/workbook.xml'),
    'xl/workbook.xml': '<workbook xmlns="' + spreadsheet + '" xmlns:r="' + rel + '">' +
      '<sheets><sheet name="Applications" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': links('worksheet', 'worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml': '<worksheet xmlns="' + spreadsheet + '"><sheetData>' + sheet + '</sheetData></worksheet>'
  });
}

// Minimal, uncompressed ZIP container for the fixed Open XML parts above.
function storeZip(files) {
  const contents = [], directory = [];
  let offset = 0, size = 0;
  function record(length, fields) {
    const bytes = new Uint8Array(length);
    const view = new DataView(bytes.buffer);
    for (const [index, width, value] of fields) {
      if (width === 2) view.setUint16(index, value, true);
      else view.setUint32(index, value, true);
    }
    return bytes;
  }
  for (const [path, xml] of Object.entries(files)) {
    const name = utf8.encode(path), data = utf8.encode(xml);
    let crc = -1;
    for (const byte of data) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const fields = [[4,2,20],[12,2,33],[14,4,~crc],[18,4,data.length],[22,4,data.length],[26,2,name.length]];
    contents.push(record(30, [[0,4,0x04034b50], ...fields]), name, data);
    directory.push(record(46, [[0,4,0x02014b50],[4,2,20],
      ...fields.map(([i,w,v]) => [i+2,w,v]), [42,4,offset]]), name);
    offset += 30 + name.length + data.length;
    size += 46 + name.length;
  }
  const count = Object.keys(files).length;
  const end = record(22, [[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,size],[16,4,offset]]);
  return new Blob([...contents, ...directory, end], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}
