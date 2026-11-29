select cron.schedule('personal-lead-search-refresh-hourly','15 * * * *',$job$
select net.http_post(
 url := (select decrypted_secret from vault.decrypted_secrets where name='januarioleads_project_url') || '/functions/v1/refresh-lead-searches',
 headers := jsonb_build_object('Content-Type','application/json','apikey',(select decrypted_secret from vault.decrypted_secrets where name='sync_leads_gateway_key'),'Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='sync_leads_gateway_key'),'x-sync-secret',(select decrypted_secret from vault.decrypted_secrets where name='sync_leads_cron_secret')),
 body := jsonb_build_object('source','personal-lead-search-refresh-hourly'),
 timeout_milliseconds := 45000
) as request_id;
$job$);