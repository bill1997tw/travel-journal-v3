-- Add a separate write grant for new keys. Existing keys keep their scopes.
alter table voyage_private.v2_keys
  drop constraint v2_keys_kind,
  add constraint v2_keys_kind check (
    (collection is not null and cardinality(trips)=0 and cardinality(scopes) between 1 and 3
      and scopes <@ array['favorites:read','favorites:write','rating:write'])
    or
    (collection is null and cardinality(trips) between 1 and 20 and cardinality(scopes) between 1 and 3
      and scopes <@ array['trips:read','itinerary:write','expenses:write'])
  );
