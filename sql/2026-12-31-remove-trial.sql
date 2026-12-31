-- TrimTrack is completely free. Nothing ever acted on these labels, but the
-- app showed "Trial" and an end date to the accounts that still had them.
alter table public.subscriptions alter column plan set default 'free';
update public.subscriptions set plan = 'free', trial_ends_at = null
  where plan is null or plan = 'trial' or trial_ends_at is not null;
