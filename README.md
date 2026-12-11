# MovingHub

Customers who need to move meet verified movers, chat and negotiate here, then finish the arrangement offline. MovingHub never handles payment for a move. Specs: [`docs/`](docs/README.md). Agent rules: [`CLAUDE.md`](CLAUDE.md).

## Layout
- `apps/web`: Next.js web app (English at `/en`, Swahili at `/sw`)
- `packages/core`: domain rules (price guide, request/quote states, quote allowance, ratings, privacy), unit-tested
- `packages/api`: tRPC API (`me`, `pricing`, `directory`), served at `/api/trpc`
- `packages/db`: Drizzle schema, migrations, seed (launch areas, 10 demo movers, 3 customers)
- `packages/validators`: Zod input schemas
- `packages/i18n`: `en` and `sw` messages

## Run it
```sh
pnpm install
pnpm dev               # web on http://localhost:3000
pnpm test && pnpm typecheck
```

Database (needs Docker and the Supabase CLI):
```sh
cp .env.example .env   # fill SEND_SMS_HOOK_SECRET, then the keys `supabase start` prints
cp .env apps/web/.env.local
set -a && . ./.env && set +a
npx supabase start     # Postgres + PostGIS on :54322, Auth on :54321
pnpm db:migrate && pnpm db:seed
```
Sign in at `/en/sign-in` with any Kenyan number. Locally the code is printed in the `pnpm dev` terminal (`[sms] to +2547…`). Seeded users (movers `+254700000101`–`111`, customers `+254700000201`–`203`) are linked when you sign in with their number.

API tests need the seeded database: `pnpm --filter @movinghub/api test:db`.

After changing `packages/db/src/schema.ts`, run `pnpm db:generate` and commit the new migration.
