/**
 * createElogs — pail 实例工厂
 *
 * 把 CreateElogsOptions 映射为 @visulima/pail 的 createPail 配置，
 * 承担 console / file / redact 三项输出职责。
 */

import { createPail, type Processor, type Reporter } from "@visulima/pail";
import RedactProcessor from "@visulima/pail/processor/redact";
import { JsonFileReporter } from "@visulima/pail/reporter/file";
import { PrettyReporter } from "@visulima/pail/reporter/pretty";
import type { CreateElogsOptions } from "../interfaces";

/** elogs LogLevel → pail 级别字符串 */
const LEVEL_MAP = {
  DEBUG: "debug",
  ERROR: "error",
  INFO: "info",
  WARNING: "warn",
} as const;
export type PailLogLevel = (typeof LEVEL_MAP)[keyof typeof LEVEL_MAP];

export const toPailLevel = (level: keyof typeof LEVEL_MAP): PailLogLevel =>
  LEVEL_MAP[level];

/**
 * 根据 CreateElogsOptions 构建 pail 实例。
 * 每个 createLogger 调用创建一个独立实例（per-logger 隔离）。
 * @internal
 */
export const createPailInstance = (options: CreateElogsOptions) => {
  const config = options.config ?? {};

  const reporters: Reporter<string>[] = [];
  const processors: Processor<string>[] = [];

  // PII 脱敏放最前面，确保后续 reporter 拿到的都是脱敏后的数据
  if (config.autoRedact === true) {
    processors.push(new RedactProcessor());
  }

  // console 输出：PrettyReporter 自动检测 TTY 和颜色
  if (config.disableInternalLogger !== true) {
    reporters.push(new PrettyReporter());
  }

  // 文件输出：JsonFileReporter 接管原 file-sink + rotation-manager
  const filePath =
    config.logFilePath ??
    (options.file && typeof options.file === "object"
      ? options.file.path
      : undefined);

  if (filePath) {
    const rotation = config.logRotation;
    reporters.push(
      new JsonFileReporter({
        filePath,
        ...(rotation?.interval ? { interval: rotation.interval } : {}),
        ...(rotation?.maxSize ? { size: String(rotation.maxSize) } : {}),
        ...(rotation?.compression ? { compress: rotation.compression } : {}),
      })
    );
  }

  return createPail({
    processors,
    reporters,
    stderr: process.stderr,
    stdout: process.stdout,
  });
};

export type PailInstance = ReturnType<typeof createPailInstance>;
