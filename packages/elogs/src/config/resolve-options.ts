import type { CreateElogsOptions } from "../interfaces";
import { getPresetDefaults } from "./preset-registry";

/**
 * 内置 preset 名 —— 给 IDE 自动补全。
 * 任意字符串都能传,运行时从 registry 查表(用户可以通过
 * `registerPreset` 加自己的 preset)。
 *
 * @public
 */
export type LogPreset = "dev" | "prod" | "json" | (string & {});

const validateLogRotation = (config: CreateElogsOptions["config"]): void => {
  const logRotation = config?.logRotation;
  if (!logRotation) {
    return;
  }
  // pail 的 JsonFileReporter 自己验证轮转参数，这里只检查 compression 值
  if (
    logRotation.compression !== undefined &&
    logRotation.compression !== "gzip"
  ) {
    throw new Error(
      `createElogs: invalid logRotation config — Invalid compression algorithm: ${logRotation.compression}`
    );
  }
};

const mergeConfig = (
  base: NonNullable<CreateElogsOptions["config"]>,
  override?: CreateElogsOptions["config"]
): NonNullable<CreateElogsOptions["config"]> => {
  if (!override) {
    return base;
  }

  const merged: NonNullable<CreateElogsOptions["config"]> = {
    ...base,
    ...override,
  };

  if (base.logFilter || override.logFilter) {
    merged.logFilter = {
      ...base.logFilter,
      ...override.logFilter,
    };
  }

  if (base.logRotation || override.logRotation) {
    merged.logRotation = {
      ...base.logRotation,
      ...override.logRotation,
    };
  }

  return merged;
};

/** Applies preset defaults; explicit `config` keys override preset values.
 *
 * @internal
 */
export const resolveOptions = (
  options: CreateElogsOptions = {}
): CreateElogsOptions => {
  const { preset } = options;

  const resolved = preset
    ? {
        ...options,
        config: mergeConfig(
          getPresetDefaults(preset) ??
            (() => {
              throw new Error(`createElogs: invalid preset — ${preset}`);
            })(),
          options.config
        ),
      }
    : options;

  validateLogRotation(resolved.config);
  return resolved;
};
