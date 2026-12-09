import type { JSONObject } from '../../json-value/json-value';

/**
 * Additional provider-specific options.
 * Options are additional input to the provider.
 * They are passed through to the provider from the AI SDK
 * and enable provider-specific functionality
 * that can be fully encapsulated in the provider.
 *
 * This enables us to quickly ship provider-specific functionality
 * without affecting the core AI SDK.
 *
 * The outer record is keyed by the provider name, and the inner
 * record is keyed by the provider-specific metadata key.
 *
 * ```ts
 * {
 *   "anthropic": {
 *     "cacheControl": { "type": "ephemeral" }
 *   }
 * }
 * ```
 */
export type SharedV4ProviderOptions = Record<string, JSONObject>;

/**
 * Attaches model-specific provider options typing to a model without changing
 * its runtime shape or breaking assignability to the base model interface.
 *
 * Uses an optional structural property (`'~providerOptions'`) so it works
 * across package boundaries and multiple copies of `@ai-sdk/provider`.
 */
export type WithProviderOptions<
  MODEL,
  PROVIDER_OPTIONS extends Record<string, Record<string, unknown> | undefined>,
> = MODEL & {
  readonly '~providerOptions'?: PROVIDER_OPTIONS;
};

/**
 * Extracts the model-specific provider options type attached via
 * `WithProviderOptions`, falling back to `SharedV4ProviderOptions` for models
 * without typed provider options.
 */
export type InferModelProviderOptions<MODEL> = MODEL extends {
  readonly '~providerOptions'?: infer PROVIDER_OPTIONS;
}
  ? [NonNullable<PROVIDER_OPTIONS>] extends [never]
    ? SharedV4ProviderOptions
    : [unknown] extends [NonNullable<PROVIDER_OPTIONS>]
      ? SharedV4ProviderOptions
      : NonNullable<PROVIDER_OPTIONS> & {
          [providerName: string]: JSONObject | undefined;
        }
  : SharedV4ProviderOptions;
