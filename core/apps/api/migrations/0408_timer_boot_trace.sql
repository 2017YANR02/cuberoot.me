-- One anonymous opening, with independent observations that may arrive out of order.
ALTER TABLE timer_boot_events ADD COLUMN trace JSONB;
