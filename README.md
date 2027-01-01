# AMANAR HONEY: production release

Prepared files only, made from the project source; do not edit here and never merge into `main`.

- `production-website/`: Vercel project `amanar-honey-website`
- `production-crm/`: Vercel project `amanar-honey-crm`

Both build with `node build.mjs` and two environment variables: `AMANAR_SUPABASE_URL` and `AMANAR_SUPABASE_PUBLISHABLE_KEY` (the public key). Nothing deploys by itself from this branch.
