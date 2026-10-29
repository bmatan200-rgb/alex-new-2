import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

function sourceFiles(dir:string):string[] {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=join(dir,entry.name);
    return entry.isDirectory()?sourceFiles(path):/\.(ts|tsx)$/.test(entry.name)?[path]:[];
  });
}

test('browser bundle has no direct Firestore SDK use',()=>{
  for(const path of sourceFiles('src')) {
    assert.doesNotMatch(readFileSync(path,'utf8'),/from\s+['"]firebase\/firestore['"]/,`${path} must access Firestore data through the server API`);
  }
});

test('Firestore rules deny all direct browser reads and writes',()=>{
  const rules=readFileSync('firestore.rules','utf8');
  assert.match(rules,/allow\s+read\s*,\s*write\s*:\s*if\s+false\s*;/);
  assert.doesNotMatch(rules,/allow\s+(?:read|write)[^;]*request\.auth/);
});
