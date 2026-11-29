-- Generated from src/domain/desi.ts. Do not edit: UPDATE_CASES=1 npm run test:unit
create temp table desi_cases (n int, stickers text[], tribe text, picks text[], pref_tribe text, want text);
insert into desi_cases values
  (1, array[]::text[], null, array[null, null, null, null, null, null]::text[], 'any', ''),
  (2, array['biryani', 'pujo', 'maach']::text[], 'bong', array['a', 'b', null, 'a', 'a', 'b']::text[], 'first', ''),
  (3, array['chai', 'filter_coffee', 'momos', 'mango', 'holi', 'metro_kid']::text[], null, array[null, null, null, null, null, null]::text[], 'any', ''),
  (4, array['chai', 'filter_coffee', 'momos', 'mango', 'holi', 'metro_kid', 'garba']::text[], null, array[null, null, null, null, null, null]::text[], 'any', 'PL257'),
  (5, array['chai', 'chai']::text[], null, array[null, null, null, null, null, null]::text[], 'any', 'PL257'),
  (6, array['brahmin']::text[], null, array[null, null, null, null, null, null]::text[], 'any', 'PL257'),
  (7, array[]::text[], 'brahmin', array[null, null, null, null, null, null]::text[], 'any', 'PL258'),
  (8, array[]::text[], '', array[null, null, null, null, null, null]::text[], 'any', 'PL258'),
  (9, array[]::text[], null, array['a', 'b']::text[], 'any', 'PL259'),
  (10, array[]::text[], null, array['a', 'b', 'c', null, null, null]::text[], 'any', 'PL259'),
  (11, array[]::text[], null, array[null, null, null, null, null, null]::text[], 'only', 'PL260');
create temp table desi_lists (kind text, items text[]);
insert into desi_lists values
  ('stickers', array['biryani', 'chai', 'filter_coffee', 'momos', 'maach', 'sadhya', 'paratha', 'street_food', 'mango', 'mom_food', 'diwali', 'pujo', 'onam', 'eid', 'christmas', 'ganpati', 'pongal', 'lohri', 'bihu', 'holi', 'kites', 'garba', 'small_town', 'metro_kid', 'regional_cinema', 'old_songs', 'gully_cricket', 'mother_tongue', 'joint_family', 'desi_abroad']::text[]),
  ('tribes', array['bong', 'mallu', 'tamizh', 'telugu', 'kannadiga', 'gujju', 'marathi', 'punjabi', 'odia', 'bihari', 'up', 'rajasthani', 'pahadi', 'dilli', 'bambaiyya', 'goan', 'assamese', 'north_east', 'kashmiri', 'desi_abroad']::text[]);
