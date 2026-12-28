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

test('Careers input limits and all published roles match deployment rules', () => {
  const html = readFileSync(new URL('../careers.html',import.meta.url),'utf8');
  const rules = readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
  for (const [key, limit] of Object.entries(limits)) {
    assert.ok(html.includes('name="'+key+'" maxlength="'+limit+'"'));
    assert.ok(rules.includes("'"+key+"'"));
  }
  const decode = s => s.replaceAll('&amp;', '&');
  const select = html.match(/id="app-role"[^>]*>([\s\S]+?)<\/select>/)[1];
  const roles = [...select.matchAll(/<option>([^<]+)<\/option>/g)].map(m => decode(m[1]));
  const links = [...html.matchAll(/data-role="([^"]+)"/g)].map(m => decode(m[1]));
  const pairs = [...rules.matchAll(/a.role == '([^']+)' && a.roleKey == '([^']+)'/g)].map(m => m.slice(1));
  assert.equal(new Set(roles).size, 9);
  assert.deepEqual(roles, links);
  assert.deepEqual(pairs, roles.map(role => [role, role.toLowerCase().replace(/[^a-z0-9]+/g, '-')]));
  const module = readFileSync(new URL('../work-with-us.js',import.meta.url),'utf8');
  assert.ok(module.includes('workMode: "Remote"'));
  assert.ok(rules.includes("a.workMode == 'Remote'"));
  assert.match(html, /Remote · 6 months · Flexible hours/);
  assert.match(html, /8 unpaid roles · 1 opening each · 3 months/);
  assert.ok(module.includes('duration: values.role === outreachRole ? "6 months" : "3 months"'));
  const outreach = 'Business Development & Client Outreach Intern';
  assert.equal(roles[0], outreach);
  assert.match(html, /10 openings/i);
  assert.match(html, /8 unpaid roles/);
  assert.ok(module.includes('const outreachRole = "' + outreach + '"'));
  assert.ok(module.includes('compensation: values.role === outreachRole ? "Target-based stipend" : "Unpaid"'));
  assert.match(rules, /a.roleKey == 'business-development-client-outreach-intern'\s*&& a.compensation == 'Target-based stipend' && a.duration == '6 months'/);
  assert.match(rules, /a.compensation == 'Unpaid' && a.duration == '3 months' && \(\s*\(a.role == 'Frontend Developer Intern'/);
  assert.match(html, /type="checkbox" required/);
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
