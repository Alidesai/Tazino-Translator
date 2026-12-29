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
const promptSource = await readFile(resolve(root, 'translation-prompts.js'), 'utf8');
const promptContext = {};
vm.createContext(promptContext);
vm.runInContext(promptSource, promptContext, { filename:'translation-prompts.js' });
const instructionFor = promptContext.TAZINO_PROMPTS.getTranslationInstruction;

async function getJson(path) {
  const response = await fetch(baseUrl + path, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Ollama returned HTTP ' + response.status + ' for ' + path);
  return response.json();
}
const [versionInfo,tags] = await Promise.all([getJson('/api/version'),getJson('/api/tags')]);
const installed = new Set((tags.models || []).map(x => x.name));
for (const model of models) if (!installed.has(model)) throw new Error('Model "' + model + '" is not installed. This runner never downloads models.');

async function translate(model,target,source) {
  const isHy = /^hy-mt/i.test(model.trim());
  const body = {
    model,
    messages: [
      { role:'system', content:instructionFor(model,target,source.length) },
      { role:'user', content:source }
    ],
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
  const elapsed = Date.now()-started;
  let data;
  try { data=await response.json(); } catch { throw new Error('Ollama returned a non-JSON response (HTTP '+response.status+').'); }
  if (!response.ok) throw new Error(data.error || 'Ollama returned HTTP '+response.status);
  const output = data && data.message && data.message.content;
  if (typeof output!=='string' || !output.trim()) throw new Error('Ollama returned an empty response.');
  return {
    output,elapsed_ms:elapsed,
    prompt_eval_count:data.prompt_eval_count ?? null,
    eval_count:data.eval_count ?? null,
    prompt_eval_duration_ns:data.prompt_eval_duration ?? null,
    eval_duration_ns:data.eval_duration ?? null,
    done_reason:data.done_reason ?? null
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
  request_settings:{stream:false,temperature:0.7,num_ctx:8192,num_predict:4096,keep_alive:'30m'},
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
