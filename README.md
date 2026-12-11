# MovingHub

Customers who need to move meet verified movers, chat and negotiate here, then finish the arrangement offline. MovingHub never handles payment for a move. Specs: [`docs/`](docs/README.md). Agent rules: [`CLAUDE.md`](CLAUDE.md).

## Layout
- `apps/web`: Next.js web app (English at `/en`, Swahili at `/sw`)
- `packages/core`: domain rules (price guide, request/quote states, quote allowance, ratings, privacy), unit-tested
- `packages/db`: Drizzle schema, migrations, seed
- `packages/i18n`: `en` and `sw` messages

## Run it
```sh
pnpm install
pnpm dev               # web on http://localhost:3000
pnpm test && pnpm typecheck
```

Database (needs Docker and the Supabase CLI):
```sh
npx supabase init      # first time only
npx supabase start     # Postgres with PostGIS on :54322
cp .env.example .env
pnpm db:migrate && pnpm db:seed
```
After changing `packages/db/src/schema.ts`, run `pnpm db:generate` and commit the new migration.
