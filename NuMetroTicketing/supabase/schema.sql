-- Nu Metro Maputo — schema de bilheteira.
-- Execute este ficheiro primeiro no SQL Editor do Supabase; depois, opcionalmente, seed.sql.
--
-- Modelo de acesso:
--   movies, showtimes  -> leitura pública (anon/authenticated), escrita só via service_role.
--   orders, tickets    -> sem acesso para anon/authenticated. Apenas o servidor da app
--                         (service_role) lê e escreve, através de create_order / check_in_ticket.

begin;

create extension if not exists pgcrypto with schema extensions;

create table public.movies (
  id            uuid primary key default gen_random_uuid(),
  title         text    not null check (char_length(title) between 1 and 200),
  genre         text    not null check (char_length(genre) between 1 and 120),
  duration_min  integer not null check (duration_min between 1 and 600),
  rating        text    not null check (char_length(rating) between 1 and 16),
  poster_url    text
);

create table public.showtimes (
  id           uuid primary key default gen_random_uuid(),
  movie_id     uuid        not null references public.movies(id) on delete cascade,
  screen_name  text        not null check (char_length(screen_name) between 1 and 60),
  starts_at    timestamptz not null,
  format       text        not null check (format in ('2D', '3D')),
  price_mzn    integer     not null check (price_mzn > 0)
);

create index showtimes_movie_id_starts_at_idx on public.showtimes (movie_id, starts_at);
create index showtimes_starts_at_idx on public.showtimes (starts_at);

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  buyer_name      text        not null check (char_length(buyer_name) between 3 and 120),
  whatsapp        text        not null check (whatsapp ~ '^8[2-7][0-9]{7}$'),
  payment_method  text        not null check (payment_method in ('mpesa', 'emola', 'card')),
  payment_ref     text        unique,
  total_mzn       integer     not null check (total_mzn >= 0),
  status          text        not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  created_at      timestamptz not null default now()
);

create index orders_status_created_at_idx on public.orders (status, created_at);

create table public.tickets (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  showtime_id  uuid not null references public.showtimes(id) on delete restrict,
  seat_label   text not null check (seat_label ~ '^[A-H]([1-9]|10)$'),
  qr_token     text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  status       text not null default 'valid' check (status in ('valid', 'used', 'cancelled')),
  constraint tickets_showtime_seat_unique unique (showtime_id, seat_label)
);

create index tickets_order_id_idx on public.tickets (order_id);

-- Row-Level Security em todas as tabelas
alter table public.movies    enable row level security;
alter table public.showtimes enable row level security;
alter table public.orders    enable row level security;
alter table public.tickets   enable row level security;

revoke all on public.movies, public.showtimes, public.orders, public.tickets from anon, authenticated;

grant select on public.movies, public.showtimes to anon, authenticated;

create policy "movies_public_read" on public.movies
  for select to anon, authenticated using (true);

create policy "showtimes_public_read" on public.showtimes
  for select to anon, authenticated using (true);

-- orders/tickets: RLS ativo e sem policies -> anon/authenticated não veem nem escrevem nada.
grant select, insert, update, delete on public.movies, public.showtimes to service_role;
grant select, insert, update on public.orders, public.tickets to service_role;

-- Cria a encomenda e os bilhetes numa única transação.
-- O total é calculado aqui a partir de showtimes.price_mzn (nunca do cliente).
-- Se algum lugar já estiver vendido, a constraint (showtime_id, seat_label) falha com 23505
-- e nada é gravado.
create or replace function public.create_order(
  p_showtime_id    uuid,
  p_seat_labels    text[],
  p_buyer_name     text,
  p_whatsapp       text,
  p_payment_method text
)
returns table (order_id uuid, total_mzn integer, status text, seat_label text, qr_token text)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_seats    text[];
  v_price    integer;
  v_starts   timestamptz;
  v_order_id uuid;
  v_total    integer;
begin
  select array_agg(distinct s) into v_seats from unnest(p_seat_labels) as s;

  if v_seats is null or cardinality(v_seats) not between 1 and 10 then
    raise exception 'invalid_seat_count' using errcode = '22023';
  end if;
  if cardinality(v_seats) <> cardinality(p_seat_labels) then
    raise exception 'duplicate_seats' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_seats) as s where s !~ '^[A-H]([1-9]|10)$') then
    raise exception 'invalid_seat_label' using errcode = '22023';
  end if;

  select sh.price_mzn, sh.starts_at into v_price, v_starts
  from public.showtimes sh
  where sh.id = p_showtime_id
  for share;

  if not found then
    raise exception 'showtime_not_found' using errcode = 'P0002';
  end if;
  if v_starts <= now() then
    raise exception 'showtime_started' using errcode = '22023';
  end if;

  v_total := v_price * cardinality(v_seats);

  insert into public.orders (buyer_name, whatsapp, payment_method, total_mzn)
  values (btrim(p_buyer_name), p_whatsapp, p_payment_method, v_total)
  returning id into v_order_id;

  return query
  insert into public.tickets as t (order_id, showtime_id, seat_label)
  select v_order_id, p_showtime_id, s from unnest(v_seats) as s
  returning t.order_id, v_total, 'pending'::text, t.seat_label, t.qr_token;
end;
$$;

-- Validação à entrada: recebe apenas o qr_token lido do QR code.
-- Só aceita bilhetes 'valid' de encomendas 'paid' e marca-os como 'used'.
create or replace function public.check_in_ticket(p_qr_token text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ticket_id    uuid;
  v_status       text;
  v_order_status text;
begin
  select t.id, t.status, o.status into v_ticket_id, v_status, v_order_status
  from public.tickets t
  join public.orders o on o.id = t.order_id
  where t.qr_token = p_qr_token
  for update of t;

  if not found then return 'not_found'; end if;
  if v_order_status <> 'paid' then return 'unpaid'; end if;
  if v_status = 'used' then return 'already_used'; end if;
  if v_status = 'cancelled' then return 'cancelled'; end if;

  update public.tickets set status = 'used' where id = v_ticket_id;
  return 'ok';
end;
$$;

revoke all on function public.create_order(uuid, text[], text, text, text) from public, anon, authenticated;
revoke all on function public.check_in_ticket(text) from public, anon, authenticated;
grant execute on function public.create_order(uuid, text[], text, text, text) to service_role;
grant execute on function public.check_in_ticket(text) to service_role;

commit;
