import { unbound } from '@unbound-app/cli/rollup';

// bytecode: false — чтобы сборка не требовала бинарник hermesc.
// Когда понадобится Hermes bytecode (.hbc), просто убери второй аргумент.
const config = unbound(import.meta.url, { bytecode: false });

// Workaround for @unbound-app/cli + rollup-plugin-swc3:
// swc-minify runs after rollup-plugin-iife with SWC's default module mode, which drops
// the IIFE's `var index = ...` binding and strips `start`, `stop`, and `SettingsPanel`.
config.plugins = config.plugins.filter((plugin) => plugin?.name !== 'swc-minify');

export default config;
