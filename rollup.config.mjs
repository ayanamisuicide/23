import { unbound } from '@unbound-app/cli/rollup';

// bytecode: false — чтобы сборка не требовала бинарник hermesc.
// Когда понадобится Hermes bytecode (.hbc), просто убери второй аргумент.
export default unbound(import.meta.url, { bytecode: false });
