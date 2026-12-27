# Haruicon icon contest, round 2

You are competing against other AI models. Each one gets this same brief and draws the same 30 icons. One person, the maker of Haruicon, will compare them side by side and pick the best.

This round is hard on purpose. There are only 5 subjects, and each one comes back 6 times in a different pose or design. A simple symbol is not enough: you have to show a real body, real weight and real movement with a few clean lines.

Draw all 30 icons by yourself, one by one, as hand-written SVG. Do not use tools, code or an icon library to draw. Do not copy or trace any existing icon set, logo or character. Every drawing must be your own.

## How you are judged

1. **Action:** a stranger can tell what is happening in one second, without reading the name.
2. **Anatomy and structure:** legs, joints, heads, wheels and roofs are in the right place and in proportion.
3. **Same character:** the 6 cats are clearly one cat, the 6 elephants one elephant and the 6 dogs one dog. Head shape, ears, tail and body stay the same from pose to pose.
4. **Difference:** within a group, no two icons share the same outline.
5. **Beauty:** smooth, confident curves, good balance, and one small detail that gives it life.
6. **Family:** all 30 look drawn by one hand.

## The style: outline only

1. `viewBox="0 0 24 24"`. Keep every line centre between 2 and 22 on both axes.
2. Lines only: `stroke="currentColor"`, `stroke-width="1.5"`, round caps, round joins, `fill="none"`. No fills, no second colour, no accent dot, no shading.
3. Fill the space well. Every icon spans 17 to 20 units on its longest side and sits visually centred.
4. Leave about 3 units between the centres of lines that do not touch, so nothing merges at 16px.
5. Soft corners: radius 2 on large shapes, 1.5 on smaller ones, 1 on tiny ones. Sharp corners only where the real object is sharp.
6. Use smooth curves with few points. Lines that should meet must meet exactly. No wobbles and no stray ends.
7. A small round detail, like an eye, is a zero-length line: `<path d="M9 10 V10.01"/>`.
8. Allowed shapes: `path`, `line`, `polyline`, `polygon`, `circle`, `ellipse`, `rect`. No groups, transforms, gradients, text, styles or scripts.

## The 30 icons

Use exactly these names, in this order. Draw the whole body or the whole object every time, never only a head. You choose the angle, but a side view usually reads best.

**Cats.** One slim cat with pointed ears and a long tail.
1. `cat-sleeping`: curled up asleep, tail wrapped around the body.
2. `cat-stretching`: front legs reaching forward, chest low, back end and tail high.
3. `cat-walking`: mid-step, tail up.
4. `cat-pouncing`: in the air, front paws reaching out.
5. `cat-playing`: batting a ball of yarn with one paw.
6. `cat-grooming`: sitting and licking a raised front paw.

**Elephants.** One round, heavy elephant with a big ear and a long trunk.
7. `elephant-walking`: mid-step, trunk hanging in a relaxed curve.
8. `elephant-trumpeting`: head up, trunk raised high.
9. `elephant-spraying`: spraying water over its own back with its trunk.
10. `elephant-sitting`: sitting on its bottom, front legs up or resting.
11. `elephant-carrying`: carrying a log with its trunk.
12. `elephant-balancing`: standing on top of a ball.

**Homes.** Six different buildings, each one a home that someone lives in.
13. `home-open-door`: a small house with its front door swung open.
14. `home-chimney-smoke`: a cottage with smoke curling from the chimney.
15. `home-on-stilts`: a wooden house raised on posts, with stairs or a ladder.
16. `home-modern`: a flat-roofed modern house built from two stacked blocks.
17. `home-townhouse`: a tall, narrow city house with a balcony.
18. `home-under-construction`: a half-built house with a crane or scaffolding.

**Vehicles.** Six different vehicles, all in side view, and all moving the same way.
19. `sports-car`: low and fast.
20. `camper-van`: a rounded van with its roof popped up.
21. `tuk-tuk`: a three-wheeled taxi with a canopy.
22. `scooter`: a classic step-through motor scooter.
23. `pickup-truck`: with something loaded in the back.
24. `steam-train`: a locomotive with a puff of steam.

**Dogs.** One sturdy dog with floppy ears and a short tail. It must not look like the cat.
25. `dog-running`: at full speed, all four legs stretched out.
26. `dog-sleeping`: lying flat, chin on its front paws.
27. `dog-begging`: sitting up on its back legs, front paws raised.
28. `dog-fetching`: trotting back with a stick in its mouth.
29. `dog-digging`: front paws in a hole, bottom up, dirt flying.
30. `dog-howling`: sitting, head thrown back.

## Before you answer

Plan the cat, the elephant and the dog first: decide the head, ears, body and tail once, then pose them. Then check each icon in your head. Is the action clear at 16px? Would the legs hold the body up? Do the lines meet? Is it different from the other 5 in its group? Redraw any icon that fails.

## Answer format

Give each icon its own code block, in order, with its name in `data-name`. Write nothing else: no intro, notes or summary. Do not skip or shorten any icon. If you run out of room, stop after a finished icon. When I say "continue", go on with the next one.

This example shows the format only. It is not in the contest:

```svg
<svg xmlns="http://www.w3.org/2000/svg" data-name="flag" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 3 V21"/>
  <path d="M6 4.5 H18.5 L15.75 9 L18.5 13.5 H6"/>
</svg>
```

Start with cat-sleeping.
