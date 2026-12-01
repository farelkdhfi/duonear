SELECT
    difficulty,
    COUNT(*) AS total_words
FROM public.draw_words
WHERE is_active = true
GROUP BY difficulty
ORDER BY difficulty;