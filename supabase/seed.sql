-- DUONEAR local integration testing seed
-- TESTING ONLY - DO NOT APPLY TO PRODUCTION

INSERT INTO public.subscription_plans (
    plan_type,
    name,
    price_monthly,
    max_debate_messages_per_room,
    max_debate_rooms_per_month,
    max_active_countdowns,
    max_mood_edits_per_day,
    can_customize_share_template
)
VALUES
    ('free', 'Free', 0, 3, 3, 1, 3, false),
    ('plus', 'Plus', 17999, 20, 10, 5, 10, true),
    ('pro', 'Pro', 25999, NULL, NULL, NULL, NULL, true)
ON CONFLICT (plan_type) DO NOTHING;


INSERT INTO public.draw_words (word, difficulty, is_active, word_en)
VALUES
    -- Easy
    ('Kucing', 'easy', true, 'Cat'),
    ('Pisang', 'easy', true, 'Banana'),
    ('Mobil', 'easy', true, 'Car'),
    ('Rumah', 'easy', true, 'House'),
    ('Bunga', 'easy', true, 'Flower'),
    ('Bulan', 'easy', true, 'Moon'),
    ('Sepatu', 'easy', true, 'Shoes'),
    ('Payung', 'easy', true, 'Umbrella'),
    ('Gelas', 'easy', true, 'Drinking glass'),
    ('Pohon', 'easy', true, 'Tree'),

    -- Medium
    ('Kupu-kupu', 'medium', true, 'Butterfly'),
    ('Pesawat', 'medium', true, 'Airplane'),
    ('Kamera', 'medium', true, 'Camera'),
    ('Gunung', 'medium', true, 'Mountain'),
    ('Kereta', 'medium', true, 'Train'),
    ('Pelangi', 'medium', true, 'Rainbow'),
    ('Kelinci', 'medium', true, 'Rabbit'),
    ('Gitar', 'medium', true, 'Guitar'),
    ('Jembatan', 'medium', true, 'Bridge'),
    ('Komputer', 'medium', true, 'Computer'),

    -- Hard
    ('Astronaut', 'hard', true, 'Astronaut'),
    ('Dinosaurus', 'hard', true, 'Dinosaur'),
    ('Helikopter', 'hard', true, 'Helicopter'),
    ('Mikroskop', 'hard', true, 'Microscope'),
    ('Teleskop', 'hard', true, 'Telescope'),
    ('Kapal selam', 'hard', true, 'Submarine'),
    ('Mercusuar', 'hard', true, 'Lighthouse'),
    ('Kompas', 'hard', true, 'Compass'),
    ('Parasut', 'hard', true, 'Parachute'),
    ('Kincir angin', 'hard', true, 'Windmill')

ON CONFLICT DO NOTHING;
