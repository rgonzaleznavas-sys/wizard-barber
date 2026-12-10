-- Imagen por servicio + bucket público "servicios" (solo admins suben/borran)
alter table public.services add column if not exists image_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('servicios', 'servicios', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "admin sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'servicios' and (select public.is_admin()));
create policy "admin edita fotos" on storage.objects for update to authenticated
  using (bucket_id = 'servicios' and (select public.is_admin()));
create policy "admin borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'servicios' and (select public.is_admin()));
