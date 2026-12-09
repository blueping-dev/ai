import { openai } from '@ai-sdk/openai';
import { generateText, streamText } from 'ai';

await generateText({
  model: openai.responses('gpt-6.2-astra'),
  prompt: 'Hello',
  providerOptions: {
    openai: {
      reasoningEffort: 'xhigh',
      serviceTier: 'ultrafast',
      reasoningContext: 'all_turns',
    },
  },
});

await streamText({
  model: openai.responses('gpt-5'),
  prompt: 'Hello',
  providerOptions: {
    openai: {
      reasoningContext: 'current_turn',
    },
  },
});
