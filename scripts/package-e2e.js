const { spawnSync } = require('node:child_process');

const result = spawnSync('pnpm exec electron-forge package', {
  env: { ...process.env, E2E: '1' },
  shell: true,
  stdio: 'inherit',
});

if (result.error) throw result.error;
if (result.status !== 0) process.exitCode = result.status ?? 1;
