# Software requirements

## Functional
The behaviour of each endpoint is in [api.md](api.md), each table in [database.md](database.md), and each staff permission in [roles-permissions.md](roles-permissions.md). Screens are listed in [information-architecture.md](information-architecture.md).

## Quality requirements
| Need | How it is met | How it is checked |
| --- | --- | --- |
| Correct scores | Replay on the server ([ADR 4](adr/0004-replay-verification.md)) | Unit and integration tests |
| WCAG 2.2 AA | Keyboard play, focus, labels, contrast tokens, reduced motion | Automated axe scan of 29 pages in both themes. A manual screen-reader pass is still needed. |
| Phones to wide screens | One layout from 360 to 1920 pixels | Overflow check at 360, plus screenshots |
| Fast first load | Game engines load only on their play page | Production build |
| Two languages | Typed message files with equal keys | Unit test on keys and placeholders |
| Safe data | Row-level security, append-only ledger and audit | Integration tests |
| Survives a crash | Embedded database reopens after a hard kill | `crash.test.ts` |

## Environment
Node.js 22 or later. No Docker, database server or account is needed to run locally.
