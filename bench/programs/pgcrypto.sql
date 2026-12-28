\set ON_ERROR_STOP 1
create extension if not exists pgcrypto;
create temp table t (n serial, a text, b text, old text);
\copy t (a, b, old) from pstdin with (delimiter ' ')
create temp table u as select n, convert_from(decode(substr(a, 2), 'hex'), 'UTF8') a, convert_from(decode(substr(b, 2), 'hex'), 'UTF8') b, '$2a' || old as old from t;
create temp table v as select *, crypt(a, gen_salt('bf', 4)) h from u;
select case when crypt(b, h) = h then 'yes' else 'no' end || ' ' || case when crypt(b, old) = old then 'yes' else 'no' end from v order by n;
