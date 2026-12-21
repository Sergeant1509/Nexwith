import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validEmail, safeLink, limits} from '../application-fields.mjs';
import {encryptCSV, decryptCSV, toCSV, toExcel} from '../export-tools.mjs';

test('only HTTPS portfolio links and approved résumé hosts can be opened', () => {
  for (const bad of ['javascript:alert(1)','http://example.org','https://someone@example.org/', 'data:text/plain,q','//example.com',{}]) {
    assert.equal(safeLink(bad), '');
  }
  assert.equal(safeLink('https://example.org/work'), 'https://example.org/work');
  assert.equal(safeLink('https://drive.google.com.example.org/link',true), '');
  assert.equal(safeLink('https://docs.google.com/',true), '');
  for (const address of ['https://drive.google.com/file/d/id','https://docs.google.com/document/d/id']) {
    assert.equal(safeLink(address,true),address);
  }
  assert.ok(validEmail("o'brien+intern@example.org"));
  assert.ok(!validEmail('test@example.org\nbcc:test@example.com'));
});

test('Careers input limits and the published role match deployment rules', () => {
  const html = readFileSync(new URL('../careers.html',import.meta.url),'utf8');
  const rules = readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
  for (const [key, limit] of Object.entries(limits)) {
    assert.ok(html.includes('name="'+key+'" maxlength="'+limit+'"'));
    assert.ok(rules.includes("'"+key+"'"));
  }
  const role = html.match(/id="app-role"[^>]*>\s*<option>([^<]+)/)[1].replace('&amp;', '&');
  assert.ok(rules.includes("a.role == '"+role+"'"));
  assert.ok(rules.includes("a.roleKey == '"+role.toLowerCase().replace(/[^a-z0-9]+/g,'-')+"'"));
});

const rows = [['City','Notes','Phone'],['लखनऊ','"Line 1"\nLine 2','+919999999999'],['=1+2','  @test','\t=SUM(1)']];
const csv = toCSV(rows);
test('spreadsheet cells use escaped text for quotes and formula prefixes', async () => {
  assert.ok(csv.includes('"""Line 1""\nLine 2"'));
  for (const value of ['+919999999999','=1+2','  @test','\t=SUM(1)']) assert.ok(csv.includes('"\''+value+'"'));
  const workbook = await toExcel(rows).text();
  assert.ok(workbook.includes('t="inlineStr"'));
  assert.ok(!workbook.includes('<f>'));
});

test('AES-GCM export round trips UTF-8 and rejects a wrong password or modified file', async () => {
  const password = 'unit test passphrase';
  const file = await encryptCSV(csv,password);
  const other = await encryptCSV(csv,password);
  assert.notDeepEqual(file,other);
  assert.ok(!Buffer.from(file).includes('Line 1'));
  assert.equal(Buffer.from(await decryptCSV(file,password)).toString('utf8'),csv);
  await assert.rejects(decryptCSV(file,'wrong test password'));
  file[file.length-1] ^= 1;
  await assert.rejects(decryptCSV(file,password));
  await assert.rejects(encryptCSV(csv,'short'));
  await assert.rejects(decryptCSV(new Uint8Array(0),password));
});
