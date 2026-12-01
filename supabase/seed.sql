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


INSERT INTO public.draw_words (word, difficulty, is_active)
VALUES
    -- Easy
    ('Kucing', 'easy', true),
    ('Pisang', 'easy', true),
    ('Mobil', 'easy', true),
    ('Rumah', 'easy', true),
    ('Bunga', 'easy', true),
    ('Bulan', 'easy', true),
    ('Sepatu', 'easy', true),
    ('Payung', 'easy', true),
    ('Gelas', 'easy', true),
    ('Pohon', 'easy', true),

    -- Medium
    ('Kupu-kupu', 'medium', true),
    ('Pesawat', 'medium', true),
    ('Kamera', 'medium', true),
    ('Gunung', 'medium', true),
    ('Kereta', 'medium', true),
    ('Pelangi', 'medium', true),
    ('Kelinci', 'medium', true),
    ('Gitar', 'medium', true),
    ('Jembatan', 'medium', true),
    ('Komputer', 'medium', true),

    -- Hard
    ('Astronaut', 'hard', true),
    ('Dinosaurus', 'hard', true),
    ('Helikopter', 'hard', true),
    ('Mikroskop', 'hard', true),
    ('Teleskop', 'hard', true),
    ('Kapal selam', 'hard', true),
    ('Mercusuar', 'hard', true),
    ('Kompas', 'hard', true),
    ('Parasut', 'hard', true),
    ('Kincir angin', 'hard', true)

ON CONFLICT DO NOTHING;
