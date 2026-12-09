import type { JSONValue } from '@ai-sdk/provider';
import type { OpenAILanguageModelChatOptions } from './chat/openai-chat-language-model-options';
import type { OpenAILanguageModelCompletionOptions } from './completion/openai-completion-language-model-options';
import type { openaiModelDefinitions } from './openai-model-catalog';
import type { OpenAILanguageModelResponsesOptions } from './responses/openai-responses-language-model-options';

type OpenAIModelDefinitions = typeof openaiModelDefinitions;

type StripOpenAIDateSuffix<MODEL_ID extends string> =
  MODEL_ID extends `${infer PREFIX}-${infer REST}`
    ? REST extends `${number}-${number}-${number}`
      ? PREFIX
      : `${PREFIX}-${StripOpenAIDateSuffix<REST>}`
    : MODEL_ID;

type ResolveOpenAIModelRow<MODEL_ID extends string> =
  MODEL_ID extends keyof OpenAIModelDefinitions
    ? OpenAIModelDefinitions[MODEL_ID]
    : StripOpenAIDateSuffix<MODEL_ID> extends keyof OpenAIModelDefinitions
      ? OpenAIModelDefinitions[StripOpenAIDateSuffix<MODEL_ID>]
      : never;

type RowProviderOption<Row, KEY extends string> = Row extends {
  readonly providerOptions: { readonly [K in KEY]: infer CAP };
}
  ? CAP
  : undefined;

declare const lessSuggestedValue: unique symbol;

/**
 * Suggests the model's values while still accepting every value in the
 * endpoint schema. TypeScript omits the intersection from literal completions.
 */
type NarrowStringEnum<ALLOWED extends string, FULL extends string> =
  | Extract<FULL, ALLOWED>
  | (Exclude<FULL, ALLOWED> & { readonly [lessSuggestedValue]?: never });

type AllowAdditionalOptions<T> = T & {
  [key: string]: JSONValue | undefined;
};

type NarrowedReasoningEffort<Row> = Row extends {
  readonly reasoningEfforts: readonly (infer EFFORT extends string)[];
}
  ? EFFORT | (string & {})
  : string;

type NarrowedReasoningEffortUpdate<Row> = Row extends {
  readonly reasoningEfforts: readonly (infer EFFORT extends string)[];
}
  ?
      | NarrowStringEnum<
          Extract<
            NonNullable<
              OpenAILanguageModelResponsesOptions['reasoningEffortUpdate']
            >,
            EFFORT
          >,
          NonNullable<
            OpenAILanguageModelResponsesOptions['reasoningEffortUpdate']
          >
        >
      | undefined
  : OpenAILanguageModelResponsesOptions['reasoningEffortUpdate'];

type NarrowedReasoningMode<Row> =
  RowProviderOption<Row, 'reasoningMode'> extends {
    readonly condition: 'Only standard mode.';
  }
    ?
        | NarrowStringEnum<
            'standard',
            NonNullable<OpenAILanguageModelResponsesOptions['reasoningMode']>
          >
        | undefined
    : RowProviderOption<Row, 'reasoningMode'> extends {
          readonly condition: 'Only pro mode.';
        }
      ?
          | NarrowStringEnum<
              'pro',
              NonNullable<OpenAILanguageModelResponsesOptions['reasoningMode']>
            >
          | undefined
      : OpenAILanguageModelResponsesOptions['reasoningMode'];

type NarrowedReasoningContext<Row> =
  RowProviderOption<Row, 'reasoningContext'> extends {
    readonly condition: 'Only auto and current_turn.';
  }
    ?
        | NarrowStringEnum<
            'auto' | 'current_turn',
            NonNullable<OpenAILanguageModelResponsesOptions['reasoningContext']>
          >
        | undefined
    : OpenAILanguageModelResponsesOptions['reasoningContext'];

type NarrowedPromptCacheRetention<Row> =
  RowProviderOption<Row, 'promptCacheRetention'> extends {
    readonly condition: 'Only 24h retention.';
  }
    ?
        | NarrowStringEnum<
            '24h',
            NonNullable<
              OpenAILanguageModelResponsesOptions['promptCacheRetention']
            >
          >
        | null
        | undefined
    : OpenAILanguageModelResponsesOptions['promptCacheRetention'];

type AllowedServiceTiers<Row> =
  | 'auto'
  | 'default'
  | (Row extends { readonly flexProcessing: true } ? 'flex' : never)
  | (Row extends { readonly priorityProcessing: true }
      ? 'priority' | 'fast'
      : never)
  | (RowProviderOption<Row, 'serviceTier'> extends {
      readonly condition:
        | 'ultrafast is not supported.'
        | 'flex and ultrafast are not supported.';
    }
      ? never
      : 'ultrafast');

type NarrowedServiceTier<Row> =
  | NarrowStringEnum<
      AllowedServiceTiers<Row>,
      NonNullable<OpenAILanguageModelResponsesOptions['serviceTier']>
    >
  | null
  | undefined;

type NarrowedTextVerbosity<Row> =
  RowProviderOption<Row, 'textVerbosity'> extends {
    readonly condition: 'Only medium verbosity.';
  }
    ?
        | NarrowStringEnum<
            'medium',
            NonNullable<OpenAILanguageModelResponsesOptions['textVerbosity']>
          >
        | null
        | undefined
    : OpenAILanguageModelResponsesOptions['textVerbosity'];

type NarrowedInclude<Row> =
  RowProviderOption<Row, 'include'> extends {
    readonly condition: 'message.output_text.logprobs is not supported.';
  }
    ?
        | Array<
            NarrowStringEnum<
              Exclude<
                NonNullable<
                  OpenAILanguageModelResponsesOptions['include']
                >[number],
                'message.output_text.logprobs'
              >,
              NonNullable<
                OpenAILanguageModelResponsesOptions['include']
              >[number]
            >
          >
        | null
        | undefined
    : OpenAILanguageModelResponsesOptions['include'];

type UnsupportedResponsesOptionKeys<Row> =
  | (Row extends { readonly logprobs: false } ? 'logprobs' : never)
  | (Row extends { readonly tools: { readonly usage: false } }
      ? 'maxToolCalls' | 'parallelToolCalls' | 'allowedTools'
      : never)
  | (Row extends { readonly reasoningEfforts: undefined }
      ?
          | 'reasoningEffort'
          | 'reasoningSummary'
          | 'reasoningMode'
          | 'reasoningContext'
      : never)
  | (Row extends { readonly configurationUpdates: false }
      ? 'reasoningEffortUpdate'
      : never)
  | (Row extends { readonly promptCacheOptions: false }
      ? 'promptCacheOptions'
      : never)
  | (Row extends { readonly promptCacheRetention: false }
      ? 'promptCacheRetention'
      : never)
  | {
      [K in keyof OpenAILanguageModelResponsesOptions]: RowProviderOption<
        Row,
        K
      > extends false
        ? K
        : never;
    }[keyof OpenAILanguageModelResponsesOptions];

type OpenAIResponsesOptionsForRow<Row> = AllowAdditionalOptions<{
  [K in keyof OpenAILanguageModelResponsesOptions as K extends UnsupportedResponsesOptionKeys<Row>
    ? never
    : K]: K extends 'reasoningEffort'
    ? NarrowedReasoningEffort<Row> | null | undefined
    : K extends 'reasoningEffortUpdate'
      ? NarrowedReasoningEffortUpdate<Row>
      : K extends 'reasoningMode'
        ? NarrowedReasoningMode<Row>
        : K extends 'reasoningContext'
          ? NarrowedReasoningContext<Row>
          : K extends 'promptCacheRetention'
            ? NarrowedPromptCacheRetention<Row>
            : K extends 'serviceTier'
              ? NarrowedServiceTier<Row>
              : K extends 'textVerbosity'
                ? NarrowedTextVerbosity<Row>
                : K extends 'include'
                  ? NarrowedInclude<Row>
                  : OpenAILanguageModelResponsesOptions[K];
}>;

/**
 * Model-aware OpenAI Responses provider options derived from the model catalog.
 * Unsupported options and values are hidden from autocomplete while preserving
 * backwards compatibility with existing callers.
 */
export type OpenAIResponsesModelProviderOptions<MODEL_ID extends string> =
  string extends MODEL_ID
    ? AllowAdditionalOptions<OpenAILanguageModelResponsesOptions>
    : MODEL_ID extends unknown
      ? [ResolveOpenAIModelRow<MODEL_ID>] extends [never]
        ? AllowAdditionalOptions<OpenAILanguageModelResponsesOptions>
        : OpenAIResponsesOptionsForRow<ResolveOpenAIModelRow<MODEL_ID>>
      : never;

type UnsupportedChatOptionKeys<Row> =
  | (Row extends { readonly logprobs: false } ? 'logprobs' : never)
  | (Row extends { readonly tools: { readonly usage: false } }
      ? 'parallelToolCalls'
      : never)
  | (Row extends { readonly reasoningEfforts: undefined }
      ? 'reasoningEffort'
      : never)
  | (Row extends { readonly promptCacheOptions: false }
      ? 'promptCacheOptions'
      : never)
  | (Row extends { readonly promptCacheRetention: false }
      ? 'promptCacheRetention'
      : never)
  | {
      [K in keyof OpenAILanguageModelChatOptions]: RowProviderOption<
        Row,
        K
      > extends false
        ? K
        : never;
    }[keyof OpenAILanguageModelChatOptions];

type NarrowedChatReasoningEffort<Row> = Row extends {
  readonly reasoningEfforts: readonly (infer EFFORT extends string)[];
}
  ? NarrowStringEnum<
      Extract<
        NonNullable<OpenAILanguageModelChatOptions['reasoningEffort']>,
        EFFORT
      >,
      NonNullable<OpenAILanguageModelChatOptions['reasoningEffort']>
    >
  : NonNullable<OpenAILanguageModelChatOptions['reasoningEffort']>;

type OpenAIChatOptionsForRow<Row> = AllowAdditionalOptions<{
  [K in keyof OpenAILanguageModelChatOptions as K extends UnsupportedChatOptionKeys<Row>
    ? never
    : K]: K extends 'reasoningEffort'
    ? NarrowedChatReasoningEffort<Row> | undefined
    : K extends 'promptCacheRetention'
      ? Exclude<NarrowedPromptCacheRetention<Row>, null>
      : K extends 'serviceTier'
        ? Exclude<NarrowedServiceTier<Row>, null>
        : K extends 'textVerbosity'
          ? Exclude<NarrowedTextVerbosity<Row>, null>
          : OpenAILanguageModelChatOptions[K];
}>;

/**
 * Model-aware OpenAI Chat Completions provider options derived from the model
 * catalog.
 */
export type OpenAIChatModelProviderOptions<MODEL_ID extends string> =
  string extends MODEL_ID
    ? AllowAdditionalOptions<OpenAILanguageModelChatOptions>
    : MODEL_ID extends unknown
      ? [ResolveOpenAIModelRow<MODEL_ID>] extends [never]
        ? AllowAdditionalOptions<OpenAILanguageModelChatOptions>
        : OpenAIChatOptionsForRow<ResolveOpenAIModelRow<MODEL_ID>>
      : never;

export type OpenAICompletionModelProviderOptions =
  AllowAdditionalOptions<OpenAILanguageModelCompletionOptions>;
