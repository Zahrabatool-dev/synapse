-- Synapse Phase 0: row level security (RLS) policies
-- ====================================================
-- Run this once in the Supabase dashboard SQL Editor (see
-- docs/SUPABASE_SETUP.md). It is safe to run again: every policy is
-- dropped if it exists, then recreated with the definition below.
--
-- Assumed schema, inferred from the application code:
--   notes              (id, user_id, title, content, created_at, updated_at)
--   note_links         (id, source_note_id, target_note_id)
--   chat_conversations (id, user_id, title, created_at, updated_at)
--   chat_messages      (id, user_id, conversation_id, role, content, sources, created_at)
--   flashcards         (id, note_id, question, answer, created_at)
--   storage bucket     note-images, objects stored as <user_id>/<file>
--
-- Rule for every table: a signed-in user can only see and change their
-- own rows. Tables without a user_id column (note_links, flashcards)
-- check ownership through the note they belong to.

-- ---------------------------------------------------------------------
-- notes
-- ---------------------------------------------------------------------
alter table public.notes enable row level security;

drop policy if exists "notes_select_own" on public.notes;
create policy "notes_select_own"
  on public.notes for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notes_insert_own" on public.notes;
create policy "notes_insert_own"
  on public.notes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "notes_update_own" on public.notes;
create policy "notes_update_own"
  on public.notes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notes_delete_own" on public.notes;
create policy "notes_delete_own"
  on public.notes for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- note_links (owned through both endpoint notes)
-- ---------------------------------------------------------------------
alter table public.note_links enable row level security;

drop policy if exists "note_links_select_own" on public.note_links;
create policy "note_links_select_own"
  on public.note_links for select
  to authenticated
  using (
    exists (
      select 1 from public.notes
      where notes.id = note_links.source_note_id
        and notes.user_id = auth.uid()
    )
    and exists (
      select 1 from public.notes
      where notes.id = note_links.target_note_id
        and notes.user_id = auth.uid()
    )
  );

drop policy if exists "note_links_insert_own" on public.note_links;
create policy "note_links_insert_own"
  on public.note_links for insert
  to authenticated
  with check (
    exists (
      select 1 from public.notes
      where notes.id = note_links.source_note_id
        and notes.user_id = auth.uid()
    )
    and exists (
      select 1 from public.notes
      where notes.id = note_links.target_note_id
        and notes.user_id = auth.uid()
    )
  );

drop policy if exists "note_links_delete_own" on public.note_links;
create policy "note_links_delete_own"
  on public.note_links for delete
  to authenticated
  using (
    exists (
      select 1 from public.notes
      where notes.id = note_links.source_note_id
        and notes.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
-- chat_conversations
-- ---------------------------------------------------------------------
alter table public.chat_conversations enable row level security;

drop policy if exists "chat_conversations_select_own" on public.chat_conversations;
create policy "chat_conversations_select_own"
  on public.chat_conversations for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "chat_conversations_insert_own" on public.chat_conversations;
create policy "chat_conversations_insert_own"
  on public.chat_conversations for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "chat_conversations_update_own" on public.chat_conversations;
create policy "chat_conversations_update_own"
  on public.chat_conversations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "chat_conversations_delete_own" on public.chat_conversations;
create policy "chat_conversations_delete_own"
  on public.chat_conversations for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- chat_messages (owned directly, and the conversation must be theirs)
-- ---------------------------------------------------------------------
alter table public.chat_messages enable row level security;

drop policy if exists "chat_messages_select_own" on public.chat_messages;
create policy "chat_messages_select_own"
  on public.chat_messages for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "chat_messages_insert_own" on public.chat_messages;
create policy "chat_messages_insert_own"
  on public.chat_messages for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.chat_conversations
      where chat_conversations.id = chat_messages.conversation_id
        and chat_conversations.user_id = auth.uid()
    )
  );

drop policy if exists "chat_messages_delete_own" on public.chat_messages;
create policy "chat_messages_delete_own"
  on public.chat_messages for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- flashcards (owned through their note)
-- ---------------------------------------------------------------------
alter table public.flashcards enable row level security;

drop policy if exists "flashcards_select_own" on public.flashcards;
create policy "flashcards_select_own"
  on public.flashcards for select
  to authenticated
  using (
    exists (
      select 1 from public.notes
      where notes.id = flashcards.note_id
        and notes.user_id = auth.uid()
    )
  );

drop policy if exists "flashcards_insert_own" on public.flashcards;
create policy "flashcards_insert_own"
  on public.flashcards for insert
  to authenticated
  with check (
    exists (
      select 1 from public.notes
      where notes.id = flashcards.note_id
        and notes.user_id = auth.uid()
    )
  );

drop policy if exists "flashcards_delete_own" on public.flashcards;
create policy "flashcards_delete_own"
  on public.flashcards for delete
  to authenticated
  using (
    exists (
      select 1 from public.notes
      where notes.id = flashcards.note_id
        and notes.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
-- Storage: private note-images bucket, owner-folder access only.
-- The app stores images as <user_id>/<random>.<ext>, so the first path
-- segment must equal the signed-in user's id. SVG is excluded because
-- SVG files can carry script.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'note-images',
  'note-images',
  false,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/gif', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

drop policy if exists "note_images_select_own" on storage.objects;
create policy "note_images_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'note-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "note_images_insert_own" on storage.objects;
create policy "note_images_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'note-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "note_images_update_own" on storage.objects;
create policy "note_images_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'note-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'note-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "note_images_delete_own" on storage.objects;
create policy "note_images_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'note-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
