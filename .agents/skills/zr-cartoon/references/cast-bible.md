# Cast Bible: Official Thick-Ink 2D Cartoon Cast

Every character uses crisp `#1C1917` thick ink outlines (`strokeWidth: 6-8`), warm cel shading, gentle squash-and-stretch breathing, automatic blinking, and mouth states.

## 1. `ZR` (Host and Storyteller)
- Component: `remotion-app/src/cartoon/HostZRCharacter.tsx`
- Visual identity: Violet-Cyan studio hoodie (`#7C3AED` / `#8B5CF6`), Cyan hood strings (`#22D3EE`), `ZR` chest badge, tousled dark hair, thin modern glasses, studio headset, and handheld mic (`pose: "holdMic"`).
- Role: Main Indonesian storyteller. Always opens Beat 1 solo to hook the viewer, narrates the story, closes Beat 4, and appears solo on every `AutoCartoonThumbnail`.
- Expressions (`HostZRExpression`): `happy`, `smug`, `laugh`, `wink`, `thinking`, `shocked`.
- Poses (`HostZRPose`): `holdMic`, `pointUp`, `handsUp`, `idle`.

## 2. `ZAKI` (Logical Planner, `id: "zaki"`)
- Visual identity: Neat dark hair, green shirt (`#15803D`), brown vest (`#78350F`).
- Role: The calm, practical friend who budgets smartly, checks unit prices, or spots marketing traps. Ideal for the rational column in Beat 2.

## 3. `RAMA` (Curious Friend, `id: "rama"`)
- Visual identity: Curly hair, blue shirt (`#1D4ED8`), warm yellow vest (`#F59E0B`).
- Role: The relatable viewer stand-in who reacts with surprise (`shocked`) and asks naive everyday questions.

## 4. `DINO` (Impulsive Spender, `id: "dino"`)
- Visual identity: Spiky hair, white shirt (`#FFFFFF`), red vest (`#DC2626`).
- Role: The impulsive friend who buys daily coffee, falls for `Rp99.000` charm pricing, or chases unnecessary promos (`sweat`, `shocked`).

## Recommended Beat 2 Cast Pairings
- Money and saving: `Dino` (`sweat`) vs `Zaki` (`smug`, `pointUp`) + `Rama` (`shocked`).
- Marketing and pricing: `Dino` (`shocked`) vs `Zaki` (`smug`) + `Rama` (`thinking`).
- Brain and focus: `Rama` (`sweat`) vs `Zaki` (`happy`, `pointUp`) + `Dino` (`shocked`).
