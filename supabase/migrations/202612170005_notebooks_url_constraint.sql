begin;

-- Update notebook_url CHECK constraint to allow both official Google NotebookLM / Gemini Notebook HTTPS domains
alter table public.notebooks
  drop constraint if exists notebooks_notebook_url_check;

alter table public.notebooks
  add constraint notebooks_notebook_url_check check (
    char_length(trim(notebook_url)) between 1 and 1000
    and notebook_url ~ '^https://(notebooklm|notebook)\.google\.com(/.*)?$'
  );

commit;
