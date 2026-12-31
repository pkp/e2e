-- 25,000 published books with a PDF each, numbered 100001 to 125000: copies of book 5 of PKP's
-- default test dataset ("Bomb Canada and Other Unkind Remarks in the American Media"), without its contributors and chapters. PostgreSQL.
BEGIN;
INSERT INTO submissions SELECT c.* FROM submissions o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('submission_id', n, 'current_publication_id', NULL)) c WHERE o.submission_id = 5;
INSERT INTO publications SELECT c.* FROM publications o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('publication_id', n, 'submission_id', n, 'primary_contact_id', NULL)) c WHERE o.publication_id = 5;
INSERT INTO publication_settings (publication_id, locale, setting_name, setting_value)
  SELECT n, locale, setting_name, setting_value FROM publication_settings, generate_series(100001, 125000) n WHERE publication_id = 5;
UPDATE submissions SET current_publication_id = submission_id WHERE submission_id > 100000;
INSERT INTO publication_formats SELECT c.* FROM publication_formats o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('publication_format_id', n, 'publication_id', n)) c WHERE o.publication_format_id = 2;
INSERT INTO publication_format_settings (publication_format_id, locale, setting_name, setting_value, setting_type)
  SELECT n, locale, setting_name, setting_value, setting_type FROM publication_format_settings, generate_series(100001, 125000) n WHERE publication_format_id = 2;
INSERT INTO submission_files SELECT c.* FROM submission_files o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('submission_file_id', n, 'submission_id', n, 'assoc_id', n)) c WHERE o.submission_file_id = 41;
INSERT INTO submission_file_settings (submission_file_id, locale, setting_name, setting_value)
  SELECT n, locale, setting_name, setting_value FROM submission_file_settings, generate_series(100001, 125000) n WHERE submission_file_id = 41;
SELECT setval('submissions_submission_id_seq', 125000);
SELECT setval('publications_publication_id_seq', 125000);
SELECT setval('submission_files_submission_file_id_seq', 125000);
SELECT setval('publication_formats_publication_format_id_seq', 125000);
COMMIT;
ANALYZE submissions, publications, publication_settings, submission_files, submission_file_settings, publication_formats;
