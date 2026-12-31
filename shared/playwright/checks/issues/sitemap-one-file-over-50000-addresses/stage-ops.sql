-- 25,000 published preprints with a PDF each, numbered 100001 to 125000: copies of preprint 5 of PKP's
-- default test dataset ("Investigating the Shared Background Required for Argument: …"), without its contributors. PostgreSQL.
BEGIN;
INSERT INTO submissions SELECT c.* FROM submissions o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('submission_id', n, 'current_publication_id', NULL)) c WHERE o.submission_id = 5;
INSERT INTO publications SELECT c.* FROM publications o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('publication_id', n, 'submission_id', n, 'primary_contact_id', NULL)) c WHERE o.publication_id = 6;
INSERT INTO publication_settings (publication_id, locale, setting_name, setting_value)
  SELECT n, locale, setting_name, setting_value FROM publication_settings, generate_series(100001, 125000) n WHERE publication_id = 6;
UPDATE submissions SET current_publication_id = submission_id WHERE submission_id > 100000;
INSERT INTO submission_files SELECT c.* FROM submission_files o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('submission_file_id', n, 'submission_id', n, 'assoc_id', n)) c WHERE o.submission_file_id = 6;
INSERT INTO submission_file_settings (submission_file_id, locale, setting_name, setting_value)
  SELECT n, locale, setting_name, setting_value FROM submission_file_settings, generate_series(100001, 125000) n WHERE submission_file_id = 6;
INSERT INTO publication_galleys SELECT c.* FROM publication_galleys o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('galley_id', n, 'publication_id', n, 'submission_file_id', n)) c WHERE o.galley_id = 6;
SELECT setval('submissions_submission_id_seq', 125000);
SELECT setval('publications_publication_id_seq', 125000);
SELECT setval('submission_files_submission_file_id_seq', 125000);
SELECT setval('publication_galleys_galley_id_seq', 125000);
COMMIT;
ANALYZE submissions, publications, publication_settings, submission_files, submission_file_settings, publication_galleys;
