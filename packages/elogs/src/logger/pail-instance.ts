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

  // `useTransportsOnly` 也可以写在 root-level 的 transports 对象上
  const transportsConfig = Array.isArray(options.transports)
    ? undefined
    : options.transports;
  const useTransportsOnly =
    config.useTransportsOnly === true || transportsConfig?.only === true;

  const reporters: Reporter<string>[] = [];
  const processors: Processor<string>[] = [];

  // PII 脱敏放最前面，确保后续 reporter 拿到的都是脱敏后的数据
  if (config.autoRedact === true) {
    processors.push(new RedactProcessor());
  }

  // console 输出：PrettyReporter 自动检测 TTY 和颜色
  if (!(useTransportsOnly || config.disableInternalLogger === true)) {
    reporters.push(new PrettyReporter());
  }

  // 文件输出：JsonFileReporter 接管原 file-sink + rotation-manager
  const filePath =
    config.logFilePath ??
    (options.file && typeof options.file === "object"
      ? options.file.path
      : undefined);

  if (filePath && !(useTransportsOnly || config.disableFileLogging === true)) {
    const rotation = config.logRotation;
    reporters.push(
      new JsonFileReporter({
        error: {},
        filePath,
        ...(rotation?.interval ? { interval: rotation.interval } : {}),
        // elogs 的 maxSize 表示"单文件上限"，对应 rotating-file-stream 的 size
        ...(rotation?.maxSize ? { size: String(rotation.maxSize) } : {}),
        // maxFiles 表示"保留的轮转文件数量"
        ...(rotation?.maxFiles ? { maxFiles: rotation.maxFiles } : {}),
        // compress: true 走 Node 内置 zlib（gzip）；也可显式指定 compression
        ...(rotation?.compression || rotation?.compress
          ? { compress: rotation.compression ?? "gzip" }
          : {}),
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
