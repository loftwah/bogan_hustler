// Browser engines start detached on POSIX. Record the leader before the
// launch call can return a connected browser to the test.
const { ChildProcess, execFileSync } =
  process.getBuiltinModule('node:child_process')
const { appendFileSync } = process.getBuiltinModule('node:fs')
const spawn = ChildProcess.prototype.spawn
ChildProcess.prototype.spawn = function (options) {
  const result = spawn.call(this, options)
  if (options.detached && this.pid && process.env.BOGAN_RUN) {
    const stamp = execFileSync(
      'ps',
      ['-p', String(this.pid), '-o', 'lstart='],
      { encoding: 'utf8' }
    ).trimEnd()
    appendFileSync(
      process.env.BOGAN_RUN + '/groups',
      JSON.stringify([this.pid, stamp]) + '\n'
    )
  }
  return result
}
