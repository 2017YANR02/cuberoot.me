// A console listener identifies the emulator process without matching unrelated windows by title.
export function focusEmulatorWindow(port, run) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('无法定位这个模拟器的窗口。');
  }
  if (process.platform === 'darwin') {
    const output = run('/usr/sbin/lsof', ['-nP', '-tiTCP:' + port, '-sTCP:LISTEN'], { timeout: 5000 });
    const pids = [...new Set(output.split(/\s+/).filter(value => /^\d+$/.test(value)))];
    if (pids.length !== 1) throw new Error('无法唯一定位这个模拟器的窗口。');
    run('/usr/bin/xcrun', ['swift', '-e', `
      import AppKit
      guard let pid = Int32(CommandLine.arguments.last ?? ""),
            let app = NSRunningApplication(processIdentifier: pid),
            app.activationPolicy != .prohibited else { exit(1) }
      app.unhide()
      exit(app.activate(options: [.activateAllWindows, .activateIgnoringOtherApps]) ? 0 : 1)
    `, pids[0]], { timeout: 15000 });
  } else if (process.platform === 'win32') {
    run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
      $owners = @(Get-NetTCPConnection -State Listen -LocalPort ${port} | Select-Object -ExpandProperty OwningProcess -Unique)
      if ($owners.Count -ne 1) { exit 1 }
      $shell = New-Object -ComObject WScript.Shell
      if (-not $shell.AppActivate([int]$owners[0])) { exit 1 }
    `], { timeout: 15000 });
  } else {
    throw new Error('此平台无法切换到模拟器窗口。');
  }
}
