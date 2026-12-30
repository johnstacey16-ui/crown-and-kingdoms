import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const simulationGroups = Object.freeze(['rules', 'ai', 'maps', 'war', 'stress']);

async function launch(group) {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../simulation-smoke.test.mjs', import.meta.url))], {
    env: {...process.env, CK_SKIP_CAMPAIGN:'1', CK_SMOKE_GROUP:group},
    stdio:'inherit'
  });
  const [status, signal] = await once(child, 'close');
  if (status !== 0) throw Error(signal || 'exit code ' + status);
}

// Overlap the long AI simulation with the shorter isolated checks on the same
// runner. Keep reporting every remaining check if one child fails.
export async function runSimulationGroups(run = launch, log = console) {
  const queue = ['ai', ...simulationGroups.filter(group => group !== 'ai')];
  const failures = [];
  async function worker() {
    while (queue.length) {
      const group = queue.shift();
      const start = Date.now();
      try {
        await run(group);
        log.log('Passed smoke group ' + group + ' in ' + (Date.now() - start) + ' ms');
      } catch (error) {
        log.error('Failed smoke group ' + group, error);
        failures.push(group);
      }
    }
  }
  await Promise.all([worker(), worker()]);
  return failures;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if ((await runSimulationGroups()).length) process.exitCode = 1;
}
