-- Stops the automatic daily events. Open ones stay: cancel them in Admin (refunds as usual).
-- The two function edits only affect events tagged "auto", so they can stay.
select cron.unschedule('events-auto');
