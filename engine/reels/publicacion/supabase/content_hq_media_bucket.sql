-- Bucket privado exclusivo para Content HQ (máx. 50 MB por archivo; solo video MP4, JPG y PNG).
-- No se crean políticas RLS: sin políticas, ningún usuario anónimo ni autenticado puede leer,
-- listar, subir ni borrar en este bucket. Solo la función content-hq-media emite enlaces firmados.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-hq-media', 'content-hq-media', false, 52428800, array['video/mp4', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
