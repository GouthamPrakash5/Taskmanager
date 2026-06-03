# Migration 001 — Missing database collections

**Applies to:** Gap analysis Category 1 (REQ-021, REQ-030, REQ-032)  
**Database:** MongoDB (Mongoose)  
**Breaking changes:** None — additive only

## Root cause

SRS (`docs/03-database-design.md`) defines `taskHistory`, `taskTimeLogs`, `offerLetters`, and `documents` collections. The codebase had task attachment fields embedded on `Task` but no dedicated collections for history, time logs, HR offer letters, or employee documents.

## New collections

| Mongoose model | Collection name | Indexes |
|----------------|-----------------|---------|
| `TaskHistory` | `taskhistories` | `{ organizationId, taskId, createdAt }` |
| `TaskTimeLog` | `tasktimelogs` | `{ organizationId, taskId, loggedAt }`, `{ organizationId, userId, loggedAt }` |
| `OfferLetter` | `offerletters` | `{ organizationId, status, createdAt }`, `{ organizationId, candidateEmail }` |
| `EmployeeDocument` | `employeedocuments` | `{ organizationId, userId, isArchived }`, `{ organizationId, userId, type }` |

## Deployment steps

1. Deploy backend build that includes the new model files (no API changes in this migration).
2. Restart API processes so Mongoose registers models on startup.
3. **Optional (production):** Sync indexes explicitly:

```bash
cd backend
node -e "
require('ts-node/register');
require('tsconfig-paths/register');
const { connectDatabase } = require('./src/infrastructure/database/connection');
const { TaskHistoryModel } = require('./src/modules/tasks/infrastructure/models/taskHistory.model');
const { TaskTimeLogModel } = require('./src/modules/tasks/infrastructure/models/taskTimeLog.model');
const { OfferLetterModel } = require('./src/modules/hr/infrastructure/models/offerLetter.model');
const { EmployeeDocumentModel } = require('./src/modules/hr/infrastructure/models/document.model');

(async () => {
  await connectDatabase(process.env.MONGODB_URI);
  await Promise.all([
    TaskHistoryModel.syncIndexes(),
    TaskTimeLogModel.syncIndexes(),
    OfferLetterModel.syncIndexes(),
    EmployeeDocumentModel.syncIndexes(),
  ]);
  console.log('Indexes synced');
  process.exit(0);
})();
"
```

4. Verify: run `npm test -- --selectProjects integration -- models-collections`.

## Rollback

Remove new documents from the four collections if needed. Dropping collections is safe before APIs depend on them. No changes to existing collections.

## Next phase (Category 2)

Wire REST routes: `/tasks/:id/history`, `/tasks/:id/time-logs`, `/offer-letters/*`, `/documents/*`.
