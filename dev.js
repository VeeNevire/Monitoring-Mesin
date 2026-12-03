const { spawn } = require('child_process');
const path = require('path');

const services = [
  { name: 'BACKEND', cwd: path.join(__dirname, 'backend'), color: '\x1b[36m' },
  { name: 'FRONTEND', cwd: path.join(__dirname, 'frontend'), color: '\x1b[35m' },
];

const reset = '\x1b[0m';
const children = [];

function prefixStream(stream, label, color, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${color}[${label}]${reset} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) target.write(`${color}[${label}]${reset} ${buffer}\n`);
  });
}

function shutdown(signal = 'SIGTERM') {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}

for (const svc of services) {
  const child = spawn('npm', ['run', 'dev'], {
    cwd: svc.cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });

  prefixStream(child.stdout, svc.name, svc.color, process.stdout);
  prefixStream(child.stderr, svc.name, svc.color, process.stderr);

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`${svc.color}[${svc.name}]${reset} keluar dengan kode ${code}`);
    }
  });

  children.push(child);
}

process.on('SIGINT', () => {
  shutdown('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  shutdown('SIGTERM');
  process.exit(0);
});
