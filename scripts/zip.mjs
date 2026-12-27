// Zips a folder with Node alone, so the build works where no zip program is installed.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';
import { join, relative } from 'node:path';

const [from, to] = process.argv.slice(2);
const files = readdirSync(from, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort();
const parts = [];
const index = [];
let at = 0;
for (const file of files) {
  const name = Buffer.from(relative(from, file).replaceAll('\\', '/'));
  const raw = readFileSync(file);
  const data = deflateRawSync(raw, { level: 9 });
  const shared = Buffer.alloc(26);
  shared.writeUInt16LE(20, 0);
  shared.writeUInt16LE(0x800, 2);
  shared.writeUInt16LE(8, 4);
  shared.writeUInt16LE(0x21, 8); // A fixed date, so the same files always give the same zip.
  shared.writeUInt32LE(crc32(raw), 10);
  shared.writeUInt32LE(data.length, 14);
  shared.writeUInt32LE(raw.length, 18);
  shared.writeUInt16LE(name.length, 22);
  parts.push(Buffer.from('PK\x03\x04', 'latin1'), shared, name, data);
  const tail = Buffer.alloc(14);
  tail.writeUInt32LE(at, 10);
  index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), shared, tail, name);
  at += 30 + name.length + data.length;
}
const middle = Buffer.concat(index);
const end = Buffer.alloc(22);
end.write('PK\x05\x06', 0, 'latin1');
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(middle.length, 12);
end.writeUInt32LE(at, 16);
writeFileSync(to, Buffer.concat([...parts, middle, end]));
console.log(`${to}: ${files.length} files`);
