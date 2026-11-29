-- Generated from src/domain/roots.ts. Do not edit: UPDATE_CASES=1 npm run test:unit
create temp table roots_cases (n int, religion text, community text, languages text[], home_state text, hometown text,
  pref_religion text, pref_community text, pref_language text, agree boolean, want text);
insert into roots_cases values
  (1, 'Hindu', null, array[]::text[], null, null, 'any', 'any', 'any', true, ''),
  (2, 'Hindu', 'Brahmin', array['or', 'hi']::text[], 'Odisha', 'Cuttack', 'any', 'any', 'any', true, ''),
  (3, 'Muslim', 'Bohra', array['gu']::text[], null, null, 'any', 'any', 'any', true, ''),
  (4, 'No religion', null, array[]::text[], null, null, 'any', 'any', 'any', true, ''),
  (5, 'Sikh', 'Other', array[]::text[], null, null, 'any', 'any', 'any', true, ''),
  (6, 'Hindu', null, array[]::text[], null, null, 'only', 'first', 'first', true, ''),
  (7, 'Hindu', null, array[]::text[], null, null, 'any', 'any', 'any', false, 'PL254'),
  (8, '', null, array[]::text[], null, null, 'any', 'any', 'any', true, 'PL249'),
  (9, 'Jedi', null, array[]::text[], null, null, 'any', 'any', 'any', true, 'PL249'),
  (10, 'Hindu', 'Bohra', array[]::text[], null, null, 'any', 'any', 'any', true, 'PL250'),
  (11, 'Hindu', 'Iyer gotra Kashyap', array[]::text[], null, null, 'any', 'any', 'any', true, 'PL250'),
  (12, 'Spiritual', 'Brahmin', array[]::text[], null, null, 'any', 'any', 'any', true, 'PL250'),
  (13, 'Hindu', null, array['or', 'or']::text[], null, null, 'any', 'any', 'any', true, 'PL251'),
  (14, 'Hindu', null, array['xx']::text[], null, null, 'any', 'any', 'any', true, 'PL251'),
  (15, 'Hindu', null, array['en', 'hi', 'bn', 'mr', 'te', 'ta']::text[], null, null, 'any', 'any', 'any', true, 'PL251'),
  (16, 'Hindu', null, array[]::text[], 'Atlantis', null, 'any', 'any', 'any', true, 'PL252'),
  (17, 'Hindu', null, array[]::text[], null, 'insta riya', 'any', 'any', 'any', true, 'PL253'),
  (18, 'Hindu', null, array[]::text[], null, 'Bo', 'any', 'any', 'any', true, 'PL253'),
  (19, 'Hindu', null, array[]::text[], null, null, 'always', 'any', 'any', true, 'PL255');
create temp table roots_lists (kind text, religion text, items text[]);
insert into roots_lists values
  ('religions', null, array['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Parsi', 'Jewish', 'Spiritual', 'No religion', 'Other']::text[]),
  ('states', null, array['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry', 'Outside India']::text[]),
  ('languages', null, array['en', 'hi', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'ml', 'or', 'pa', 'as', 'ur', 'mai', 'sat', 'ks', 'ne', 'kok', 'sd', 'doi', 'mni', 'brx', 'sa']::text[]),
  ('communities', 'Hindu', array['Brahmin', 'Rajput', 'Kshatriya', 'Bania', 'Agarwal', 'Marwari', 'Maheshwari', 'Gupta', 'Kayastha', 'Khatri', 'Arora', 'Sindhi', 'Jat', 'Gujjar', 'Yadav', 'Kurmi', 'Bhumihar', 'Maratha', 'Kunbi', 'Patel', 'Lingayat', 'Vokkaliga', 'Reddy', 'Kamma', 'Kapu', 'Velama', 'Naidu', 'Nair', 'Ezhava', 'Iyer', 'Iyengar', 'Chettiar', 'Mudaliar', 'Pillai', 'Nadar', 'Gounder', 'Vanniyar', 'Thevar', 'Karana', 'Khandayat', 'Baidya', 'Scheduled Caste', 'Scheduled Tribe', 'Other']::text[]),
  ('communities', 'Muslim', array['Sunni', 'Shia', 'Syed', 'Sheikh', 'Pathan', 'Ansari', 'Qureshi', 'Memon', 'Bohra', 'Khoja', 'Mappila', 'Other']::text[]),
  ('communities', 'Christian', array['Catholic', 'Protestant', 'Syrian Christian', 'Orthodox', 'Pentecostal', 'CSI', 'Born Again', 'Other']::text[]),
  ('communities', 'Sikh', array['Jat Sikh', 'Khatri Sikh', 'Arora Sikh', 'Ramgarhia', 'Saini', 'Mazhabi', 'Ravidasia', 'Other']::text[]),
  ('communities', 'Buddhist', array['Navayana', 'Mahayana', 'Theravada', 'Vajrayana', 'Other']::text[]),
  ('communities', 'Jain', array['Digambar', 'Shwetambar', 'Oswal', 'Porwal', 'Agarwal Jain', 'Other']::text[]),
  ('communities', 'Parsi', array['Parsi', 'Irani', 'Other']::text[]),
  ('communities', 'Jewish', array['Bene Israel', 'Cochin Jewish', 'Baghdadi Jewish', 'Other']::text[]),
  ('communities', 'Spiritual', array['Other']::text[]),
  ('communities', 'No religion', array['Other']::text[]),
  ('communities', 'Other', array['Other']::text[]);
