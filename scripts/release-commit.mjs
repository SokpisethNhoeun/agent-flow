// Makes the installable release of a commit: a commit on the `release` branch whose root is that
// commit's plugin/ folder, tagged v<version>. Orca installs and updates from the newest version tag
// and reads orca-plugin.json at the root, so users get only the plugin (not the source, tests or
// scripts), while the source stays on main.
//
//   node scripts/release-commit.mjs [repo-dir]   (default: this repository; run after committing)
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const repo = process.argv[2] ?? process.cwd()
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()

const version = JSON.parse(readFileSync(join(repo, 'plugin', 'orca-plugin.json'), 'utf8')).version
const tag = `v${version}`
if (git('tag', '--list', tag)) throw new Error(`${tag} already exists; raise the version first.`)
if (git('status', '--porcelain')) throw new Error('Commit everything first: the release is made from HEAD.')

const source = git('rev-parse', 'HEAD')
const tree = git('rev-parse', 'HEAD:plugin')
let parent = null
try {
  parent = git('rev-parse', '--verify', '--quiet', 'refs/heads/release')
} catch {
  // first release on this branch
}
const message = `Agent Flow ${tag}\n\nThe plugin/ folder of ${source}.`
const commit = git('commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message)
git('update-ref', 'refs/heads/release', commit)
git('tag', '-a', tag, commit, '-m', `Agent Flow ${tag}`)
console.log(JSON.stringify({ tag, commit, source }))
