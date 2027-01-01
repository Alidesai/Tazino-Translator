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
  assert.equal(corpus.cases.length,12);
  assert.match(corpus.description,/twelve paired source cases/i);
  assert.equal(corpus.corpus_version,'1.2.0');
  assert.deepEqual([...new Set(corpus.cases.map(x=>x.category))].sort(),[...corpus.categories].sort());
  for(const item of corpus.cases){
    assert.ok(item.id && item.english_source && item.persian_source && item.reference_fa && item.reference_en);
    assert.ok(Array.isArray(item.checks) && item.checks.length>=3);
  }
  assert.ok(corpus.cases.some(x=>x.id==='fiction-04-terminology-and-uncertain-title'));
  assert.ok(corpus.cases.some(x=>x.english_source.includes('\n\n')));
  assert.ok(corpus.cases.some(x=>x.persian_source.includes('\n\n')));
  const continuity = corpus.cases.find(x=>x.id==='long-03-cross-chunk-continuity');
  assert.ok(continuity, 'A dedicated cross-chunk continuity case must exist.');
  assert.ok(continuity.english_source.length > 10000, 'English source must exceed the production English-to-Persian part limit.');
  assert.ok(continuity.persian_source.length > 6000, 'Persian source must exceed the production Persian-to-English part limit.');
  for (const term of ['Leila Farzan','Cedar Observatory','Northstar','Aster-4','ST-']) assert.ok(continuity.english_source.includes(term));
  for (const term of ['لیلا فرزان','رصدخانهٔ سدر','نورث‌استار','Aster-4','ST-']) assert.ok(continuity.persian_source.includes(term));
  assert.match(continuity.english_source,/P-\d{3}/);
  assert.match(continuity.persian_source,/P-\d{3}/);
});

test('translation prompts stay concise and follow the model-specific format',()=>{
  const hyInstruction = prompts.getTranslationInstruction('Hy-MT3-1.8B-Q8_0:latest','fa',500);
  assert.ok(hyInstruction.startsWith('Translate the following text into Persian. Note that you should only output the translated result without any additional explanation:'));
  assert.match(hyInstruction, /genuinely ambiguous expressions/i);
  const hyEnglishInstruction = prompts.getTranslationInstruction('Hy-MT3-1.8B-Q8_0:latest','en',500);
  assert.ok(hyEnglishInstruction.startsWith('Translate the following text into English. Note that you should only output the translated result without any additional explanation:'));
  assert.match(hyEnglishInstruction, /genuinely ambiguous expressions/i);
  const generalInstruction = prompts.getTranslationInstruction('other-model','fa',500);
  assert.ok(generalInstruction.length < 1200);
  assert.match(generalInstruction, /natural, fluent Persian/);
  assert.match(generalInstruction, /Preserve its meaning, tone, details, names, and formatting/);
  assert.doesNotMatch(generalInstruction, /question mark|terminal punctuation|read the entire provided passage/i);
  assert.equal(hyInstruction, prompts.getTranslationInstruction('Hy-MT3-1.8B-Q8_0:latest','fa',601));
  assert.deepEqual(
    Array.from(prompts.buildTranslationMessages('Hy-MT3-1.8B-Q8_0:latest','fa','A plain statement'), message=>message.role),
    ['user']
  );
  assert.equal(
    prompts.buildTranslationMessages('Hy-MT3-1.8B-Q8_0:latest','fa','A plain statement')[0].content,
    hyInstruction + '\n\nA plain statement'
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
  assert.match(runner,/done_reason === 'length'/);
  assert.match(runner,/previousTranslation/);
  assert.match(runner,/translatePartAdaptively/);
  assert.match(runner,/adaptive_output_and_context_retry/);
  assert.ok(runner.includes("const maxPartChars = target === 'fa' ? 10000 : 6000;"));
  assert.doesNotMatch(runner,/\/api\/pull/);
  assert.match(runner,/never (?:downloads|pulls) models/i);
});
