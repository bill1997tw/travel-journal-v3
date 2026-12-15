alter table public.favorite_items
  add column personal_rating smallint
  constraint favorite_items_personal_rating_range
  check (personal_rating between 1 and 5);
