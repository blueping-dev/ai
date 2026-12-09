/**
 * Accept previously widened strings for string-valued options while retaining
 * validation for inputs whose types still contain a specific literal.
 */
export type WidenProviderOptionStrings<OPTIONS, INPUT> = {
  [PROVIDER in keyof OPTIONS]: PROVIDER extends keyof INPUT
    ? WidenStrings<NonNullable<OPTIONS[PROVIDER]>, INPUT[PROVIDER]>
    : OPTIONS[PROVIDER];
};

type WidenStrings<OPTIONS, INPUT> = {
  [KEY in keyof OPTIONS]: KEY extends keyof INPUT
    ? string extends INPUT[KEY]
      ? Extract<OPTIONS[KEY], string> extends never
        ? OPTIONS[KEY]
        : OPTIONS[KEY] | string
      : OPTIONS[KEY]
    : OPTIONS[KEY];
};
