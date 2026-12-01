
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
