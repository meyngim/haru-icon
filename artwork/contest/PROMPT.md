# Haruicon icon contest

You are competing against other AI models. Each one gets this same brief and draws the same 30 icons. One person, the maker of Haruicon, will compare them side by side and pick the best. Beauty, clarity and consistency win.

Draw all 30 icons by yourself, one by one, as hand-written SVG. Do not use tools, code or an icon library. Do not copy or trace any existing icon set, logo or character. Every drawing must be your own.

## The look

Modern, friendly and precise. Simple enough to read at 16px, with one thoughtful detail that makes it feel special at 48px. The 30 icons must look like one family drawn by one hand.

## Rules for every icon

1. `viewBox="0 0 24 24"`. Keep every line centre between 2 and 22 on both axes.
2. Lines only: `stroke="currentColor"`, `stroke-width="1.5"`, round caps, round joins, `fill="none"`.
3. Fill the space well. Most icons span 16 to 20 units on their longest side, and sit visually centred.
4. Size guides: round objects about 18 across, square objects 16 x 16, tall ones 14 x 18, wide ones 18 x 14.
5. Leave at least 3 units between the centres of lines that do not touch, so nothing merges when small.
6. Soft corners: radius 2 on large shapes, 1.5 on smaller ones, 1 on tiny ones. Sharp corners only where the real object is sharp.
7. Use smooth curves with few points. Lines that should meet must meet exactly. No wobbles and no stray ends.
8. A small round detail, like an eye, is a zero-length line: `<path d="M9 10 V10.01"/>`.
9. Allowed shapes: `path`, `line`, `polyline`, `polygon`, `circle`, `ellipse`, `rect`. No groups, transforms, gradients, text, styles or scripts.
10. The signal dot: every icon has exactly one, `<circle id="dot" cx=".." cy=".." r="1.5" fill="#e4572e" stroke="none"/>`. Its centre sits exactly on one of your lines, at a point that means something, like the clapper of a bell or the tip of a rocket. Prefer the upper right. The icon must still look complete if the dot is removed.

## The 30 icons

Use exactly these names, in this order.

Everyday: 1. bell, 2. camera, 3. shopping-bag, 4. envelope, 5. key, 6. calendar
Objects: 7. teapot, 8. desk-lamp, 9. umbrella, 10. backpack, 11. guitar, 12. hourglass
Food: 13. pineapple, 14. taco, 15. coffee-cup, 16. ice-cream
Animals: 17. cat, 18. elephant, 19. owl, 20. turtle
Transport: 21. bicycle, 22. rocket, 23. sailboat, 24. helicopter
Nature: 25. cactus, 26. mushroom, 27. volcano
Places: 28. lighthouse, 29. windmill, 30. treehouse

Draw the whole object unless a part reads better. Choose the angle that makes it easiest to recognise.

## Before you answer

Check each icon in your head: would a stranger name it in one second at 16px? Are the proportions right? Do the lines meet? Does it match the other 29? Redraw any icon that fails.

## Answer format

Give each icon its own code block, in order, with its name in `data-name`. Write nothing else: no intro, notes or summary. Do not skip or shorten any icon. If you run out of room, stop after a finished icon. When I say "continue", go on with the next one.

This example shows the format only. It is not in the contest:

```svg
<svg xmlns="http://www.w3.org/2000/svg" data-name="flag" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 3 V21"/>
  <path d="M6 4.5 H18.5 L15.75 9 L18.5 13.5 H6"/>
  <circle id="dot" cx="18.5" cy="4.5" r="1.5" fill="#e4572e" stroke="none"/>
</svg>
```

Start with bell.
