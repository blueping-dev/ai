import {
  openai,
  type OpenAILanguageModelChatOptions,
  type OpenAILanguageModelResponsesOptions,
} from '@ai-sdk/openai';
import type { LanguageModelV4 } from '@ai-sdk/provider';
import type { ProviderOptions } from '@ai-sdk/provider-utils';
import { describe, expectTypeOf, it } from 'vitest';
import {
  experimental_streamTextLowMemory,
  generateText,
  streamText,
} from '../generate-text';
import { MockLanguageModelV4 } from '../test/mock-language-model-v4';
import type { LanguageModel } from '../types';

describe('model-aware providerOptions', () => {
  it('types openai responses options automatically in generateText and streamText', () => {
    generateText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          reasoningEffort: 'high',
          reasoningEffortUpdate: 'medium',
          reasoningContext: 'all_turns',
          serviceTier: 'ultrafast',
          store: false,
        },
      },
    });

    streamText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          reasoningEffort: 'xhigh',
          reasoningContext: 'current_turn',
          promptCacheOptions: {
            mode: 'explicit',
            ttl: '12h',
          },
        },
      },
    });
  });

  it('catches invalid types and invalid enum values on supported options', () => {
    generateText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error store expects boolean
          store: 'yes',
        },
      },
    });

    generateText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error invalid reasoningContext value
          reasoningContext: 'invalid',
        },
      },
    });

    streamText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error maxToolCalls expects number
          maxToolCalls: 'five',
        },
      },
    });

    generateText({
      model: openai('gpt-5'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error invalid even when the model suggests fewer values
          reasoningContext: 'invalid',
        },
      },
    });

    streamText({
      model: openai.chat('gpt-4o'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error strictJsonSchema expects boolean
          strictJsonSchema: 'true',
        },
      },
    });

    generateText({
      model: openai.completion('gpt-3.5-turbo-instruct'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error echo expects boolean
          echo: 'yes',
        },
      },
    });
  });

  it('resolves dated snapshot model IDs and falls back cleanly for dynamic IDs', () => {
    generateText({
      model: openai('gpt-6.2-astra-2026-10-01'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          // @ts-expect-error invalid reasoningContext value
          reasoningContext: 'invalid',
        },
      },
    });

    const dynamicModelId: string = 'gpt-custom';
    generateText({
      model: openai(dynamicModelId),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          reasoningEffort: 'high',
          store: false,
        },
      },
    });
  });

  it('accepts widened enum strings from variables across text APIs', () => {
    const model = openai('gpt-5');
    const providerOptions = {
      openai: {
        reasoningContext: 'all_turns',
        store: false,
        futureOption: true,
      },
      gateway: { tags: ['provider-options'] },
    };
    expectTypeOf(
      providerOptions.openai.reasoningContext,
    ).toEqualTypeOf<string>();

    generateText({ model, prompt: 'Hello', providerOptions });
    streamText({ model, prompt: 'Hello', providerOptions });
    experimental_streamTextLowMemory({
      model,
      prompt: 'Hello',
      providerOptions,
    });

    const dynamicId: string = 'gpt-custom';
    streamText({ model: openai(dynamicId), prompt: 'Hello', providerOptions });
  });

  it('checks known option types and preserved enum literals in variables', () => {
    const model = openai('gpt-5');
    const invalidType = { openai: { store: 'yes' } };
    const invalidLiteral = {
      openai: { reasoningContext: 'invalid' as const },
    };
    const mixed = { openai: { reasoningContext: 'all_turns', store: 'yes' } };
    const validLiteral = { openai: { reasoningContext: 'all_turns' as const } };

    generateText({ model, prompt: 'Hello', providerOptions: validLiteral });
    // @ts-expect-error widening only applies to string-valued options
    generateText({ model, prompt: 'Hello', providerOptions: invalidType });
    // @ts-expect-error a known invalid literal is still rejected
    streamText({ model, prompt: 'Hello', providerOptions: invalidLiteral });
    const mixedOptions = { model, prompt: 'Hello', providerOptions: mixed };
    // @ts-expect-error a widened enum does not disable checking of other options
    experimental_streamTextLowMemory(mixedOptions);
  });

  it('accepts broadly typed options, extension keys, and schema-valid values', () => {
    // 1. Passing a ProviderOptions-typed variable
    const providerOptions: ProviderOptions = {
      openai: { store: false, futureOption: 'enabled' },
    };
    generateText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions,
    });
    streamText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions,
    });

    // 2. Existing satisfies annotations keep working
    generateText({
      model: openai('gpt-4o'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          reasoningContext: 'all_turns',
        } satisfies OpenAILanguageModelResponsesOptions,
      },
    });
    streamText({
      model: openai.chat('gpt-4o'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          store: false,
        } satisfies OpenAILanguageModelChatOptions,
      },
    });

    // 3. Passing unsupported model-specific keys or values does not break existing callers
    generateText({
      model: openai('gpt-4o'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          reasoningEffort: 'low',
          reasoningContext: 'all_turns',
        },
      },
    });
    generateText({
      model: openai('gpt-5'),
      prompt: 'Hello',
      providerOptions: {
        openai: {
          reasoningContext: 'all_turns',
          serviceTier: 'ultrafast',
        },
      },
    });

    // 4. Multi-provider providerOptions objects keep working
    generateText({
      model: openai('gpt-6.2-astra'),
      prompt: 'Hello',
      providerOptions: {
        openai: { store: false, futureOption: { enabled: true } },
        anthropic: { cacheControl: { type: 'ephemeral' } },
      },
    });

    // 5. Union models keep working
    const useReasoning = true as boolean;
    const unionModel = useReasoning
      ? openai('gpt-6.2-astra')
      : openai('gpt-4o');
    generateText({
      model: unionModel,
      prompt: 'Hello',
      providerOptions: {
        openai: {
          store: false,
          reasoningEffort: 'high',
        },
      },
    });

    // 6. Plain LanguageModel / MockLanguageModelV4 still accept arbitrary ProviderOptions
    const plainModel: LanguageModel = new MockLanguageModelV4();
    generateText({
      model: plainModel,
      prompt: 'Hello',
      providerOptions: {
        custom: { foo: 'bar' },
      },
    });

    // 7. Returned OpenAI models remain assignable to LanguageModelV4
    const model: LanguageModelV4 = openai('gpt-6.2-astra');
    expectTypeOf(model).toEqualTypeOf<LanguageModelV4>();
  });
});
