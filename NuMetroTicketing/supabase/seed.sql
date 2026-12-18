-- Dados de exemplo (opcional): os 6 filmes do cartaz com sessões para os próximos 7 dias,
-- em hora de Maputo. Execute depois de schema.sql.

begin;

with inserted as (
  insert into public.movies (title, genre, duration_min, rating, poster_url) values
    ('Maré Vermelha',        'Acção · Thriller',   128, 'M/16', '/movies/mare-vermelha.png'),
    ('Ecos do Índico',       'Drama',              112, 'M/12', '/movies/ecos-do-indico.png'),
    ('Órbita Zero',          'Ficção Científica',  141, 'M/12', '/movies/orbita-zero.png'),
    ('A Ilha das Lanternas', 'Animação · Família',  98, 'M/6',  '/movies/ilha-das-lanternas.png'),
    ('Noite em Mafalala',    'Crime · Policial',   119, 'M/16', '/movies/noite-em-mafalala.png'),
    ('Kanimambo',            'Comédia',            104, 'M/12', '/movies/kanimambo.png')
  returning id, title
),
schedule (title, screen_name, format, price_mzn, times) as (
  values
    ('Maré Vermelha',        'Sala 1', '2D', 350, array['14:30', '17:15', '20:00', '22:30']),
    ('Ecos do Índico',       'Sala 3', '2D', 350, array['13:00', '15:45', '18:30']),
    ('Órbita Zero',          'Sala 2', '3D', 450, array['14:00', '17:30', '21:00']),
    ('A Ilha das Lanternas', 'Sala 4', '2D', 350, array['10:30', '12:45', '15:00', '17:15']),
    ('Noite em Mafalala',    'Sala 5', '2D', 350, array['16:00', '19:15', '21:45']),
    ('Kanimambo',            'Sala 6', '2D', 350, array['14:30', '17:00', '19:45'])
)
insert into public.showtimes (movie_id, screen_name, starts_at, format, price_mzn)
select
  i.id,
  s.screen_name,
  (((now() at time zone 'Africa/Maputo')::date + d) + t.slot::time) at time zone 'Africa/Maputo',
  s.format,
  s.price_mzn
from inserted i
join schedule s on s.title = i.title
cross join generate_series(0, 6) as d
cross join lateral unnest(s.times) as t(slot);

commit;
