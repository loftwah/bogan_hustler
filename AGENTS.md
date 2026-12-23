# Bogan Hustler

Bun owns the lock and scripts. See [toolchain](docs/toolchain.md) for versions,
Pages and rollback. Keep the local save, trading rules, family mode, travel,
combat, audio controls and offline launch working together.

## Isolated checks

Use a separate checkout for changes. Stage new files before a check.
The runner copies tracked working files and links installed packages.
It leaves untracked files, local configuration and previous builds behind.

- Use `bun run test`, `bun run test:coverage` or `bun run validate` for the suite.
- Use `bun run test:build` for an expendable build, `bun run test:game` for a
  disposable preview and full input replay, and `bun run test:bookmark` for
  offline soundtrack recovery. See [browser setup](docs/play.md). Leave
  interactive development servers and the Vitest UI for user-managed sessions.
- Keep automated playback silent. Check the playhead and controls. Only use
  speakers if the owner explicitly asks. Leave system volume untouched.
- Use `bun run checks:inspect` to see the plan, `bun run checks:apply` to
  reclaim verified abandoned scratch, then `bun run checks:status`.
  Save the receipt and report leaks. Never signal a process by name.

The [MIT runner](scripts/lib/FOILBURY-LICENSE) adapts Dean Lofts’ Foilbury
checks. It keeps compact results, up to ten successes and three failures
for seven days. It limits scratch to 256 MiB for unit work or 512 MiB
for game, playback and build work, reserving at least 1 GiB free.
Routine allowances are 2 GiB per project across worktrees and 8 GiB for
the local portfolio. Release and rollback output has 4 GiB, pinned
investigations 1 GiB. Preserve protected evidence and report conflicts.

Before retiring a task checkout, check the exact path, local commits,
PR and merge equivalence, ignored and untracked files, open handles,
active agents and linked dependencies. Preserve unique work and media.
Only remove an inactive, fully accounted checkout using Git without force.
Record removals, retained exceptions and actual free space.
