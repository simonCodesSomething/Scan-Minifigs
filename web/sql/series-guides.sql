-- Run manually in the Supabase SQL Editor before building/deploying the website.
-- Guide content is managed in public.series after this initial seed.
-- Safe to rerun: existing non-null content is preserved.

BEGIN;

ALTER TABLE public.series
  ADD COLUMN IF NOT EXISTS web_overview text,
  ADD COLUMN IF NOT EXISTS web_collecting_tip text;

UPDATE public.series AS s
SET
  web_overview = COALESCE(s.web_overview, v.overview),
  web_collecting_tip = COALESCE(s.web_collecting_tip, v.collecting_tip)
FROM (VALUES
  ('71045',
   'Series 25 features fantasy characters such as the Vampire Knight, Harpy and Mushroom Sprite alongside the Film Noir Detective, Goatherd, Sprinter and other everyday characters. It is the earliest series included in Scan-Minifigs'' code-based scanner catalog.',
   'Series 25 scanning depends on the packaging variant: look for a compatible square Data Matrix code and test it before purchasing. Earlier collectible minifigure series cannot be identified by this scanning method, but can be tracked manually in the Android app.'),
  ('71046',
   'Series 26: Space brings together astronauts, robots, aliens and space-themed characters. The Retro Space Heroine, Blacktron Mutant, Ice Planet Explorer and M-Tron Powerlifter offer different styles for a space display, while the Robot Butler and Nurse Android form another theme.',
   'If you are building a space crew, use the catalog to select distinct astronaut, robot and alien characters. The Alien Tourist and Alien Beetlezoid are different figures; verify the exact result instead of treating all alien characters as interchangeable.'),
  ('71047',
   'The Dungeons & Dragons collection features fantasy adventurers such as the Dragonborn Paladin, Aarakocra Ranger, Elf Bard and Halfling Druid, alongside characters including Strahd von Zarovich, Tasha the Witch Queen and the Mind Flayer.',
   'For a tabletop or fantasy display, start by choosing the characters that fit your party or scene. Track the full name of each character, since a class such as Ranger or Bard is only part of the catalog entry.'),
  ('71048',
   'Series 27 combines imaginative characters with hobby and costume figures. The Pirate Quartermaster, Wolfpack Beastmaster and Steampunk Inventor can work in adventure displays, while the Longboarder, Cat Lover and Astronomer Kid fit everyday or hobby scenes.',
   'Choose whether to hunt the adventure characters first or complete the full collection. The Pterodactyl Costume Fan and Hamster Costume Fan are distinct entries, so use the exact scan match when tracking the costume figures.'),
  ('71049',
   'F1 Series 1 is a collection of race cars rather than traditional collectible minifigures. The catalog includes team cars such as McLaren, Ferrari and Williams, plus the Formula 1 Race Car and F1 Academy Race Car.',
   'Use the team or car name in the scan result to track individual cars, rather than just the color of the packaging. Keep the generic Formula 1 and F1 Academy entries on your checklist as separate collectibles.'),
  ('71050',
   'The Across the Spider-Verse collection focuses on different Spider-characters, such as Miles Morales, Spider-Gwen, Spider-Punk, Spider-Man India and Spider-Man 2099. It also includes alternate characters such as Miles G. Morales as Prowler and Peter B. Parker with Mayday Parker.',
   'Pay close attention to the full character name in the scan result: multiple Peter Parker and Miles Morales variants are separate collector entries. Use the catalog images to confirm which version you are looking for.'),
  ('71051',
   'Series 28 is organized around animal costumes, including the Lion, Crocodile, Koala, Dalmatian, Parrot and Dolphin costumes. The variety makes it suitable for an animal-themed display, with land, water and bird costumes all represented.',
   'Several entries share a similar animal-costume theme, so check the exact costume name displayed by the scanner before marking one collected. Group the characters by land, water and birds, or work through the full checklist.'),
  ('71052',
   'Series 29 covers a wide range of themes, including the Mysterious Ronin, Monster Hunter, Marine Biologist and Chocolatier. The Bionicle Cosplayer, Robot T. rex and Trash Monster provide a different style of collectible from the hobby and profession characters.',
   'If you are collecting a particular theme rather than all twelve, select your target characters from the catalog before shopping. Use the scan result to distinguish costume, fantasy and occupation figures instead of relying on the outside packaging.'),
  ('71053',
   'This collection brings together characters from the world of Shrek, from Shrek, Fiona and Donkey to Dragon, Gingy and Puss in Boots. It also includes adversaries such as Lord Farquaad, the Fairy Godmother and Prince Charming, making it a useful collection for building a story-based display.',
   'Start with the characters you want to display together, then use the full checklist for the remaining characters. Fiona & Donkey is one catalog entry; check the matched entry rather than counting the names as separate boxes.'),
  ('71054',
   'Series 30 mixes fantasy, futuristic characters, costumes and everyday hobbies. The Champion Knight, Spring Elf and Treehouse Defender can form a fantasy display, while the Cyber Samurai and Neo Drifter suit a futuristic collection. The Florist, Gondolier and Game Show Host offer a different direction for town displays.',
   'If you are hunting specific characters, decide which group you want first and mark each match in the scanner collection. Scan an unfamiliar packaging code before buying rather than assuming that a box from another region uses the same value.')
) AS v(set_number, overview, collecting_tip)
WHERE s."Set"::text = v.set_number
  AND (s.web_overview IS NULL OR s.web_collecting_tip IS NULL);

COMMIT;

-- Verify seed results; all ten set numbers should be represented.
SELECT
  "Set", name,
  NULLIF(BTRIM(web_overview), '') IS NOT NULL AS has_overview,
  NULLIF(BTRIM(web_collecting_tip), '') IS NOT NULL AS has_collecting_tip
FROM public.series
WHERE "Set"::text IN ('71045', '71046', '71047', '71048', '71049', '71050', '71051', '71052', '71053', '71054')
ORDER BY "Set";
