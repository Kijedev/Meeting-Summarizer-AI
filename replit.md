# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo (React Native) with Expo Router
- **AI**: OpenAI via Replit AI Integrations (audio transcription + GPT-5.2 summaries)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── meeting-summarizer/ # Expo React Native mobile app
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/ # OpenAI integration server lib
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Mobile App Features

The AI Meeting Summarizer app (artifacts/meeting-summarizer) includes:

1. **Meetings Tab** - View, create, filter meetings. Tap scheduled meetings to record audio
2. **Calendar Tab** - Connect device calendar, view upcoming events, import to app
3. **Settings Tab** - Stats, permissions management, AI info
4. **Meeting Detail** - View summary, transcript, key points, action items; share meeting

## AI Processing

- Audio recording: `expo-av` with microphone permissions
- Transcription: OpenAI `gpt-4o-mini-transcribe` model
- Summary & key points: OpenAI `gpt-5.2` chat completions
- Multi-language support (10+ languages)

## API Endpoints

- `GET /api/meetings` - List all meetings
- `POST /api/meetings` - Create meeting
- `GET /api/meetings/:id` - Get meeting
- `PUT /api/meetings/:id` - Update meeting
- `DELETE /api/meetings/:id` - Delete meeting
- `POST /api/meetings/:id/transcribe` - Upload audio, transcribe & summarize

## Database Schema

- `meetings` table: id, title, scheduledAt, duration, participants, transcript, summary, keyPoints, actionItems, language, status, audioPath, createdAt, updatedAt

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes
