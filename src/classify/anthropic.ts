import Anthropic from '@anthropic-ai/sdk';
import type { ClassifyFn } from './service';

export function makeAnthropicClassify(apiKey: string): ClassifyFn {
  const client = new Anthropic({ apiKey });
  return async (prompt: string) => {
    const res = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });
    const block = res.content.find(b => b.type === 'text');
    return block && block.type === 'text' ? block.text : '';
  };
}
