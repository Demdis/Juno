# Juno agent guidance

- Read [docs/development.md](./docs/development.md) for setup, local auth, and verification commands.
- Use `./dev-cli` for saved development authentication and authenticated `agent-browser` commands.
- Use `/__dev/users` only for local user inspection and switching; development routes must stay
  disabled in deployed environments.
- Never print or commit `.dev.vars`, `.dev/auth.json`, or `.dev/agent-browser-state.json`.
