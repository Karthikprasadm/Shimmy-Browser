/* tslint:disable */
/* eslint-disable */

/**
 * Compiled `adblock-rust` network request and cosmetic matcher.
 */
export class AdblockEngine {
  free(): void
  [Symbol.dispose](): void
  /**
   * Returns a CSS stylesheet hiding cosmetic ad selectors for `url`, or an empty string.
   */
  cosmeticCss(url: string): string
  /**
   * Loads an engine from bytes previously produced by [`Self::serialize`].
   */
  static fromSerialized(bytes: Uint8Array): AdblockEngine
  /**
   * Returns any scriptlet JavaScript generated for `url`, or an empty string.
   */
  injectedScript(url: string): string
  /**
   * Parses newline-delimited EasyList / EasyPrivacy / Adblock Plus rules.
   */
  constructor(rules_text: string)
  /**
   * Serializes the compiled engine into a compact binary snapshot.
   */
  serialize(): Uint8Array
  /**
   * Returns `true` when the request matches a blocking rule without an exception.
   */
  shouldBlock(
    url: string,
    source_url: string,
    request_type: string,
    method: string,
  ): boolean
}

export type InitInput =
  | RequestInfo
  | URL
  | Response
  | BufferSource
  | WebAssembly.Module

export interface InitOutput {
  readonly memory: WebAssembly.Memory
  readonly __wbg_adblockengine_free: (a: number, b: number) => void
  readonly adblockengine_cosmeticCss: (
    a: number,
    b: number,
    c: number,
    d: number,
  ) => void
  readonly adblockengine_fromSerialized: (
    a: number,
    b: number,
    c: number,
  ) => void
  readonly adblockengine_injectedScript: (
    a: number,
    b: number,
    c: number,
    d: number,
  ) => void
  readonly adblockengine_new: (a: number, b: number) => number
  readonly adblockengine_serialize: (a: number, b: number) => void
  readonly adblockengine_shouldBlock: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
    g: number,
    h: number,
    i: number,
  ) => number
  readonly __wbindgen_add_to_stack_pointer: (a: number) => number
  readonly __wbindgen_export: (a: number, b: number) => number
  readonly __wbindgen_export2: (
    a: number,
    b: number,
    c: number,
    d: number,
  ) => number
  readonly __wbindgen_export3: (a: number, b: number, c: number) => void
}

export type SyncInitInput = BufferSource | WebAssembly.Module

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(
  module: { module: SyncInitInput } | SyncInitInput,
): InitOutput

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init(
  module_or_path?:
    | { module_or_path: InitInput | Promise<InitInput> }
    | InitInput
    | Promise<InitInput>,
): Promise<InitOutput>
