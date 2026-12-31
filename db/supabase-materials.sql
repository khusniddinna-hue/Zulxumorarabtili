-- Dars fayllari (PDF, Word...) uchun yopiq bucket. Supabase loyihasiga bir marta qo'llanadi (migration: lesson_materials),
-- db/supabase.sql dan keyin. Turlar va hajm lib/materials.ts bilan bir xil bo'lsin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materials', 'materials', false, 20971520, array[
  'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain', 'image/jpeg', 'image/png']);

create policy "app materials insert" on storage.objects for insert to anon with check (bucket_id = 'materials' and (select private.is_app()));
create policy "app materials select" on storage.objects for select to anon using (bucket_id = 'materials' and (select private.is_app()));
create policy "app materials delete" on storage.objects for delete to anon using (bucket_id = 'materials' and (select private.is_app()));
