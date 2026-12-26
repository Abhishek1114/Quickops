# QuickOps Queue

A small Next.js + TypeScript operations queue with a local SQLite database and deterministic capacity-aware assignment.

## Demo

- [Watch Demo](https://drive.google.com/file/d/1y0LuGUXuI9xUxJiT5yKbLq-m6GkrNzeE/view?usp=sharing)

## Requirements

- Node.js 20+
- npm

## Run locally

cmd commands:
npm install
npm run dev


Open http://localhost:3000.
The first server start creates `data/quickops.sqlite` and seeds it from `seed.json`. The SQLite file is retained across restarts. To reset to the original sample data, stop the server and delete `data/quickops.sqlite` .

Run tests:

cmd commands :
npm test


Build production assets:

cmd commands:
npm run build
npm start


## API

- `GET /api/queue` — agents and requests, including assignment and unassigned reason.
- `POST /api/queue` — create a request. JSON fields: `title`, `priority`, `skill`, `effortPoints`.
- `POST /api/assign` — assign all currently unassigned requests and return a run summary.

Invalid JSON and invalid field values return HTTP 400 with an explanatory `error`. Unexpected persistence/processing errors return HTTP 500.



### Data model
SQLite has separate `agents` and `requests` tables. Agent skills are stored as JSON text; request assignment is represented by nullable `assignedAgentId` and `unassignedReason` columns. Request IDs and timestamps are generated server-side. The seed is inserted only when each table is empty, so subsequent restarts preserve added requests and assignments.

### Algorithm
Only requests without an assigned agent are considered. They are sorted by priority ascending, creation timestamp ascending, then ID ascending. For each request, agents are filtered by skill and remaining capacity. The eligible agent with the greatest remaining capacity after taking the request is selected; ties use ascending agent ID. Capacity is decremented immediately, so it is shared across the run and across already assigned work. Existing assignments are not rewritten.

### Assumptions
- “Most capacity remaining after assignment” means compare `remainingCapacity - effortPoints`; since all eligible candidates for one request subtract the same effort, this is equivalent to comparing current remaining capacity.
- A request without an assignment and without a recorded reason is considered new/pending until the next assignment run.
- Re-running assignment reports only newly assigned requests; previous assignments remain untouched. Unassigned reasons are recalculated for still-unassigned requests.


### Confirmation about Generative AI :
I have not use generative AI for building solution.

