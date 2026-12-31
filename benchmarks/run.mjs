#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { cpus, freemem, platform, release, totalmem, arch } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const args = process.argv.slice(2);
const valueAfter = flag => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null; };
const has = flag => args.includes(flag);
if (has('--help') || has('-h')) {
  console.log([
    'Tazino translation benchmark (local Ollama only)',
    'Usage: node benchmarks/run.mjs --models "Hy-MT3-1.8B-Q8_0:latest,qwen2.5:3b"',
    '--models   Comma-separated installed Ollama model names (required)',
    '--base-url Local endpoint; default http://127.0.0.1:11434',
    '--output   JSON output path; default benchmarks/results.json',
    'This runner never downloads models and rejects remote endpoints.'
  ].join('\n'));
  process.exit(0);
}
const models = (valueAfter('--models') || '').split(',').map(x => x.trim()).filter(Boolean);
if (!models.length) throw new Error('Provide --models with installed model names. Use --help for an example.');
const baseUrl = (valueAfter('--base-url') || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const endpoint = new URL(baseUrl);
if (endpoint.protocol !== 'http:' || !['127.0.0.1','localhost'].includes(endpoint.hostname) ||
    endpoint.username || endpoint.password || endpoint.pathname !== '/' || endpoint.search || endpoint.hash) {
  throw new Error('Only http://127.0.0.1 or http://localhost Ollama endpoints are allowed.');
}
if (models.some(name => /:cloud$/i.test(name))) throw new Error('Cloud models are not accepted; use locally installed models.');

const corpus = JSON.parse(await readFile(resolve(here, 'corpus.json'), 'utf8'));
const promptSource = await readFile(resolve(root, 'extension', 'translation-prompts.js'), 'utf8');
const textUtilsSource = await readFile(resolve(root, 'extension', 'text-utils.js'), 'utf8');
const promptContext = {};
vm.createContext(promptContext);
vm.runInContext(promptSource, promptContext, { filename:'translation-prompts.js' });
const textContext = {};
vm.createContext(textContext);
vm.runInContext(textUtilsSource, textContext, { filename:'text-utils.js' });
const textTools = textContext.TAZINO_TEXT;

async function getJson(path) {
  const response = await fetch(baseUrl + path, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Ollama returned HTTP ' + response.status + ' for ' + path);
  return response.json();
}
const [versionInfo,tags] = await Promise.all([getJson('/api/version'),getJson('/api/tags')]);
const installed = new Set((tags.models || []).map(x => x.name));
for (const model of models) if (!installed.has(model)) throw new Error('Model "' + model + '" is not installed. This runner never downloads models.');

async function translate(model,target,source) {
  const isHy = /hy-mt3/i.test(model.trim());
  const maxPartChars = target === 'fa' ? 10000 : 6000;
  const parts = textTools.buildTranslationParts(source,maxPartChars);
  const outputParts = [];
  const partMetrics = [];
  let promptTokens = 0;
  let outputTokens = 0;
  let promptDuration = 0;
  let outputDuration = 0;
  let elapsed = 0;
  let doneReason = null;

  for (let index=0; index<parts.length; index++) {
    const part = parts[index];
    const body = {
      model,
      // Each part is a fresh translation request; earlier parts are not hidden memory.
      messages: promptContext.TAZINO_PROMPTS.buildTranslationMessages(model,target,part.text),
      stream:false,
      keep_alive:'30m',
      options:{
        temperature:0.7,
        num_ctx:8192,
        num_predict:4096,
        ...(isHy ? {top_p:0.6,top_k:20,repeat_penalty:1.05} : {})
      }
    };
    const started = Date.now();
    const response = await fetch(baseUrl + '/api/chat',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),
      signal:AbortSignal.timeout(240000)
    });
    const partElapsed = Date.now()-started;
    elapsed += partElapsed;
    let data;
    try { data=await response.json(); } catch { throw new Error('Ollama returned a non-JSON response (HTTP '+response.status+').'); }
    if (!response.ok) throw new Error(data.error || 'Ollama returned HTTP '+response.status);
    const output = data && data.message && data.message.content;
    if (typeof output!=='string' || !output.trim()) throw new Error('Ollama returned an empty response for part '+(index+1)+'.');
    outputParts.push((index ? part.joiner : '') + output);
    if (Number.isFinite(data.prompt_eval_count)) promptTokens += data.prompt_eval_count;
    if (Number.isFinite(data.eval_count)) outputTokens += data.eval_count;
    if (Number.isFinite(data.prompt_eval_duration)) promptDuration += data.prompt_eval_duration;
    if (Number.isFinite(data.eval_duration)) outputDuration += data.eval_duration;
    if (data.done_reason === 'length') doneReason = 'length';
    else if (data.done_reason) doneReason = doneReason || data.done_reason;
    partMetrics.push({part:index+1,input_characters:part.text.length,elapsed_ms:partElapsed,done_reason:data.done_reason ?? null});
  }
  return {
    output:outputParts.join('').trim(),
    elapsed_ms:elapsed,
    prompt_eval_count:promptTokens || null,
    eval_count:outputTokens || null,
    prompt_eval_duration_ns:promptDuration || null,
    eval_duration_ns:outputDuration || null,
    done_reason:doneReason,
    part_count:parts.length,
    parts:partMetrics
  };
}

const result = {
  tool_version:'1.0.0',
  corpus_version:corpus.corpus_version,
  created_at:new Date().toISOString(),
  ollama_version:versionInfo.version || null,
  endpoint:baseUrl,
  machine:{platform:platform(),platform_release:release(),architecture:arch(),cpu:cpus()[0]?.model || null,logical_cpu_count:cpus().length,total_memory_bytes:totalmem(),free_memory_bytes:freemem()},
  models,
  request_settings:{stream:false,temperature:0.7,num_ctx:8192,num_predict:4096,keep_alive:'30m',part_limits:{en_to_fa:10000,fa_to_en:6000},parts_are_separate_requests:true},
  note:'All requests were sent to local Ollama. Quality is not scored automatically.',
  translations:[]
};
let failed=0;
for (const model of models) {
  console.log('\nWarm-up: '+model);
  const first=corpus.cases[0];
  const warmSource=first.english_source;
  try { await translate(model,'fa',warmSource); } catch(error) { console.error('Warm-up failed: '+error.message); }
  console.log('Benchmarking '+model);
  for (const item of corpus.cases) {
    for (const direction of ['en-to-fa','fa-to-en']) {
      const target=direction==='en-to-fa'?'fa':'en';
      const source=direction==='en-to-fa'?item.english_source:item.persian_source;
      const reference=direction==='en-to-fa'?item.reference_fa:item.reference_en;
      const base={
        model,case_id:item.id,category:item.category,difficulty:item.difficulty,direction,
        source,reference,expected_checks:item.checks,tone:item.tone
      };
      try {
        const response=await translate(model,target,source);
        result.translations.push({...base,...response,status:'ok'});
        console.log('  '+item.id+' '+direction+': '+response.elapsed_ms+' ms');
      } catch(error) {
        failed++;
        result.translations.push({...base,status:'error',error:error.message});
        console.error('  '+item.id+' '+direction+': '+error.message);
      }
    }
  }
}
const output=resolve(root,valueAfter('--output') || 'benchmarks/results.json');
await writeFile(output,JSON.stringify(result,null,2)+'\n','utf8');
console.log('\nSaved '+result.translations.length+' records to '+output);
console.log('Use benchmarks/SCORING.md for blind human review. No automatic quality score is claimed.');
if (failed) process.exitCode=1;
