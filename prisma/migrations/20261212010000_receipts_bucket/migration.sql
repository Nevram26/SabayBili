-- Receipts are evidence of what was paid in Japan, so the bucket is private:
-- files are only reachable through short-lived signed URLs created server-side.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, '{image/jpeg,image/png,image/webp,image/heic,image/heif}')
on conflict (id) do nothing;
