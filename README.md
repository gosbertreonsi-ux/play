# Play — nested project collection

## Actual selected tree
```text
play/
  LEEHUB/
    README.md
    backend/
      server.js
      package.json
      package-lock.json
      .env.example
    frontend/
      src/
      public/
      package.json
      package-lock.json
      README.md
  Projects/projectmail-api/
    README.md
    compose.yaml
    examples/
    scripts/
    sql/
    src/
    tests/
    package.json
    package-lock.json
    tsconfig.json
    .env.example
  play/
    .github/
    activity.log
    commit_runner.sh
    data/
  README.md
```
Selected paths; ancillary files omitted.

## Architecture (declared by nested documentation)
```mermaid
flowchart LR
 UI[LEEHUB frontend] --> API[Express backend]
 API --> S[Supabase]
 PM[ProjectMail API] --> SQL[SQL resources]
```
These are separate nested projects; no integration between them is established. See [LEEHUB setup](LEEHUB/README.md) and [ProjectMail setup](Projects/projectmail-api/README.md). Install dependencies separately in each project, using npm ci where lockfiles exist. Review environment examples without committing credentials. Compare duplicate projects with canonical repositories before merging or deleting. Review commit_runner.sh and workflow permissions before execution. No verified public deployment or genuine screenshot review; no runtime tests or code changes.
