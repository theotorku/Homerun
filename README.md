# Homerun

A mobile-first family task management MVP built with React, Vite, Chakra UI, and Supabase.

## Features
- Email/password authentication (Supabase Auth)
- Create or join families via invite link
- Task management with assignments, priorities, and due dates
- Real-time task updates with Supabase subscriptions
- Optimistic UI updates for immediate user feedback
- Recurring tasks handled in the database
- Family activity feed

## Tech Stack
- React + Vite + TypeScript
- Chakra UI
- Supabase (Auth, Postgres, RLS)
- Vercel-ready deployment

## Setup
1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file:

```bash
cp .env.example .env
```

3. Add your Supabase credentials in `.env`:

```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

4. Run the app:

```bash
npm run dev
```

## Supabase Configuration
1. Create a new Supabase project.
2. Enable Email/Password auth in Supabase Auth settings.
3. Run the SQL schema located in `supabase/schema.sql` using the SQL Editor.
4. Enable Real-time for the `tasks` table:
   - Go to Database → Replication
   - Enable real-time for the `tasks` table
5. Copy the project URL and anon key into your `.env` file.

## Recurring Tasks
Recurring task logic is implemented in Postgres:
- Trigger on task completion creates the next instance.
- Assignments and priority are preserved.

See `supabase/schema.sql` for `next_due_date` and `handle_task_completion`.

## Deployment (Vercel)
1. Push the repository to GitHub.
2. Create a new Vercel project and import the repo.
3. Set the environment variables:

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

4. Build settings:
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

Deploy.

## Folder Structure
- `src/components`: Reusable UI components
- `src/pages`: App screens
- `src/hooks`: Custom React hooks (including real-time and optimistic updates)
- `src/lib`: Supabase client
- `src/examples`: Example components demonstrating features
- `supabase/schema.sql`: Database schema + RLS + triggers

## Real-time Features

The app includes real-time task synchronization and optimistic UI updates:

- **Real-time Updates**: Tasks automatically sync across all connected devices using Supabase subscriptions
- **Optimistic Updates**: Actions like marking tasks complete provide immediate feedback with automatic rollback on errors
- **Custom Hooks**:
  - `useRealtimeTasks`: Subscribe to task updates with filtering options
  - `useOptimisticTasks`: Perform task operations with optimistic UI updates

See [REALTIME_FEATURES.md](./REALTIME_FEATURES.md) for detailed documentation.

## Notes
- Members can only complete tasks assigned to them (enforced in RLS).
- Only admins can manage membership and delete tasks.
- Real-time subscriptions are automatically managed and cleaned up.