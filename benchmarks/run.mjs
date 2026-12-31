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

function estimateTokens(text) {
  return Math.ceil(String(text || '').length / 2.6);
}

function markerSequence(text) {
  return Array.from(String(text || '').matchAll(/⟦\/?TZB\d+⟧/g), match => match[0]);
}

function areBoldMarkersBalanced(text) {
  const stack = [];
  for (const marker of markerSequence(text)) {
    const match = marker.match(/^⟦(\/?)TZB(\d+)⟧$/);
    if (match[1]) {
      if (stack.pop() !== match[2]) return false;
    } else {
      stack.push(match[2]);
    }
  }
  return stack.length === 0;
}

function areBoldMarkersPreserved(source, output) {
  const expected = markerSequence(source);
  const actual = markerSequence(output);
  return expected.length === actual.length && expected.every((marker, index) => marker === actual[index]);
}

function shouldRetrySmaller(error, text, depth) {
  if (depth >= 8 || text.length < 128) return false;
  return /model output reached its limit|text is longer than the model.?s context window|too little room for a complete translation|context length|maximum context|too many tokens|exceeds the available context|context window|prompt input length/i.test(String(error?.message || error));
}

async function translatePartAdaptively(model, target, source, context, stats, depth = 0) {
  const previousBeforeAttempt = String(context.previousTranslation || '');
  const record = {
    attempt: stats.attempts.length + 1,
    depth,
    input_characters: source.length,
    elapsed_ms: 0,
    done_reason: null,
    completed: false
  };
  stats.attempts.push(record);

  try {
    const isHy = /hy-mt3/i.test(model.trim());
    const instruction = promptContext.TAZINO_PROMPTS.getTranslationInstruction(model, target);
    const promptTokens = estimateTokens(instruction) + estimateTokens(source) +
      estimateTokens(previousBeforeAttempt) + 64;
    const available = 8192 - promptTokens - 128;
    if (available < 128) throw new Error('This text leaves too little room for a complete translation in the model context.');
    const numPredict = Math.min(4096, Math.floor(available));
    const body = {
      model,
      messages: promptContext.TAZINO_PROMPTS.buildTranslationMessages(
        model, target, source, previousBeforeAttempt
      ),
      stream: false,
      keep_alive: '30m',
      options: {
        temperature: 0.7,
        num_ctx: 8192,
        num_predict: numPredict,
        ...(isHy ? { top_p: 0.6, top_k: 20, repeat_penalty: 1.05 } : {})
      }
    };

    const started = Date.now();
    const response = await fetch(baseUrl + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(240000)
    });
    record.elapsed_ms = Date.now() - started;
    stats.elapsed_ms += record.elapsed_ms;

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('Ollama returned a non-JSON response (HTTP ' + response.status + ').');
    }
    record.done_reason = data?.done_reason ?? null;
    if (Number.isFinite(data?.prompt_eval_count)) stats.prompt_eval_count += data.prompt_eval_count;
    if (Number.isFinite(data?.eval_count)) stats.output_eval_count += data.eval_count;
    if (Number.isFinite(data?.prompt_eval_duration)) stats.prompt_eval_duration_ns += data.prompt_eval_duration;
    if (Number.isFinite(data?.eval_duration)) stats.output_eval_duration_ns += data.eval_duration;

    if (!response.ok) throw new Error(data.error || 'Ollama returned HTTP ' + response.status);
    if (data.done_reason === 'length') throw new Error('The model output reached its limit.');

    const output = data?.message?.content;
    if (typeof output !== 'string' || !output.trim()) {
      throw new Error('The model returned an empty response for a translation part.');
    }
    if (!areBoldMarkersBalanced(output) || !areBoldMarkersPreserved(source, output)) {
      throw new Error('The model changed, removed, duplicated, or reordered a bold-format marker.');
    }

    const prior = previousBeforeAttempt;
    context.previousTranslation = ((prior ? prior + '\n' : '') + output.replace(/⟦\/?TZB\d+⟧/g, '')).slice(-1200);
    record.completed = true;
    stats.completed_parts++;
    return output;
  } catch (error) {
    context.previousTranslation = previousBeforeAttempt;
    record.error = String(error?.message || error);
    if (!shouldRetrySmaller(error, source, depth)) throw error;

    record.retry = 'adaptive-split';
    const nextLimit = Math.max(64, Math.floor(source.length / 2));
    const smaller = textTools.buildTranslationParts(source, nextLimit);
    if (smaller.length < 2 || smaller.some(part => part.text.length >= source.length)) {
      throw new Error('The model cannot fit even a smaller part of this text in its context. ' + record.error);
    }

    // Keep the retry tree isolated until every child has completed successfully.
    const retryContext = { previousTranslation: previousBeforeAttempt };
    let combined = smaller[0]?.joiner || '';
    for (let index = 0; index < smaller.length; index++) {
      if (index > 0) combined += smaller[index].joiner || '';
      combined += await translatePartAdaptively(
        model, target, smaller[index].text, retryContext, stats, depth + 1
      );
    }
    if (!areBoldMarkersBalanced(combined) || !areBoldMarkersPreserved(source, combined)) {
      throw new Error('Adaptive retry changed or lost a bold-format marker.');
    }
    context.previousTranslation = retryContext.previousTranslation;
    return combined;
  }
}

async function translate(model, target, source) {
  const maxPartChars = target === 'fa' ? 10000 : 6000;
  const parts = textTools.buildTranslationParts(source, maxPartChars);
  const outputParts = [];
  const context = { previousTranslation: '' };
  const stats = {
    attempts: [],
    completed_parts: 0,
    prompt_eval_count: 0,
    output_eval_count: 0,
    prompt_eval_duration_ns: 0,
    output_eval_duration_ns: 0,
    elapsed_ms: 0
  };

  for (let index = 0; index < parts.length; index++) {
    const translated = await translatePartAdaptively(
      model, target, parts[index].text, context, stats
    );
    outputParts.push((parts[index].joiner || '') + translated);
  }

  return {
    output: outputParts.join('').trim(),
    elapsed_ms: stats.elapsed_ms,
    prompt_eval_count: stats.prompt_eval_count || null,
    eval_count: stats.output_eval_count || null,
    prompt_eval_duration_ns: stats.prompt_eval_duration_ns || null,
    eval_duration_ns: stats.output_eval_duration_ns || null,
    done_reason: 'stop',
    part_count: stats.completed_parts,
    parts: stats.attempts
  };
}

const result = {
  tool_version:'1.1.0',
  corpus_version:corpus.corpus_version,
  created_at:new Date().toISOString(),
  ollama_version:versionInfo.version || null,
  endpoint:baseUrl,
  machine:{platform:platform(),platform_release:release(),architecture:arch(),cpu:cpus()[0]?.model || null,logical_cpu_count:cpus().length,total_memory_bytes:totalmem(),free_memory_bytes:freemem()},
  models,
  request_settings:{stream:false,temperature:0.7,num_ctx:8192,max_num_predict:4096,keep_alive:'30m',part_limits:{en_to_fa:10000,fa_to_en:6000},parts_are_separate_requests:true,adaptive_output_and_context_retry:true,previous_translation_reference_chars:1200,bold_marker_integrity_check:true},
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
