import { configDefaults, defineConfig } from "vitest/config"

// .claude/worktrees holds parallel agents' checkouts; their copies of the tests aren't ours.
export default defineConfig({ resolve: { tsconfigPaths: true }, test: { exclude: [...configDefaults.exclude, ".claude/**"] } })
