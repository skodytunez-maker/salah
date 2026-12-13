begin;
alter table salah_counter_private.account_context
 add column if not exists reading_total smallint check (reading_total between 0 and 604);
comment on column salah_counter_private.account_context.reading_total is
 'Largest device total of distinct pages viewed. No page list, dates or inferred historical progress.';
commit;
