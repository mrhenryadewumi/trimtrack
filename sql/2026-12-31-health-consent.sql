-- When each person agreed to TrimTrack using their health data, and which
-- wording they saw. Empty means they have not been asked yet.
alter table public.subscriptions add column if not exists health_consent_at timestamptz;
alter table public.subscriptions add column if not exists health_consent_version text;
