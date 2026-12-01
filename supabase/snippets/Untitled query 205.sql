SELECT
    COUNT(*) AS total_words,
    COUNT(*) FILTER (WHERE is_active) AS active_words,
    COUNT(*) FILTER (WHERE NOT is_active) AS inactive_words
FROM public.draw_words;