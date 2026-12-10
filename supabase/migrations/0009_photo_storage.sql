-- {PLATFORM} 0009: the `photos` storage bucket for reference photos and menu photos.
--
--   * Public read, so the storefront, order page and kitchen can show photos by link. Every
--     file name is a random uuid inside shops/<shop id>/, so links can't be guessed.
--   * Nobody uploads directly: our server hands out one-time signed upload links (the service
--     role needs no storage policies), so there are no insert/update/delete policies here.
--   * The bucket itself refuses files over 2 MB and anything but JPEG, PNG or WebP.
-- Skipped on a database without Supabase Storage (the PGlite tests stub storage.buckets).

do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('photos', 'photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end;
$$;
