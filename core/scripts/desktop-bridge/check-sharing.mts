// Run locally on the Pro. Live tests use only the paired win alias.
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const src = import.meta.dirname
const checks = join(src, 'checks')
const scratch = resolve(src, '../../../.tmp/scratch')
const args = process.argv.slice(2)
if (args.some(a => !['--live', '--display', '--mini'].includes(a)) ||
    (args.includes('--display') && !args.includes('--live')) || (args.includes('--mini') && args.length !== 1)) {
  throw Error('Usage: node check-sharing.mts [--live [--display] | --mini]')
}
mkdirSync(scratch, { recursive: true })
const work = mkdtempSync(join(scratch, 'sharing-check-'))
const start = Date.now()
function run(command: string, options: string[], cwd = checks) {
  execFileSync(command, options, { cwd, stdio: 'inherit' })
}
const ssh = ['-oBatchMode=yes', '-oConnectTimeout=4', '-oServerAliveInterval=3', '-oServerAliveCountMax=2']
function win(command: string) {
  run('ssh', [...ssh, 'win', command])
}
async function live() {
  const name = 'CubeRootProbe' + randomUUID().replaceAll('-', '')
  const folder = '%LOCALAPPDATA%\\CubeRootCross\\' + name
  const test = join(work, 'check')
  run('swiftc', ['-parse-as-library', 'live.swift', '-o', test])
  if (args.includes('--mini')) {
    run(test, args)
    return
  }
  const account = execFileSync('ssh', [...ssh, 'win', 'whoami'], { encoding: 'utf8' }).trim()
  if (account.toLowerCase() !== 'cross\\cuberoot') throw Error('Unexpected Windows account')
  win('mkdir ' + folder)
  let registered = false
  try {
    run('scp', [...ssh, '-q', 'CursorProbe.cs', 'win:AppData/Local/CubeRootCross/' + name + '/'])
    win('cd /d ' + folder + ' && %WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe /nologo /target:winexe CursorProbe.cs')
    win('schtasks /create /tn ' + name + ' /tr "' + folder + '\\CursorProbe.exe" /sc ONCE /st 00:00 /it /ru CubeRoot >nul 2>&1')
    registered = true
    win('schtasks /run /tn ' + name + ' >nul')
    // Let the Swift runner restore sharing before we remove its probe.
    const interrupted = () => { process.exitCode = 130 }
    process.on('SIGINT', interrupted)
    try {
      run(test, [name, ...args])
    } finally {
      process.off('SIGINT', interrupted)
    }
  } finally {
    if (registered) {
      win('schtasks /end /tn ' + name + ' >nul & schtasks /delete /tn ' + name + ' /f >nul')
    }
    // Task Scheduler acknowledges stop before the executable is released.
    for (let i = 0; ; i++) {
      await sleep(i === 0 ? 1600 : 500)
      try {
        win('cd /d ' + folder + ' && (del /q CursorProbe.cs CursorProbe.exe sample.txt wake.test >nul 2>&1 & cd .. & rmdir ' + name + ' 2>nul)')
        break
      } catch (error) {
        if (i === 4) throw error
      }
    }
  }
}
try {
  const edges = join(work, 'edges')
  run('xcrun', ['clang', '-fobjc-arc', '-Wall', '-I', src, 'edges.m', '-framework', 'AppKit',
    '-framework', 'UniformTypeIdentifiers', '-framework', 'QuickLookThumbnailing', '-framework', 'ApplicationServices', '-o', edges])
  const output = execFileSync(edges, [], { cwd: checks, encoding: 'utf8' })
  if (output.split('\n').filter(line => line === 'capture').length !== 2) throw Error('Expected one region capture per Windows mode')
  console.log(output.trim().split('\n').at(-1))
  const routes = join(work, 'routes')
  // Compile the actual sender lookup without starting the desktop's event tap,
  // video viewer or Windows keyboard translator.
  const input = readFileSync(resolve(src, '../workspace-routing/RouteInput.swift'), 'utf8')
  const lookup = input.match(/^struct RouteHardware \{[\s\S]*?^\}/m)
  if (!lookup) throw Error('Missing RouteHardware in RouteInput.swift')
  const hardware = join(work, 'RouteHardware.swift')
  writeFileSync(hardware, 'import AppKit\nimport IOKit\n' + lookup[0] + '\n')
  run('swiftc', ['routes.swift', '../../workspace-routing/RouteModel.swift', hardware, '-o', routes])
  run(routes, [])
  if (args.includes('--live') || args.includes('--mini')) await live()
  console.log('PASS', args.join(' ') || 'offline', ((Date.now() - start) / 1000).toFixed(1) + 's')
} finally {
  rmSync(work, { force: true, recursive: true })
}
