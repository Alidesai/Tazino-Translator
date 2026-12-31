import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const corpus=JSON.parse(await readFile(new URL('../benchmarks/corpus.json',import.meta.url),'utf8'));
const promptSource=await readFile(new URL('../extension/translation-prompts.js',import.meta.url),'utf8');
const context={};
vm.createContext(context);
vm.runInContext(promptSource,context);
const prompts=context.TAZINO_PROMPTS;

test('benchmark corpus covers five translation domains in both directions',()=>{
  assert.equal(corpus.cases.length,11);
  assert.equal(corpus.corpus_version,'1.1.0');
  assert.deepEqual([...new Set(corpus.cases.map(x=>x.category))].sort(),[...corpus.categories].sort());
  for(const item of corpus.cases){
    assert.ok(item.id && item.english_source && item.persian_source && item.reference_fa && item.reference_en);
    assert.ok(Array.isArray(item.checks) && item.checks.length>=3);
  }
  assert.ok(corpus.cases.some(x=>x.english_source.includes('\n\n')));
  assert.ok(corpus.cases.some(x=>x.persian_source.includes('\n\n')));
  const continuity = corpus.cases.find(x=>x.id==='long-03-cross-chunk-continuity');
  assert.ok(continuity, 'A dedicated cross-chunk continuity case must exist.');
  assert.ok(continuity.english_source.length > 10000, 'English source must exceed the production English-to-Persian part limit.');
  assert.ok(continuity.persian_source.length > 6000, 'Persian source must exceed the production Persian-to-English part limit.');
  for (const term of ['Leila Farzan','Cedar Observatory','Northstar','Aster-4','ST-']) assert.ok(continuity.english_source.includes(term));
  for (const term of ['لیلا فرزان','رصدخانهٔ سدر','نورث‌استار','Aster-4','ST-']) assert.ok(continuity.persian_source.includes(term));
  assert.match(continuity.english_source,/P-\\d{3}/);
  assert.match(continuity.persian_source,/P-\\d{3}/);
});

test('benchmark reuses Tazino production prompt selection',()=>{
  const short = prompts.getTranslationInstruction('Hy-MT3-1.8B-Q8_0:latest','fa',500);
  const long = prompts.getTranslationInstruction('Hy-MT3-1.8B-Q8_0:latest','fa',601);
  assert.match(short,/^Translate the following text into Persian/);
  assert.match(short,/statement, question, command, fragment, heading, or lacks ending punctuation/);
  assert.match(short,/Read the entire provided passage/i);
  assert.match(short,/resolve word senses, idioms, pronouns, references, tone, and register/i);
  assert.match(short,/Infer whether each utterance is a statement, a genuine question/i);
  assert.match(short,/question mark \((?:؟|\?)\) only when the intended meaning is interrogative/i);
  assert.match(prompts.getTranslationInstruction('other-model','fa',500),/Make that interpretation visible in the translated wording and punctuation/i);
  assert.equal(short,long);
  assert.match(prompts.getTranslationInstruction('other-model','en',500),/professional Persian-to-English translator/);
  assert.deepEqual(
    Array.from(prompts.buildTranslationMessages('Hy-MT3-1.8B-Q8_0:latest','fa','A plain statement'), message=>message.role),
    ['user']
  );
  assert.deepEqual(
    Array.from(prompts.buildTranslationMessages('other-model','en','A plain statement'), message=>message.role),
    ['system','user']
  );
});

test('benchmark is local-only and never pulls models',async()=>{
  const runner=await readFile(new URL('../benchmarks/run.mjs',import.meta.url),'utf8');
  assert.match(runner,/127\.0\.0\.1/);
  assert.match(runner,/localhost/);
  assert.match(runner,/buildTranslationMessages/);
  assert.match(runner,/buildTranslationParts/);
  assert.match(runner,/parts_are_separate_requests/);
  assert.ok(runner.includes("const maxPartChars = target === 'fa' ? 10000 : 6000;"));
  assert.doesNotMatch(runner,/\/api\/pull/);
  assert.match(runner,/never (?:downloads|pulls) models/i);
});
