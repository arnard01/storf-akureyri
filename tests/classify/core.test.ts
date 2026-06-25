import { describe, it, expect } from 'vitest';
import { buildPrompt, parseClassification, cacheKey } from '../../src/classify/core';
import type { JobPosting } from '../../src/sources/types';

const p: JobPosting = { source: 'alfred', externalId: 'bokari-3', title: 'Bókari', employer: 'X ehf',
  location: 'Akureyri', url: 'http://x', rawText: 'Við leitum að bókara. Íslenskukunnátta skilyrði.' };

describe('classifier core', () => {
  it('cacheKey is stable source:externalId', () => {
    expect(cacheKey(p)).toBe('alfred:bokari-3');
  });
  it('buildPrompt includes title + rawText and asks for the three fields', () => {
    const prompt = buildPrompt(p);
    expect(prompt).toContain('Bókari');
    expect(prompt).toContain('Íslenskukunnátta');
    expect(prompt).toMatch(/roleFit/);
    expect(prompt).toMatch(/languageReq/);
    expect(prompt).toMatch(/summary/);
  });
  it('parseClassification accepts valid JSON (even fenced)', () => {
    const out = parseClassification('```json\n{"roleFit":"accounting","languageReq":"icelandic-required","summary":"Bókari hjá X"}\n```');
    expect(out).toEqual({ roleFit: 'accounting', languageReq: 'icelandic-required', summary: 'Bókari hjá X' });
  });
  it('parseClassification rejects bad enums / malformed', () => {
    expect(parseClassification('{"roleFit":"banana","languageReq":"x","summary":"y"}')).toBeNull();
    expect(parseClassification('not json')).toBeNull();
  });
  it('prose-wrapped valid JSON parses correctly via brace extraction', () => {
    const out = parseClassification('Here is the result: {"roleFit":"accounting","languageReq":"icelandic-required","summary":"Bókari"} hope that helps');
    expect(out).toEqual({ roleFit: 'accounting', languageReq: 'icelandic-required', summary: 'Bókari' });
  });
  it('a } inside the summary string does not truncate parsing', () => {
    const out = parseClassification('{"roleFit":"office","languageReq":"unclear","summary":"Role using } brace"}');
    expect(out).not.toBeNull();
    expect(out!.summary).toBe('Role using } brace');
  });
  it('wrong-type summary returns null', () => {
    expect(parseClassification('{"roleFit":"accounting","languageReq":"icelandic-required","summary":42}')).toBeNull();
  });
  it('empty summary returns null', () => {
    expect(parseClassification('{"roleFit":"office","languageReq":"unclear","summary":""}')).toBeNull();
  });
});
