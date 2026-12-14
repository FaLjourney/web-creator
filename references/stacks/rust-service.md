# Stack: Rust service (add-on)

This guide is for an **add-on service** written in Rust next to the main website, not for the whole website.

## When to use Rust

Use it when there is a clear need:

- Heavy computation: image or video processing, large report generation, complex pricing or recommendation calculations.
- APIs with very high traffic or very low latency.
- Real-time services that hold many connections.
- WebAssembly modules run in the browser.

For pages, ordinary CRUD, sign-in, and checkout, Rust adds a second language, build time, and deploy work without meaningful benefit. Explain this to the user in simple language before adding a Rust service.

## Identity

- Language: Rust (stable)
- Web framework: Axum on the Tokio runtime
- Database access: SQLx (PostgreSQL, including the Supabase database)
- Serialization: serde; logging: tracing
- Official documentation: <https://www.rust-lang.org/learn>, <https://docs.rs/axum>, <https://docs.rs/sqlx>

## Prerequisites

| Tool | Check command | Notes |
|---|---|---|
| Rust | `rustc --version`, `cargo --version` | Install through rustup |
| Docker | `docker --version` | For building the deploy image |

## Commands

| Purpose | Command |
|---|---|
| Create project | `cargo new <name>` |
| Add a dependency | `cargo add <crate>`; check the needed features (for example Tokio runtime features and the SQLx Postgres driver) in the crate documentation |
| Dev server | `cargo run` (optionally `cargo watch` for automatic reload) |
| Production build | `cargo build --release` |
| Format | `cargo fmt` |
| Lint | `cargo clippy -- -D warnings` |
| Test | `cargo test` |
| Dependency audit | `cargo audit` (install `cargo-audit`) |

## Folder structure

| Content | Location |
|---|---|
| Entry point and router | `src/main.rs` |
| Handlers per feature | `src/routes/` |
| Database access | `src/db.rs` or `src/repo/` |
| Token verification | `src/auth.rs` |
| Configuration from env | `src/config.rs` |
| Deploy image | `Dockerfile` (multi-stage) |

## Integration with the main website

- **One migration owner**: when the database is managed by Supabase, migrations are still written in `supabase/migrations/`. The Rust service does not run its own migrations.
- **Authentication**: the website sends the user's Supabase access token in the `Authorization: Bearer <token>` header. The Rust service verifies the token with the project's JWKS (`https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`), with issuer `https://<project-ref>.supabase.co/auth/v1` and audience `authenticated`.
- **Authorization**: direct database connections from the service are not automatically subject to RLS like requests from the browser. Use a dedicated database role with minimum privileges, and check data ownership in the Rust code.
- **Service-to-service calls** (for example from jobs or webhooks): use a shared secret in an environment variable, not a user token.

## Deploy

- A Docker image on Fly.io, Railway, Render, or a VPS.
- Vercel also supports a Rust runtime for small functions; check the latest Vercel documentation before choosing this option.
- Environment variables: database URL, Supabase project ref or JWKS URL, service-to-service secret.

## Stack-specific security notes

- Avoid `unwrap()` on outside input; return clear HTTP errors.
- Limit request body size and set timeouts.
- SQL queries always use parameters (SQLx `query!` or `bind`), never string concatenation.
