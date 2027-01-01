# Design — Let Him Cook

Read this before changing anything the user sees. It records how the app looks today so new work matches it.

- Colors and component defaults live in `Frontend/src/theme/themeConfig.ts` (`culinaryPalette`, `culinaryTheme`). If this file and the theme disagree, fix one of them in the same change.
- How to write styles in code is covered by the Frontend Styling Standard in `AGENTS.md`.
- Why a design rule exists is recorded in `ADR.md`.
- Every feature is listed in section 6. Add a row there when a feature is added, and update it when one changes.

## 1. Principles

- **Same thing, same look.** Items in one group (tabs, menu entries, cards) share one treatment. If one item gets an icon, all of them do.
- **Food first.** Photos and warm neutrals carry the page. Green is for actions and the current location; orange is a small accent.
- **Reuse before inventing.** Use the existing component, then an Ant Design component, and only then something new.

## 2. Color

Use `culinaryPalette` names, never new hex values.

| Token | Value | Use for |
|---|---|---|
| `primary` | `#0D3B2E` | Primary buttons, active tab and nav item, links |
| `primaryHover` | `#134E4A` | Hover state of primary items |
| `accent` | `#EA580C` | Saved heart, logo accent. Icons and large text only |
| `accentOnPhoto` | `#FF8A4C` | Saved heart on the dark button over a recipe photo |
| `photoPlaceholder` | `#E8EEE9` | Background where a recipe has no photo |
| `pageBackground` | `#FAF9F6` | Page background |
| `surface` | `#FFFFFF` | Cards, inputs, navigation |
| `surfaceMuted`, `warmSurface` | `#EFECE6`, `#F4EFE6` | Quiet panels |
| `text` | `#111827` | Headings and main text |
| `textSecondary` | `#4B5563` | Intro and supporting text |
| `textMuted` | `#6B7280` | Counts, metadata, hints |
| `textSubtle` | `#9CA3AF` | Decorative icons only, never text |
| `border`, `borderSubtle`, `warmBorder` | `#E5E7EB`, `#F3F4F6`, `#EAE3D5` | Borders and dividers |
| `success` | `#15803D` | Success text |
| `successBackground`, `successSurface` | `#DCFCE7`, `#F0FDF4` | Success backgrounds |
| `alertBackground`, `alertText` | `#FED7AA`, `#7C2D12` | A cooking timer that has ended |

Normal text needs a contrast of at least 4.5:1. On white, `accent` is 3.6:1 and `textSubtle` is 2.5:1, so neither may be used for small text.

## 3. Typography

Inter is the app font. Bricolage Grotesque is used only on the login page, and Caveat only for the handwritten note on the Home page.

| Role | Size and weight |
|---|---|
| Section title | 22px, 700 |
| Card title | 15px, 700, one line with an ellipsis |
| Intro text | 16px |
| Body, counts | 14px |
| Metadata | 13px |

Page titles are not consistent yet; see section 8.

## 4. Layout and shape

- Page width: 1200px for browsing pages, about 900px for reading, forms, and the shopping list.
- Page padding: 32px on top and 24px at the sides.
- Recipe grid: `repeat(auto-fill, minmax(250px, 1fr))` with a 24px gap.
- Radius: 16px for cards and empty states, fully rounded for buttons, inputs, and tags.
- Card shadow: `0 4px 14px rgba(0, 0, 0, 0.03)`.
- At 640px and below, the bottom navigation replaces the top links.

### Phones

- Every page must fit a 320px wide screen with no sideways scrolling. Test long names, not only short ones.
- Use `minmax(min(100%, 300px), 1fr)` or `minmax(0, 1fr)` for columns, so they stack or shrink instead of running off the screen.
- `--mobile-nav-height` in `index.css` holds the height of the bottom navigation. The app adds it below every page, so nothing hides behind the bar.
- Buttons and icons people tap are at least 40px tall on a phone.
- Text in fields is 16px on a phone, set in `index.css`. Smaller text makes iPhones zoom into the page.
- Below 768px, Chat replaces its sidebar with a **Recent chats** and **New chat** bar. Recent chats opens as a drawer from the left (ADR 0024).
- Below 768px, list actions move under the text. A draft's ingredient and amount stay side by side, so long lists stay short.

## 5. Components

### Tabs

- Use Ant Design `Tabs`. **Every tab has an outlined icon and a short label** in sentence case. Pass the icon through the `icon` property.
- Tabs are 20px apart, set in the theme, so three tabs with icons fit on a phone.
- No counts in tab labels. Show the count beside the title inside the tab.
- Icons in use: star for For you, compass for Explore recipes, heart for Saved, door for Sign in, add-person for Create account, book for Recipes, flag for Reports.
- The reason is recorded in `ADR.md`, ADR 0014.

### Icons

- Use `@ant-design/icons`, outlined by default. A filled icon means "on", such as a saved heart or a chosen reaction.
- The app icon is the chef hat: `ChefHatIcon` in the interface and `Frontend/public/favicon.svg` in the browser tab. Change both together.
- The heart means "save this recipe". Use it only on save buttons and the Saved tab.
- An icon-only button needs an `aria-label`.

### Buttons

- One `primary` button for the main action in an area. Use `danger` for destructive actions and confirm before deleting.
- Labels are verbs in sentence case, such as "Find recipes".

### User avatar

- Always use `UserAvatar` for the current user. It shows the first letter of their name, or a person icon for a guest, in `primary` on `successSurface`.

### Recipe cards

- Always use `RecipeCard`, so photo, heart, tags, title, time, and difficulty match everywhere.
- `RecipeTags` sits above the title. A community recipe has a **Community** tag, `primary` on `successBackground` with a people icon. Any recipe with a TikTok or YouTube video has a **Video** tag, `textSecondary` on `surfaceMuted` with a play icon. TheMealDB recipes have no source tag; the recipe page names the source. A card with neither tag leaves no gap.
- The heart button shows how many people saved the recipe, such as `129` or `1.2K`. With no saves it shows only the heart, never `0`.
- Say so when a value is missing ("Time not listed"). Never invent one.

### Recipe photos

- Always use `RecipePhoto`. When there is no photo, or a linked photo stops working, it shows "No photo available" on `photoPlaceholder`. Never show a stock photo for a recipe.
- When the photo is a TikTok cover, show `TikTokPhotoCredit` ("Photo: @creator on TikTok") on the recipe page and the Moderation page.
- Owners get **Add photo**, or **Change photo** and **Remove**, at the bottom right of the photo on the recipe page.
- Add recipe and the recipe page share the same photo window, `RecipePhotoPicker`. It asks for a link first, then offers **Upload a photo** below an "or" divider. For a published recipe, it warns that a new photo sends the recipe back for review.

### TikTok video

- Always use `TikTokPlayer`. It shows a portrait picture with a white round play button and the creator's name in a dark tag at the bottom, and loads TikTok only after it is pressed. The recipe page uses the recipe's photo, which is the video's cover unless the owner chose another one. Add recipe uses the cover from the link import. Without a picture, it shows a `primary` panel with a white **Play video** button.
- Pass `isCompact` on a phone when a form follows the video. The panel becomes a short row until the video plays.
- `VideoPotIllustration` fills the same panel before there is a video. It sits on `primary` instead of the pale green circle.
- When TikTok refuses to play the video, or does not answer within 8 seconds, show "TikTok isn't playing this video here right now." with a white **Try again** button on the same panel. When only autoplay is refused, as on an iPhone in Low Power Mode, keep TikTok's player, because one press on it plays the video. Never show TikTok's own black screen, and never retry without a press.
- A "Source: View on TikTok" link always shows below it, also when the video cannot be played.

### YouTube video

- Always use `YouTubePlayer` for TheMealDB tutorials. It is as wide as the page content and shows the video's thumbnail with a white round play button. The whole picture can be pressed, and the player loads only then. When the thumbnail cannot load, it shows a `primary` panel with a white **Play video** button.
- When YouTube has no thumbnail for the video, the video was removed or is private. A small `surfaceMuted` box says "This video is no longer available.", with no button or link.
- Both players use `VideoCoverButton` for the picture and play button.
- It sits above the ingredients and steps. A "View on YouTube" link shows below every video that is available.

### Cooking drawings

- Always use `IngredientDrawing` with a key from `getDrawing`, and always show the ingredient's real name with it. Similar foods share a drawing, and the plain bowl stands for anything unknown. When unsure, use the bowl, never a similar food.
- A new drawing needs a picture in `IngredientDrawing`, a label and word rule in `ingredient-drawing.helpers.ts`, and a key in both key lists.
- `CookingSceneIllustration` shows the cookware and action, with up to three ingredients above it. Food drops in, steam rises, and tools stir gently. The animation plays and repeats by itself, also when the device asks for less motion (ADR 0035), and pauses while a video covers it. Animate only `transform` and `opacity`, so it stays smooth on a slow computer.

### Cooking timers

- Always use `CookingTimerList`. A running timer is a `primary` bar with white text, its time left, **Pause**, and an X. One that has ended turns `alertBackground` and says "time is up" until it is removed.

### States

Every list handles all four:

- **Loading:** `Skeleton` shapes that match the final layout.
- **Empty:** `EmptyState`: a white 16px-radius panel with an illustration, a short title, one sentence that says what to do next, and one button that does it. For you shows a cooking pot, Explore recipes a plate and magnifier, and Saved a recipe card with a heart.
- **Error:** the same panel with the message and a "Try again" button.
- **Signed out:** `SignInPrompt`, when the content belongs to an account. It shows a lock unless the page passes its own illustration, as Saved does.

Illustrations are SVG components on a pale green circle, in the greens, orange, and food colors of `FridgeIllustration`. Hide decorative ones from screen readers with `aria-hidden`.

## 6. Features

| Feature | Where | How it looks and behaves |
|---|---|---|
| Ingredient search | Home | Large title, pill-shaped search bar with a cuisine menu (on its own row on a phone), and up to three suggestion pills under "Try:", taken from the ingredients of the popular recipes. When they cannot load, the row stays empty. Searching opens the chat. |
| Popular recipes | Home | The four most-saved recipes as recipe cards. Other recipes fill the row until four have saves. **View all** opens Explore recipes. |
| Cooking chat | Chat | Past chats beside the conversation. On a phone, they open from a **Recent chats** button. The user's messages show their `UserAvatar`; replies show the chef hat. Replies are plain text; recipes from TheMealDB and the community appear as cards, with their tags, only when asked for. When a meat cut such as pork belly has no match, a button offers recipes with the plain meat. A **Find recipes** button appears when the user names ingredients. After 20 AI requests in 15 minutes, the chat shows an error asking the user to try again later. When the AI's free daily limit is used up, the error asks them to come back tomorrow. |
| For you | Recipes, first tab | Recipe grid from the latest chat results, with the search in the title. Before any search, the title is "Recipes for you" and the empty state links to Home. |
| Explore recipes | Recipes, second tab | Filters for name, ingredient, cuisine, and source above the grid, with pages below it. Between the filters and the grid, the number of recipes sits on the left and a **Sort by** menu on the right: **Most saved** (the default) or **A to Z**. On a phone, Sort by fills its own row below the number. Phones show fewer page numbers, which wrap onto a second line when needed. Changing the sort returns to page 1, and clearing the filters keeps it. |
| Saved recipes | Recipes, third tab | Same recipe grid. Tapping the heart again removes the recipe. |
| Recipe details | Opens from any recipe card | Wide photo, title with a heart, then ingredients and steps side by side. A TikTok recipe shows its video on the left with ingredients and steps stacked beside it. A TheMealDB recipe with a tutorial shows a wide YouTube video above them. The button to add ingredients to the shopping list stays at the bottom. |
| Cooking mode | **Start cooking** on recipe details, on the same row as the time and difficulty; it moves to its own line when the row is too narrow | Fills the whole screen with one step: an X, the title, "Step 4 of 8" and a progress bar with one part for each step, then an animation of what the cook does, a label (**Put in now**, **You will need**, or **Do this now**), the ingredients with their amounts in pale green tags, and the step's full text. The text is bold, 25px on a phone and 26px to 42px on a wider screen, where the drawing and timers sit on the left. Long text scrolls while **Back** and **Next step**, both 56px tall, stay in place. The eight animations are add, season, chop, fry, boil, mix, bake, and serve, and they follow the action and the food that the step names (ADR 0034). When the step names no food, they show plain shapes, never a food that could be wrong. A step without a clear action shows its ingredients above the pot or pan. When the step's time was marked, by an admin in a YouTube tutorial or by the owner in their TikTok, **Play this step** sits under the animation. After one press, the video takes the animation's place, and each marked step plays only its own part, with **Replay** and **Repeat** below it. A tall TikTok has them on its right instead, and the animation covers it when its part ends, because TikTok shows other videos there. When the browser does not start a TikTok by itself, "Press the video to play it." shows above those buttons. The animation stays when the step has no time, when less than 200px of height is left, or when the video fails, which also shows a message and **Try again**. Steps with a time offer a timer, which never starts by itself. A note under the timers says they may not ring while the phone is locked. **Watch the TikTok** or **Watch the video** opens the player over the step. The last step leads to "Time to eat". After closing, the button says **Continue cooking**, and running timers stay in a bar at the bottom of the recipe page. |
| Mark video steps | Button under the video on recipe details: admins for a YouTube tutorial, the recipe's owner for a TikTok | Fills the screen. The video, **Play**, **Back 5 seconds**, the current time, and a 56px **Step 3 starts here** button sit above the steps on a phone and beside them on a wide screen. Marking a step moves to the next one. Each step shows its time or "No time"; pressing a marked step plays from there, and a bin clears it. **Save** stays at the bottom. Leaving with unsaved times asks first. From "Check your recipe", the title is "Check step times", a line says to press each step to play its part, and each time says "Suggested" until it is played or changed. |
| Recipe photos | Add recipe, before saving; community recipe details, owner only | "Check your recipe" starts with a small photo and its buttons. A TikTok import fills it with the video's cover and names the creator. If the photo cannot be added, the recipe is still saved and a warning says so. On the recipe page, buttons on the photo open a window with a photo link field, then an upload button. When uploads are off or the storage is down, a message says so. Removing a photo asks for confirmation. |
| Community feedback | Community recipe details | Helpful, Not helpful, and Report buttons. Owners see the counts only. |
| My recipes | Account menu, or **Add recipe** on Explore recipes | In "Check your recipe", each ingredient starts with its cooking drawing in a 48px button, which opens a list to change it. A **Back to Explore recipes** link sits above the form. It is hidden while a draft is being made or checked, so the draft is not lost by accident. The link and text stay when the user leaves the page and comes back, and a link import that is still running keeps going, until the recipe is saved, the user signs out, or the app is refreshed. The form starts with one TikTok link field, a **Paste** button, and **Get the recipe**, beside a portrait video panel. **Paste recipe text instead** opens the text box. The page shows how many link imports are left. When a link cannot be read, a notice says why (none left, email not confirmed, or not available) and the text box opens. While it works, two steps, the time passed, and **Cancel** show beside the video. The draft then opens beside the video, which keeps playing, with the text from the video below it. Missing amounts are empty with a dashed border and a count above them; they are saved as "Not specified". An ingredient that AI listed but the app does not know shows "Is this an ingredient?" below it with **Yes** and **Not an ingredient**, until the user answers, types a new name, or picks a drawing. **Not an ingredient** replaces the row with a `warmSurface` note and **Undo**; the admins are asked when the recipe is saved. Ingredients and steps can be added and removed. Steps stay empty when the text has none. When the speech gave times for the steps, a `warmSurface` note above them says how many, with **Check step times**; times that are not checked are not saved. If a draft fails, the text stays in the box, so trying again does not use another link import. Drafts share the limit of 20 AI requests in 15 minutes with the chat; after that, a message asks the user to try again later. Submitting a TikTok recipe asks the user to confirm permission. A colored tag shows each recipe's review status. |
| Shopping list | Shopping List | One card of checkable items. Checked items are crossed out. Clearing the list asks for confirmation. Every tap works at once, also without data. While changes wait to be sent, a small `textMuted` line above the card says "2 changes will be sent when you have data." Signing out with waiting changes asks for confirmation. |
| Sign in and accounts | Login, Verify Email, Reset Password | Fridge illustration beside a form with two tabs, plus Google sign-in. |
| Moderation | Account menu, admins only | Recipes, Reports, and Words tabs, each with a status filter. Words lists names that creators marked as not an ingredient, how many users asked, and **Not an ingredient** and **It is food**. Recipes show their photo, and TikTok recipes a link to the source. Reject and unpublish are red. |

## 7. Wording

- Sentence case for titles, tabs, and buttons.
- Say "save" and "saved recipes" in the interface, not "favorite".
- Short, plain sentences that say what happened and what to do next.

## 8. Known inconsistencies

These exist today. Do not copy them. Remove a line when it is fixed.

- Page titles vary: 22px on Recipes, 26px on Shopping List, 30px on Moderation, and 32px on recipe details and My recipes (28px on a phone). One size still has to be chosen.
- Notifications use two systems: Ant Design `message` in most places, and the custom `toast` on My recipes, the shopping list, and recipe details.
- Moderation shows a spinner while loading instead of `Skeleton` shapes.
- Recipe loading cards use an 8px radius; real cards use 16px.
- Some files use hex colors that are not in `culinaryPalette`.
- Empty states outside Recipes use plain text or Ant Design `Empty` instead of `EmptyState`.
- Several components still use `.css` files, against the Frontend Styling Standard.
- Several buttons are in title case, such as "Add Item", "Clear All", and "Add to Shopping List".
