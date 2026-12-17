# Marlow • The Restless Bell

A multiplayer role-playing game on Marlow High Street. The browser renders the town with Three.js. A Cloudflare Worker simulates the shared world in 100 ms steps. D1 stores the current world and inactive profiles. A revision check prevents concurrent updates awarding the same item twice.

## Local Worker preview

Use Node.js 24 and pnpm 11. From this directory run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm validate
pnpm exec wrangler d1 migrations apply DB --local
pnpm dev
```

Open [the preview](http://127.0.0.1:4181/). The database is local. This checkout excludes the production Site identity and credentials.

The public link opens one shared world for up to 24 active adventurers. Each browser creates a random character key. Clearing site data removes access to that character. Names and chat are visible to other players. The Invite button shares only the public link.

The engine directory contains the game rules and client. The build embeds only the entry page, browser bundle, stylesheet, pixel font and the included third-party licences as public files. It does not import any local saves.
