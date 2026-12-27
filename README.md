# Synapse

Friendly AI notes that write, link and talk through your ideas with you.
Synapse is a note-taking app with a light sticky-note design: white
surfaces, a violet primary color, colorful sticky-note cards and original
doodle illustrations. It is light theme only, by design. There is no dark
theme and no note sharing or collaboration.

**Live demo:** [https://synapse-theta-umber.vercel.app/](https://synapse-theta-umber.vercel.app/)

## Features

- **Rich text editor**: Tiptap-based editor with headings, lists, tasks,
  code blocks, slash commands, links between notes and private image
  uploads (stored in a private Supabase Storage bucket)
- **Knowledge graph**: See how your notes connect as an interactive node
  graph (React Flow)
- **AI chat**: Ask questions and get answers grounded in your own notes,
  with source notes linked under each reply and formatted Markdown answers
- **AI flashcards**: Generate flashcards from a note and study them
- **Voice-to-note**: Dictate in the editor using your browser speech
  recognition, with an AI cleanup step, in the language you pick in Settings
- **Templates**: Start a note from a ready-made template
- **Search**: Search note titles and content, with matched words
  highlighted and title matches ranked first
- **Settings**: Profile name, a doodle avatar picker, AI response style,
  voice input language, change password, export all notes as Markdown or
  JSON, and delete-my-data (notes, links, flashcards, chats and images)
- **Authentication**: Email and password auth with email confirmation and
  a forgot-password / reset-password flow (Supabase Auth)
- **Responsive dashboard**: Sidebar navigation across Dashboard, Notes,
  Graph, Chat, Study, Templates, Search and Settings, plus a command
  palette

## Tech stack

**Frontend**

- [Next.js](https://nextjs.org/) 16 (App Router) + React 19 + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) v4, with the design tokens in
  `app/globals.css`
- UI primitives in `components/ui/` (Radix based, shadcn-style components
  kept in the repo; the shadcn CLI package is not a dependency)
- [Tiptap](https://tiptap.dev/) rich text editor, with
  [tippy.js](https://atomiks.github.io/tippy.js/) popups for slash commands
  and note links
- [React Flow](https://reactflow.dev/) graph visualization
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)
  for the auth forms and validation
- [Framer Motion](https://www.framer.com/motion/) for landing page reveals
- [Sonner](https://sonner.emilkowal.ski/) toast notifications,
  [cmdk](https://cmdk.paco.me/) command palette,
  [Lucide](https://lucide.dev/) icons

Data fetching is plain `fetch` plus the Supabase client, with small hooks
in `lib/hooks/`. There is no global state or query-cache library.

**Backend / services**

- [Supabase](https://supabase.com/): authentication, Postgres database and
  private image storage, protected by row level security policies
  (`supabase/migrations/`)
- Next.js API routes (`app/api/`) as the server-side layer for notes,
  graph data and AI calls, so API keys are never exposed to the browser
- [Google Gemini](https://ai.google.dev/) for chat, flashcards and voice
  cleanup, called only from the server

## Project structure

```
synapse/
├── app/
│   ├── (auth)/          login, signup, forgot/reset password
│   ├── (dashboard)/     dashboard, notes, graph, chat, study,
│   │                    templates, search, settings
│   ├── api/             notes, graph and AI routes (server-side)
│   ├── auth/callback/   email confirmation landing page
│   ├── privacy/  terms/
│   ├── layout.tsx       root layout, metadata and social cards
│   ├── icon.svg         favicon (purple sticky note with a lightbulb)
│   └── globals.css      Tailwind v4 theme and sticky-note palette
├── components/
│   ├── editor/          Tiptap extensions and editor controls
│   ├── graph/           knowledge graph pieces
│   ├── shared/          navbar, sidebar, chat, doodles, avatar, logo
│   └── ui/              Radix based UI primitives
├── lib/
│   ├── hooks/           notes, chat, conversations, flashcards, graph
│   ├── avatar.ts        avatar choices and storage
│   ├── metadata.ts      page title and social card helper
│   ├── supabase.ts      browser Supabase client (anon key, RLS protected)
│   └── validations.ts   shared Zod schemas, including the password policy
├── supabase/migrations/ row level security policies
└── docs/SUPABASE_SETUP.md
```

Route groups `(auth)` and `(dashboard)` keep separate layouts without
affecting the URL structure. The signed-in dashboard pages are client
components, so they use the root layout title; public pages set their own
titles through `lib/metadata.ts`.

## Getting started

### Prerequisites

- Node.js 20 or newer
- A Supabase project (URL + anon key)
- A Google Gemini API key

### Installation

```bash
git clone https://github.com/Zahrabatool-dev/synapse.git
cd synapse
npm install
```

### Environment variables

Copy `.env.example` to `.env.local` and fill in the same names. On Vercel,
set them under Project, Settings, Environment Variables. Never commit real
values; `.env.local` is gitignored.

| Name | Where it is used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server Supabase client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server Supabase client (row level security keeps data private) |
| `GEMINI_API_KEY` | Server only, never exposed to the browser |

There is no Supabase service role key in this app, by design. That is why
Settings offers delete-my-data rather than full account deletion: removing
the auth account itself needs the project owner, as explained in the app
and the privacy policy.

### Supabase and email setup

Follow [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) once, in order. It
covers custom SMTP through Brevo (so confirmation email actually sends
instead of hitting the built-in sender limit), keeping email confirmation
on, the redirect URLs for local and production, rate limits, the password
policy (at least 8 characters with a lowercase letter, an uppercase letter
and a number), applying the row level security SQL from
`supabase/migrations/`, and verifying the private `note-images` bucket.

### Run the dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Design system

Theming is driven by CSS variables in `app/globals.css` (Tailwind v4
`@theme inline` block) mapped into Tailwind's color system. Utility classes
like `bg-background`, `text-primary`, `bg-accent-soft` and the `bg-sticky-*`
card colors always resolve to the friendly sticky-note palette. The theme
is forced to light in `app/layout.tsx`.

## License

This project is a personal/portfolio project. All rights reserved unless
otherwise specified.
