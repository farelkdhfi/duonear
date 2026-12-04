-- Draw & Guess bilingual localization. Keep existing IDs and historical rounds.
-- Match exact original words (the original schema has a unique normalized-word index).
-- No production UUID-to-answer map is committed. Local-only seed words also get translations.
ALTER TABLE public.draw_words ADD COLUMN IF NOT EXISTS word_en text;

UPDATE public.draw_words AS w
SET word_en = t.word_en
FROM (VALUES
  ('Alien', 'Alien'),
  ('Ambulans', 'Ambulance'),
  ('Anjing', 'Dog'),
  ('Anting', 'Earring'),
  ('Apel', 'Apple'),
  ('Awan', 'Cloud'),
  ('Ayam', 'Chicken'),
  ('Babi', 'Pig'),
  ('Bakso', 'Meatballs'),
  ('Balap mobil', 'Car racing'),
  ('Balap motor', 'Motorcycle racing'),
  ('Balon', 'Balloon'),
  ('Bantal', 'Pillow'),
  ('Batuk', 'Coughing'),
  ('Bebek', 'Duck'),
  ('Berenang', 'Swimming'),
  ('Berfoto selfie', 'Taking a selfie'),
  ('Berjalan', 'Walking'),
  ('Berlari', 'Running'),
  ('Bersin', 'Sneezing'),
  ('Bintang laut', 'Starfish'),
  ('Bioskop', 'Cinema'),
  ('Bola basket', 'Basketball'),
  ('Bola voli', 'Volleyball'),
  ('Botol minum', 'Water bottle'),
  ('Brownies', 'Brownies'),
  ('Buaya', 'Crocodile'),
  ('Bukit', 'Hill'),
  ('Burger', 'Burger'),
  ('Bus', 'Bus'),
  ('Cangkir', 'Cup'),
  ('Catur', 'Chess'),
  ('Celana', 'Pants'),
  ('Cincin', 'Ring'),
  ('Cokelat', 'Chocolate'),
  ('Cupcake', 'Cupcake'),
  ('Dadu', 'Dice'),
  ('Danau', 'Lake'),
  ('Dasi', 'Tie'),
  ('Dokter', 'Doctor'),
  ('Domba', 'Sheep'),
  ('Domino', 'Dominoes'),
  ('Dompet', 'Wallet'),
  ('Donat', 'Doughnut'),
  ('Ember', 'Bucket'),
  ('Es krim', 'Ice cream'),
  ('Fotografer', 'Photographer'),
  ('Garpu', 'Fork'),
  ('Gaun', 'Dress'),
  ('Gelas', 'Drinking glass'),
  ('Gembok', 'Padlock'),
  ('Gua', 'Cave'),
  ('Gunung', 'Mountain'),
  ('Gurita', 'Octopus'),
  ('Guru', 'Teacher'),
  ('Gurun', 'Desert'),
  ('Gym', 'Gym'),
  ('Handuk', 'Towel'),
  ('Hantu', 'Ghost'),
  ('Hiu', 'Shark'),
  ('Hot dog', 'Hot dog'),
  ('Hotel', 'Hotel'),
  ('Hujan', 'Rain'),
  ('Hutan', 'Forest'),
  ('Ikan mas', 'Goldfish'),
  ('Jagung bakar', 'Grilled corn'),
  ('Jaket', 'Jacket'),
  ('Jalan raya', 'Highway'),
  ('Jam dinding', 'Wall clock'),
  ('Jam tangan', 'Wristwatch'),
  ('Jeli', 'Jelly'),
  ('Jembatan', 'Bridge'),
  ('Kacamata', 'Glasses'),
  ('Kafe', 'Cafe'),
  ('Kaget', 'Surprised'),
  ('Kalung', 'Necklace'),
  ('Kambing', 'Goat'),
  ('Kampus', 'Campus'),
  ('Kaos kaki', 'Socks'),
  ('Kapal', 'Ship'),
  ('Karate', 'Karate'),
  ('Kartu remi', 'Playing cards'),
  ('Kasir', 'Cashier'),
  ('Kasur', 'Mattress'),
  ('Katak', 'Frog'),
  ('Keju', 'Cheese'),
  ('Kelinci', 'Rabbit'),
  ('Kemeja', 'Shirt'),
  ('Kentang goreng', 'French fries'),
  ('Kepedesan', 'Eating something spicy'),
  ('Kepiting', 'Crab'),
  ('Kereta api', 'Train'),
  ('Ketakutan', 'Fear'),
  ('Ketupat', 'Woven rice cake'),
  ('Koki', 'Chef'),
  ('Kolam renang', 'Swimming pool'),
  ('Kompor', 'Stove'),
  ('Koper', 'Suitcase'),
  ('Kucing', 'Cat'),
  ('Kuda', 'Horse'),
  ('Kulkas', 'Refrigerator'),
  ('Kunci', 'Key'),
  ('Kupu-kupu', 'Butterfly'),
  ('Kura-kura', 'Tortoise'),
  ('Kurir', 'Courier'),
  ('Laba-laba', 'Spider'),
  ('Lalat', 'Fly'),
  ('Lebah', 'Bee'),
  ('Lemari', 'Wardrobe'),
  ('Lolipop', 'Lollipop'),
  ('Lompat tali', 'Jump rope'),
  ('Mal', 'Shopping mall'),
  ('Mangkuk', 'Bowl'),
  ('Melompat', 'Jumping'),
  ('Menangis', 'Crying'),
  ('Menara', 'Tower'),
  ('Menari', 'Dancing'),
  ('Menguap', 'Yawning'),
  ('Menyanyi', 'Singing'),
  ('Merpati', 'Pigeon'),
  ('Mesin cuci', 'Washing machine'),
  ('Mie instan', 'Instant noodles'),
  ('Mobil', 'Car'),
  ('Mobil balap', 'Race car'),
  ('Mobil polisi', 'Police car'),
  ('Musisi', 'Musician'),
  ('Naga', 'Dragon'),
  ('Nasi goreng', 'Fried rice'),
  ('Nelayan', 'Fisherman'),
  ('Nugget', 'Nugget'),
  ('Nyamuk', 'Mosquito'),
  ('Pancake', 'Pancake'),
  ('Panci', 'Cooking pot'),
  ('Pantai', 'Beach'),
  ('Pasar', 'Market'),
  ('Pasta gigi', 'Toothpaste'),
  ('Paus', 'Whale'),
  ('Payung', 'Umbrella'),
  ('Pel', 'Mop'),
  ('Pelangi', 'Rainbow'),
  ('Pelukis', 'Painter'),
  ('Penari', 'Dancer'),
  ('Penguin', 'Penguin'),
  ('Penulis', 'Writer'),
  ('Penyanyi', 'Singer'),
  ('Penyu', 'Sea turtle'),
  ('Perawat', 'Nurse'),
  ('Peri', 'Fairy'),
  ('Permen karet', 'Chewing gum'),
  ('Pesawat', 'Airplane'),
  ('Petani', 'Farmer'),
  ('Petir', 'Lightning'),
  ('Pilot', 'Pilot'),
  ('Piring', 'Plate'),
  ('Pisang', 'Banana'),
  ('Pisang goreng', 'Banana fritters'),
  ('Pisau', 'Knife'),
  ('Pizza', 'Pizza'),
  ('Planet', 'Planet'),
  ('Polisi', 'Police officer'),
  ('Pom bensin', 'Gas station'),
  ('Popcorn', 'Popcorn'),
  ('Puding', 'Pudding'),
  ('Pulau', 'Island'),
  ('Puzzle', 'Puzzle'),
  ('Ramen', 'Ramen'),
  ('Restoran', 'Restaurant'),
  ('Rice cooker', 'Rice cooker'),
  ('Robot', 'Robot'),
  ('Roket', 'Rocket'),
  ('Roti tawar', 'Sliced bread'),
  ('Rumah', 'House'),
  ('Rumah sakit', 'Hospital'),
  ('Sabuk', 'Belt'),
  ('Sabun', 'Soap'),
  ('Salad', 'Salad'),
  ('Salju', 'Snow'),
  ('Sampo', 'Shampoo'),
  ('Sandal', 'Sandals'),
  ('Sandwich', 'Sandwich'),
  ('Sapi', 'Cow'),
  ('Sapu', 'Broom'),
  ('Sarung tangan', 'Gloves'),
  ('Sate', 'Satay'),
  ('Sawah', 'Rice field'),
  ('Sekolah', 'School'),
  ('Selimut', 'Blanket'),
  ('Semangka', 'Watermelon'),
  ('Semut', 'Ant'),
  ('Senam', 'Gymnastics'),
  ('Sendok', 'Spoon'),
  ('Sepak bola', 'Soccer'),
  ('Sepatu', 'Shoes'),
  ('Sepeda', 'Bicycle'),
  ('Sepeda motor', 'Motorcycle'),
  ('Setrika', 'Iron'),
  ('Sikat gigi', 'Toothbrush'),
  ('Siput', 'Snail'),
  ('Sisir', 'Comb'),
  ('Ski', 'Skiing'),
  ('Skuter', 'Scooter'),
  ('Sosis', 'Sausage'),
  ('Spons', 'Sponge'),
  ('Stasiun', 'Train station'),
  ('Sungai', 'River'),
  ('Sup', 'Soup'),
  ('Taco', 'Taco'),
  ('Tahu', 'Tofu'),
  ('Taksi', 'Taxi'),
  ('Tas ransel', 'Backpack'),
  ('Telur ceplok', 'Fried egg'),
  ('Telur rebus', 'Boiled egg'),
  ('Tempe', 'Tempeh'),
  ('Tenis', 'Tennis'),
  ('Termos', 'Thermos'),
  ('Tertawa', 'Laughing'),
  ('Tidur', 'Sleeping'),
  ('Tikus', 'Rat'),
  ('Timbangan', 'Weighing scale'),
  ('Tinju', 'Boxing'),
  ('Topi', 'Hat'),
  ('Truk', 'Truck'),
  ('Tukang kebun', 'Gardener'),
  ('Udang', 'Shrimp'),
  ('Ular', 'Snake'),
  ('Wajan', 'Frying pan'),
  ('Warung', 'Small food stall'),
  ('Air terjun', 'Waterfall'),
  ('Aktor', 'Actor'),
  ('Akuarium', 'Aquarium'),
  ('Anggar', 'Fencing'),
  ('Angkat besi', 'Weightlifting'),
  ('Angsa', 'Goose'),
  ('Anjing memakai kacamata', 'Dog wearing glasses'),
  ('Apartemen', 'Apartment'),
  ('Apotek', 'Pharmacy'),
  ('Arsitek', 'Architect'),
  ('Astronaut', 'Astronaut'),
  ('Badai', 'Storm'),
  ('Bajaj', 'Motorized rickshaw'),
  ('Balap sepeda', 'Bicycle racing'),
  ('Balon udara', 'Hot air balloon'),
  ('Bandara', 'Airport'),
  ('Bangau', 'Stork'),
  ('Barista', 'Barista'),
  ('Baterai ponsel habis', 'Dead phone battery'),
  ('Bayangan', 'Shadow'),
  ('Bebek memakai sepatu', 'Duck wearing shoes'),
  ('Becak', 'Pedicab'),
  ('Belalang', 'Grasshopper'),
  ('Bernyanyi di kamar mandi', 'Singing in the shower'),
  ('Berpura-pura tidur', 'Pretending to sleep'),
  ('Bintang jatuh', 'Shooting star'),
  ('Bisbol', 'Baseball'),
  ('Blender', 'Blender'),
  ('Bubur ayam', 'Chicken porridge'),
  ('Bulan purnama', 'Full moon'),
  ('Bulan sabit', 'Crescent moon'),
  ('Bulu tangkis', 'Badminton'),
  ('Bundaran', 'Roundabout'),
  ('Bunglon', 'Chameleon'),
  ('Burrito', 'Burrito'),
  ('Burung beo', 'Parrot'),
  ('Burung camar', 'Seagull'),
  ('Burung gagak', 'Crow'),
  ('Burung hantu', 'Owl'),
  ('Burung kenari', 'Canary'),
  ('Burung unta', 'Ostrich'),
  ('Capung', 'Dragonfly'),
  ('Cemburu', 'Jealousy'),
  ('Croissant', 'Croissant'),
  ('Cumi-cumi', 'Squid'),
  ('Desainer', 'Designer'),
  ('Deterjen', 'Detergent'),
  ('Dikejar angsa', 'Being chased by a goose'),
  ('Dikejar ayam', 'Being chased by a chicken'),
  ('Dimsum', 'Dim sum'),
  ('Dokter gigi', 'Dentist'),
  ('Dosen', 'Lecturer'),
  ('Elang', 'Eagle'),
  ('Feri', 'Ferry'),
  ('Flamingo', 'Flamingo'),
  ('Gado-gado', 'Indonesian vegetable salad'),
  ('Gelembung sabun', 'Soap bubbles'),
  ('Gitaris', 'Guitarist'),
  ('Golf', 'Golf'),
  ('Gua es', 'Ice cave'),
  ('Gudeg', 'Sweet jackfruit stew'),
  ('Gulat', 'Wrestling'),
  ('Gunung berapi', 'Volcano'),
  ('Gurun pasir', 'Sandy desert'),
  ('Halte bus', 'Bus stop'),
  ('Hamster', 'Hamster'),
  ('Harta karun', 'Treasure'),
  ('Helikopter', 'Helicopter'),
  ('Hutan hujan', 'Rainforest'),
  ('Ikan badut', 'Clownfish'),
  ('Ilustrator', 'Illustrator'),
  ('Jam pasir', 'Hourglass'),
  ('Jangkrik', 'Cricket insect'),
  ('Jatuh cinta', 'Falling in love'),
  ('Jejak kaki', 'Footprints'),
  ('Jemuran', 'Clothesline'),
  ('Judo', 'Judo'),
  ('Jurang', 'Ravine'),
  ('Jurnalis', 'Journalist'),
  ('Kabut', 'Fog'),
  ('Kadal', 'Lizard'),
  ('Kalajengking', 'Scorpion'),
  ('Kalkun', 'Turkey'),
  ('Kano', 'Canoe'),
  ('Kapal layar', 'Sailboat'),
  ('Kapal selam', 'Submarine'),
  ('Karpet terbang', 'Flying carpet'),
  ('Kayak', 'Kayak'),
  ('Kebingungan', 'Confusion'),
  ('Kebun binatang', 'Zoo'),
  ('Kebun bunga', 'Flower garden'),
  ('Kegirangan', 'Excitement'),
  ('Kehilangan kunci', 'Losing a key'),
  ('Keledai', 'Donkey'),
  ('Kereta bawah tanah', 'Subway train'),
  ('Kereta cepat', 'High speed train'),
  ('Ketel', 'Kettle'),
  ('Ketiduran di bus', 'Falling asleep on a bus'),
  ('Ketoprak', 'Rice cake with peanut sauce'),
  ('Klepon', 'Palm sugar rice balls'),
  ('Komet', 'Comet'),
  ('Kompas', 'Compass'),
  ('Kubus Rubik', 'Rubik''s cube'),
  ('Kuda laut', 'Seahorse'),
  ('Kue ulang tahun', 'Birthday cake'),
  ('Kumbang', 'Beetle'),
  ('Lapangan sepak bola', 'Soccer field'),
  ('Lari maraton', 'Marathon running'),
  ('Lembah', 'Valley'),
  ('Lemper', 'Sticky rice roll'),
  ('Lobster', 'Lobster'),
  ('Lontong', 'Compressed rice cake'),
  ('Lumba-lumba', 'Dolphin'),
  ('Lupa kata sandi', 'Forgetting a password'),
  ('Lupa membawa payung', 'Forgetting an umbrella'),
  ('Makan terlalu pedas', 'Eating food that is too spicy'),
  ('Malu-malu', 'Feeling shy'),
  ('Marmut', 'Guinea pig'),
  ('Martabak', 'Stuffed pancake'),
  ('Masinis', 'Train driver'),
  ('Matahari terbenam', 'Sunset'),
  ('Matahari terbit', 'Sunrise'),
  ('Membuka kado kejutan', 'Opening a surprise gift'),
  ('Menangis karena bawang', 'Crying from onions'),
  ('Menari sendirian', 'Dancing alone'),
  ('Mengejar bus', 'Running after a bus'),
  ('Menginjak lego', 'Stepping on Lego'),
  ('Mengintip hadiah', 'Peeking at a gift'),
  ('Meniup sup panas', 'Blowing on hot soup'),
  ('Menyembunyikan hadiah', 'Hiding a gift'),
  ('Merak', 'Peacock'),
  ('Mercusuar', 'Lighthouse'),
  ('Mesin jahit', 'Sewing machine'),
  ('Mic masih mute', 'Microphone still muted'),
  ('Microwave', 'Microwave'),
  ('Minibus', 'Minibus'),
  ('Minum terlalu cepat', 'Drinking too quickly'),
  ('Mobil van', 'Van'),
  ('Montir', 'Mechanic'),
  ('Monyet makan pisang', 'Monkey eating a banana'),
  ('Museum', 'Museum'),
  ('Ngantuk di kelas', 'Feeling sleepy in class'),
  ('Onde-onde', 'Sesame rice balls'),
  ('Padang rumput', 'Grassland'),
  ('Panahan', 'Archery'),
  ('Panjat tebing', 'Rock climbing'),
  ('Patah hati', 'Heartbreak'),
  ('Pelabuhan', 'Harbor'),
  ('Pelaut', 'Sailor'),
  ('Pelayan restoran', 'Restaurant server'),
  ('Pemadam kebakaran', 'Firefighter'),
  ('Pemanggang roti', 'Toaster'),
  ('Pematung', 'Sculptor'),
  ('Pempek', 'Fish cake with vinegar sauce'),
  ('Penata rambut', 'Hairstylist'),
  ('Pengantar pizza', 'Pizza delivery person'),
  ('Pengki', 'Dustpan'),
  ('Penjahit', 'Tailor'),
  ('Penyiar radio', 'Radio host'),
  ('Penyihir', 'Witch'),
  ('Perahu dayung', 'Rowboat'),
  ('Perkebunan', 'Plantation'),
  ('Permen kapas', 'Cotton candy'),
  ('Perpustakaan', 'Library'),
  ('Pesawat jet', 'Jet plane'),
  ('Peternak', 'Livestock farmer'),
  ('Petugas kebersihan', 'Cleaner'),
  ('Pianis', 'Pianist'),
  ('Pintu rahasia', 'Secret door'),
  ('Pose model', 'Model pose'),
  ('Pramugari', 'Flight attendant'),
  ('Pramusaji', 'Waiter'),
  ('Presenter', 'Presenter'),
  ('Putri duyung', 'Mermaid'),
  ('Rawa', 'Swamp'),
  ('Rawon', 'Black beef soup'),
  ('Rendang', 'Spiced beef stew'),
  ('Risoles', 'Filled fried rolls'),
  ('Ruang angkasa', 'Outer space'),
  ('Rumah berhantu', 'Haunted house'),
  ('Salah pencet tombol', 'Pressing the wrong button'),
  ('Samudra', 'Ocean'),
  ('Saturnus', 'Saturn'),
  ('Selancar', 'Surfing'),
  ('Selfie gagal', 'Failed selfie'),
  ('Seluncur es', 'Ice skating'),
  ('Serabi', 'Rice flour pancake'),
  ('Singkong goreng', 'Fried cassava'),
  ('Siomai', 'Steamed dumplings'),
  ('Skateboard', 'Skateboard'),
  ('Snowboard', 'Snowboard'),
  ('Soto', 'Indonesian soup'),
  ('Spageti', 'Spaghetti'),
  ('Spatula', 'Spatula'),
  ('Supermarket', 'Supermarket'),
  ('Sushi', 'Sushi'),
  ('Syal', 'Scarf'),
  ('Taekwondo', 'Taekwondo'),
  ('Talenan', 'Cutting board'),
  ('Taman bermain', 'Playground'),
  ('Taman kota', 'City park'),
  ('Tebing', 'Cliff'),
  ('Teleskop', 'Telescope'),
  ('Tempat parkir', 'Parking lot'),
  ('Tenis meja', 'Table tennis'),
  ('Terjebak hujan', 'Caught in the rain'),
  ('Terlambat bangun', 'Waking up late'),
  ('Terminal', 'Bus terminal'),
  ('Teropong', 'Binoculars'),
  ('Terowongan', 'Tunnel'),
  ('Terpeleset kulit pisang', 'Slipping on a banana peel'),
  ('Tersedak air', 'Choking on water'),
  ('Tersesat', 'Getting lost'),
  ('Tongkat sihir', 'Magic wand'),
  ('Tornado', 'Tornado'),
  ('Trem', 'Tram'),
  ('Truk pemadam', 'Fire truck'),
  ('Tukang cukur', 'Barber'),
  ('Tukang kayu', 'Carpenter'),
  ('Tukang listrik', 'Electrician'),
  ('Tukang roti', 'Baker'),
  ('Ubur-ubur', 'Jellyfish'),
  ('Unicorn', 'Unicorn'),
  ('Vampir', 'Vampire'),
  ('Wafel', 'Waffle'),
  ('Alarm tidak berbunyi', 'Alarm not going off'),
  ('Asteroid', 'Asteroid'),
  ('Berbicara dengan tanaman', 'Talking to plants'),
  ('Burung kolibri', 'Hummingbird'),
  ('Burung pelatuk', 'Woodpecker'),
  ('Cinta pada pandangan pertama', 'Love at first sight'),
  ('Gerhana bulan', 'Lunar eclipse'),
  ('Gerhana matahari', 'Solar eclipse'),
  ('Gletser', 'Glacier'),
  ('Insinyur', 'Engineer'),
  ('Internet terputus', 'Internet connection lost'),
  ('Jempol terkilir', 'Sprained thumb'),
  ('Kapal hantu', 'Ghost ship'),
  ('Katrol', 'Pulley'),
  ('Kebun raya', 'Botanical garden'),
  ('Ketahuan berbohong', 'Caught lying'),
  ('Kriket', 'Cricket'),
  ('Kucing mencuri makanan', 'Cat stealing food'),
  ('Labirin', 'Maze'),
  ('Lokomotif', 'Locomotive'),
  ('Manusia serigala', 'Werewolf'),
  ('Mencari kacamata yang dipakai', 'Looking for glasses you are wearing'),
  ('Mencari ponsel sendiri', 'Looking for your own phone'),
  ('Menelepon orang yang salah', 'Calling the wrong person'),
  ('Menguping percakapan', 'Eavesdropping on a conversation'),
  ('Meniup balon sampai pecah', 'Inflating a balloon until it pops'),
  ('Menunggu balasan chat', 'Waiting for a text reply'),
  ('Menyimpan rahasia', 'Keeping a secret'),
  ('Mesin fotokopi', 'Photocopier'),
  ('Mesin waktu', 'Time machine'),
  ('Mikroskop', 'Microscope'),
  ('Oasis', 'Oasis'),
  ('Pesan salah kirim', 'Message sent to the wrong person'),
  ('Peta harta karun', 'Treasure map'),
  ('Programmer', 'Programmer'),
  ('Pura-pura sibuk', 'Pretending to be busy'),
  ('Rasi bintang', 'Constellation'),
  ('Roda gigi', 'Gear'),
  ('Rugbi', 'Rugby'),
  ('Salah naik bus', 'Getting on the wrong bus'),
  ('Salah tingkah', 'Acting flustered'),
  ('Salamander', 'Salamander'),
  ('Sidik jari', 'Fingerprint'),
  ('Sutradara', 'Film director'),
  ('Tertawa sampai menangis', 'Laughing until you cry'),
  ('Terumbu karang', 'Coral reef'),
  ('Tukang ledeng', 'Plumber'),
  ('Video call terbalik', 'Upside down video call'),
  ('Bunga', 'Flower'),
  ('Bulan', 'Moon'),
  ('Pohon', 'Tree'),
  ('Kamera', 'Camera'),
  ('Kereta', 'Train'),
  ('Gitar', 'Guitar'),
  ('Komputer', 'Computer'),
  ('Dinosaurus', 'Dinosaur'),
  ('Parasut', 'Parachute'),
  ('Kincir angin', 'Windmill')
) AS t(word, word_en)
WHERE w.word = t.word AND NULLIF(btrim(w.word_en), '') IS NULL;

-- Locale-aware read RPCs retain the original membership and role checks.
CREATE OR REPLACE FUNCTION "public"."get_current_draw_round_localized"("p_locale" "text") RETURNS TABLE("round_id" "uuid", "session_id" "uuid", "round_number" integer, "drawer_id" "uuid", "status" "public"."draw_round_status", "is_drawer" boolean, "started_at" timestamp with time zone, "ends_at" timestamp with time zone, "server_now" timestamp with time zone, "secret_word" "text", "guessed_by" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_rel uuid;
  v_session_id uuid;
  v_round_id uuid;
begin
  select rm.relationship_id into v_rel
  from public.relationship_members rm where rm.user_id = auth.uid() limit 1;

  if v_rel is null then return; end if;

  select s.id into v_session_id
  from public.draw_sessions s where s.relationship_id = v_rel and s.status = 'active';

  if v_session_id is null then return; end if;

  select r.id into v_round_id
  from public.draw_rounds r where r.session_id = v_session_id
  order by r.round_number desc limit 1;

  perform public._expire_draw_round_if_due(v_round_id);

  return query
  select
    r.id, r.session_id, r.round_number, r.drawer_id, r.status,
    (r.drawer_id = auth.uid()),
    r.started_at, r.ends_at, now(),
    case
      when r.status in ('guessed', 'timeout') then case when p_locale = 'en' then coalesce(nullif(trim(w.word_en), ''), w.word) else w.word end
      when r.status = 'drawing' and r.drawer_id = auth.uid() then case when p_locale = 'en' then coalesce(nullif(trim(w.word_en), ''), w.word) else w.word end
      else null
    end,
    r.guessed_by
  from public.draw_rounds r
  left join public.draw_words w on w.id = r.word_id
  where r.id = v_round_id;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."get_draw_choices_localized"("p_round_id" "uuid", "p_locale" "text") RETURNS TABLE("word_id" "uuid", "word" "text", "difficulty" "public"."draw_difficulty")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_round public.draw_rounds;
begin
  select * into v_round from public.draw_rounds where id = p_round_id;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if not public.is_relationship_member(v_round.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_round.drawer_id <> auth.uid() then raise exception 'Only the drawer can see the choices'; end if;
  if v_round.status <> 'choosing' then raise exception 'Word already chosen'; end if;

  return query
  select w.id, case when p_locale = 'en' then coalesce(nullif(trim(w.word_en), ''), w.word) else w.word end, w.difficulty
  from public.draw_words w
  where w.id = any(v_round.choice_word_ids)
  order by random();
end;
$$;

CREATE OR REPLACE FUNCTION "public"."get_draw_clue_localized"("p_round_id" "uuid", "p_locale" "text") RETURNS TABLE("pattern" "text", "hint_level" integer, "next_hint_in_ms" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_round public.draw_rounds;
  v_word text;
  v_idx integer[] := '{}';
  v_n integer;
  v_i integer;
  v_ch text;
  v_elapsed numeric;
  v_level integer := 0;
  v_pos1 integer;
  v_pos2 integer;
  v_hash bigint;
  v_pattern text := '';
  v_next integer := null;
begin
  select * into v_round from public.draw_rounds where id = p_round_id;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if not public.is_relationship_member(v_round.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_round.drawer_id = auth.uid() then raise exception 'The drawer does not get clues'; end if;

  perform public._expire_draw_round_if_due(p_round_id);
  select * into v_round from public.draw_rounds where id = p_round_id;

  if v_round.status <> 'drawing' then return; end if;

  select lower(trim(case when p_locale = 'en' then coalesce(nullif(trim(w.word_en), ''), w.word) else w.word end)) into v_word from public.draw_words w where w.id = v_round.word_id;

  for v_i in 1..length(v_word) loop
    if substr(v_word, v_i, 1) ~ '[[:alnum:]]' then
      v_idx := v_idx || v_i;
    end if;
  end loop;

  v_n := coalesce(array_length(v_idx, 1), 0);
  v_elapsed := extract(epoch from (now() - v_round.started_at));

  if v_n >= 2 then
    v_level := 1;
    v_pos1 := v_idx[1];
  end if;

  if v_n >= 4 then
    v_hash := abs(('x' || substr(md5(p_round_id::text), 1, 8))::bit(32)::bigint);
    v_pos2 := v_idx[2 + (v_hash % (v_n - 1))::integer];

    if v_elapsed >= 30 then
      v_level := 2;
    else
      v_next := ceil((30 - v_elapsed) * 1000)::integer;
    end if;
  end if;

  for v_i in 1..length(v_word) loop
    v_ch := substr(v_word, v_i, 1);

    if v_ch !~ '[[:alnum:]]' then
      v_pattern := v_pattern || v_ch;
    elsif (v_level >= 1 and v_i = v_pos1) or (v_level >= 2 and v_i = v_pos2) then
      v_pattern := v_pattern || v_ch;
    else
      v_pattern := v_pattern || '_';
    end if;
  end loop;

  return query select v_pattern, v_level, v_next;
end;
$$;

-- Existing clients can continue submitting guesses using the same signature.
CREATE OR REPLACE FUNCTION "public"."submit_draw_guess"("p_round_id" "uuid", "p_guess" "text") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_round public.draw_rounds;
  v_norm text;
  v_word text;
  v_word_en text;
  v_correct boolean;
begin
  select * into v_round from public.draw_rounds where id = p_round_id for update;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if not public.is_relationship_member(v_round.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_round.drawer_id = auth.uid() then raise exception 'The drawer cannot guess'; end if;

  if v_round.status <> 'drawing' then return 'closed'; end if;

  if now() > v_round.ends_at then
    update public.draw_rounds set status = 'timeout', ended_at = now() where id = p_round_id;
    return 'timeout';
  end if;

  v_norm := lower(trim(regexp_replace(coalesce(p_guess, ''), '\s+', ' ', 'g')));
  if v_norm = '' then raise exception 'Guess cannot be empty'; end if;
  if length(v_norm) > 100 then raise exception 'Guess too long'; end if;

  select lower(trim(regexp_replace(w.word, '\s+', ' ', 'g'))),
         lower(trim(regexp_replace(w.word_en, '\s+', ' ', 'g')))
  into v_word, v_word_en
  from public.draw_words w where w.id = v_round.word_id;

  v_correct := coalesce(v_norm = v_word, false) OR coalesce(v_norm = v_word_en, false);

  insert into public.draw_guesses (round_id, relationship_id, user_id, guess_text, is_correct)
  values (p_round_id, v_round.relationship_id, auth.uid(), trim(p_guess), v_correct);

  if v_correct then
    update public.draw_rounds
    set status = 'guessed', guessed_by = auth.uid(), ended_at = now()
    where id = p_round_id;

    insert into public.draw_solved_words (relationship_id, word_id, round_id)
    values (v_round.relationship_id, v_round.word_id, p_round_id)
    on conflict (relationship_id, word_id) do nothing;

    insert into public.relationship_chemistry (relationship_id, total_points, correct_count)
    values (v_round.relationship_id, 20, 1)
    on conflict (relationship_id) do update
    set total_points = public.relationship_chemistry.total_points + 20,
        correct_count = public.relationship_chemistry.correct_count + 1,
        updated_at = now();

    return 'correct';
  end if;

  return 'wrong';
end;
$$;

-- New read RPCs are only available to signed-in users; the functions also check membership.
REVOKE ALL ON FUNCTION public.get_current_draw_round_localized(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_draw_choices_localized(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_draw_clue_localized(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_draw_round_localized(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_draw_choices_localized(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_draw_clue_localized(uuid, text) TO authenticated;

-- The raw round table previously exposed the answer's word UUID and choice UUIDs.
-- Keep safe round metadata (including id and relationship_id for Realtime) readable.
-- The private word IDs remain accessible only inside the role-checked RPCs.
REVOKE SELECT ON TABLE public.draw_rounds FROM PUBLIC, anon, authenticated;
REVOKE SELECT (word_id, choice_word_ids) ON TABLE public.draw_rounds FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, session_id, relationship_id, drawer_id, round_number, status,
  started_at, ends_at, guessed_by, ended_at, created_at) ON TABLE public.draw_rounds TO authenticated;
