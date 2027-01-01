UPDATE email_templates_default_data
SET subject = 'Article Review Completed',
    body = '{$editorialContactName}:<br /><br />I have now completed my review of "{$submissionTitle}" for {$contextName}, and submitted my recommendation, "{$recommendation}."<br /><br />{$reviewerName}'
WHERE email_key = 'REVIEW_COMPLETE' AND locale = 'en';
