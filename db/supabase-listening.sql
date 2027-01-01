-- "materials" bucket'iga listening audiolari ham yuklansin. Supabase loyihasiga bir marta qo'llanadi (migration: lesson_listening),
-- db/supabase-materials.sql dan keyin. Hajm chegarasi o'zgarmaydi: 20 MB.
update storage.buckets set allowed_mime_types = array(select distinct unnest(allowed_mime_types || array['audio/*'])) where id = 'materials';
