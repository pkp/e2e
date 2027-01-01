SELECT 'default' AS text, NULL AS context_id, locale
FROM email_templates_default_data
WHERE email_key = 'REVIEW_COMPLETE'
  AND (body LIKE '%{$editorialContactName}%' OR body LIKE '%{$recommendation}%')
UNION ALL
SELECT 'own copy', t.context_id, s.locale
FROM email_templates t JOIN email_templates_settings s ON s.email_id = t.email_id
WHERE t.email_key = 'REVIEW_COMPLETE' AND s.setting_name = 'body'
  AND (s.setting_value LIKE '%{$editorialContactName}%' OR s.setting_value LIKE '%{$recommendation}%');
