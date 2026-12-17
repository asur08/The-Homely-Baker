# Landing page: "The order book" (17 Dec 2026)

Owner asked for a super premium landing page, built with the impeccable, taste and ui-ux-pro-max
skills plus Figma, with no questions asked. This replaces the warm cupcake landing page at `/`.
Other platform pages keep the warm look for now.

## Direction

- **Thesis.** Every home baker already keeps an order book: the carbon-copy bill book with a white
  original, a pink duplicate and a yellow triplicate, filled in with a blue ballpoint and numbered
  in red. The page *is* that book, made online. It refuses the cream-serif-cupcake look of the old
  page and the indigo SaaS default.
- **Own world.** Ballpoint blue `#1F3C88` owns the hero and the close. Slip white, duplicate pink
  `#F6D4D2` and triplicate yellow `#F2E27D` own the middle bands. Numbering-machine red `#C21F32`
  only for slip numbers and "New". Printed headings in Bricolage Grotesque, reading text in Manrope,
  handwritten entries in Caveat in ballpoint blue. Ruled lines, punched binding holes and a
  perforated tear line are the ornament; no drawings, no stock photos.
- **Story.** A baker sees a tidy slip instead of a long chat, sees the order page customers use and
  the board where slips land, sees the twelve shop designs, and claims a link.
- **First viewport.** Blue ground. Left: the h1 "The order book for home bakers.", one line on what
  happens, the link claim field (types the shop name, shows `name.thehomelybaker.com`, opens sign-up
  with the name filled in), the free-launch fact line. Right: a stack of three carbon slips; the top
  slip prints the shop name as it is typed and its handwritten entries write themselves in on load.
- **Moment.** "From chat to slip": as the section comes into view, each chat message is struck
  through and its field ticks on the slip.

## Rules kept

Money through `formatInr` (paise), no invented business facts, contrast 4.5:1 or more, everything
still under reduced motion, `SHOW_PLAN_PRICES` still brings pricing back from one switch.
