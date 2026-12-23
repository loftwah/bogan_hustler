import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'

export function stage(root) {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
  for (const name of files) {
    if (!fs.lstatSync(name).isFile())
      throw new Error('Expected a tracked regular file: ' + name)
    const target = join(root, name)
    fs.mkdirSync(dirname(target), { recursive: true })
    fs.copyFileSync(name, target, fs.constants.COPYFILE_FICLONE)
  }
  // Keep Vite transforms and transient build metadata in this run.
  fs.mkdirSync(join(root, 'node_modules'))
  for (const item of fs.readdirSync('node_modules')) {
    if (item.startsWith('.') && item !== '.bin') continue
    fs.symlinkSync(
      join(process.cwd(), 'node_modules', item),
      join(root, 'node_modules', item)
    )
  }
}
export function groups(root) {
  const file = join(root, 'groups')
  if (!fs.existsSync(file)) return []
  if (!fs.lstatSync(file).isFile()) throw new Error('Group record replaced')
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line))
}
