# Decision Records — Let Him Cook

This file records every feature and significant decision: what we chose, why, and what we gave up. Everything stays in this one file. Add new records at the end with the next number.

- Records 0001 to 0013 were written on 2026-12-29 from `AGENTS.md`, the code, and earlier work. Their dates show about when each decision first appeared in the project.
- "Not recorded" means the reason or the alternatives were never written down.
- How each feature looks is described in `DESIGN.md`.

## Template

```text
## ADR NNNN: Short decision title

**Status:** Proposed | Accepted | Superseded by ADR NNNN
**Date:** YYYY-MM-DD

**Context:** The problem, and why it needed a decision.

**Decision:** What we chose.

**Alternatives considered:**

- **Option:** why it was not chosen.

**Consequences:**

- What gets better, and what it costs.
```

## ADR 0001: Use a modular monolith

**Status:** Accepted  
**Date:** 2026-10-23

**Context:** The app needs a simple start, with room for each responsibility to grow.

**Decision:** Keep one deployable backend, organized into feature modules, beside a separate frontend application.

**Alternatives considered:**

- **Microservices:** not required for the MVP.

**Consequences:**

- Development and deployment stay simple.
- Background jobs, caching, or separate services are added only when real requirements justify them.

## ADR 0002: Do not use a service layer

**Status:** Accepted  
**Date:** 2026-10-23

**Context:** Backend code needs a predictable structure without files that only pass calls along.

**Decision:** Requests go from routes to controllers to repositories to PostgreSQL. Multi-step AI workflows stay inside the AI module.

**Alternatives considered:**

- **A service layer between controllers and repositories:** unnecessary abstraction at this size.

**Consequences:**

- There are fewer files to follow for each request.
- Controllers hold straightforward business logic, so reusable logic must move to `back-end-helpers`.

## ADR 0003: Build shopping lists with application code, not AI

**Status:** Accepted  
**Date:** 2026-10-23

**Context:** A shopping list must be exact, and AI output can be wrong.

**Decision:** Application code compares ingredients and builds the list. On recipe details, ingredients the user does not have are selected first, and the user can change the selection.

**Alternatives considered:**

- **Let the AI work out missing ingredients:** not reliable enough for exact comparisons.

**Consequences:**

- The same recipe and ingredients always give the same list.
- Users can also add items by hand.

## ADR 0004: Run AI on self-hosted Ollama with Qwen3 4B

**Status:** Accepted  
**Date:** 2026-10-27

**Context:** Early development needs an AI model without per-request quotas from a cloud provider.

**Decision:** Use Ollama with Qwen3 4B on the same machine as the backend, called only from the AI module through provider-neutral functions.

**Alternatives considered:**

- **A cloud AI provider:** brings per-request quotas during early development.

**Consequences:**

- Replies are slow on a development computer: 11 to 32 seconds in tests on 2026-12-29.
- A small model can misjudge a message, so every response is validated.
- The provider can be replaced without changing the API.

## ADR 0005: Rank recipes by ingredients before popularity

**Status:** Accepted  
**Date:** 2026-10-27

**Context:** A popular recipe is no help to someone who lacks its ingredients.

**Decision:** Apply hard limits first, then rank by how many ingredients the user has. Community quality may only break ties.

**Alternatives considered:**

- **Popularity first:** could rank a recipe the user cannot cook above one they can.

**Consequences:**

- Results stay focused on what the user can cook now.
- The reaction tie-breaker is not implemented yet.

## ADR 0006: Turn pasted text into an editable recipe draft

**Status:** Accepted  
**Date:** 2026-10-27

**Context:** Users keep recipes as loose text, such as family cooking notes, and AI can misread them.

**Decision:** AI turns the pasted text into a draft. The user reviews and edits it before saving, and the saved recipe starts private.

**Alternatives considered:**

- Not recorded.

**Consequences:**

- Nothing the AI wrote is saved without the user seeing it.
- Long articles must be shortened before pasting.

## ADR 0007: Review community recipes before publishing

**Status:** Accepted  
**Date:** 2026-10-27

**Context:** Community contributions grow the app's Filipino recipe coverage, but submissions can be wrong, unsafe, spam, or copied.

**Decision:** Recipes start private. The owner submits one for review, and an admin approves it before it is published. Reports and poor feedback can hide a recipe for review, but never delete it.

**Alternatives considered:**

- **Delete recipes automatically after negative feedback:** rejected, because dislikes alone should not remove a recipe.

**Consequences:**

- Admins must review every submission.
- Submitting, rating, and reporting need a confirmed email.
- Every moderator action is recorded.

## ADR 0008: Answer chat with real recipes

**Status:** Accepted  
**Date:** 2026-11-13

**Context:** Recipe facts should come from a reliable source rather than be made up by AI.

**Decision:** Search TheMealDB and published community recipes, and use AI to understand the request and explain the matches.

**Alternatives considered:**

- **Let the AI write the recipes:** recipe facts would then depend on AI guesses.

**Consequences:**

- Recipes keep their source.
- Results are limited to what those sources contain.

## ADR 0009: Keep personal data in the user's account

**Status:** Accepted  
**Date:** 2026-11-14

**Context:** My recipes, saved recipes, the shopping list, and chats belong to one person and should be ready on every device.

**Decision:** Store them in PostgreSQL under the signed-in user. Visitors can still browse and chat, and are asked to sign in when they save something.

**Alternatives considered:**

- Not recorded.

**Consequences:**

- Deleting an account deletes its data.
- Another user's record answers "not found", so record IDs cannot be probed.
- A guest's chats are saved to the account when they sign in.

## ADR 0010: Sign in with email or Google, using cookie sessions

**Status:** Accepted  
**Date:** 2026-11-14

**Context:** Private features need a trusted identity checked by the backend.

**Decision:** Support email with a password and Google sign-in. Keep sessions in the database and store session and email tokens only as hashes.

**Alternatives considered:**

- Not recorded.

**Consequences:**

- Users can sign out of all devices.
- Password reset always gives the same answer, so emails cannot be discovered.
- Emails need SMTP settings in production.

## ADR 0011: Create the admin account only through the seed

**Status:** Accepted  
**Date:** 2026-11-14

**Context:** Moderation needs an admin role. The specific reason for using only the seed was not recorded.

**Decision:** The admin seed creates the account from `Backend/.env`. No script, endpoint, or page can promote a user.

**Alternatives considered:**

- Not recorded.

**Consequences:**

- No feature in the app can grant admin access.
- Production refuses to use the default password.

## ADR 0012: Search recipes in chat only when asked

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** The chat treated every message as a recipe request. Saying "Hi" after a search repeated the search, and the AI could not see earlier messages.

**Decision:** One AI call reads the message, the last six messages, and the saved plan. It returns a reply and whether the user asked for recipes. When a user only names ingredients, the chat offers a **Find recipes** button. The button and the Home page search tell the backend to search directly.

**Alternatives considered:**

- **Add a small-talk option to the old flow:** the smallest change, but the AI still could not see earlier messages.
- **Two AI calls, one to decide and one to reply:** simpler steps, but twice the wait on a slow local model.
- **Search as soon as ingredients are named:** faster, but shows recipes nobody asked for.

**Consequences:**

- Greetings and cooking questions get normal replies.
- Finding recipes from named ingredients takes one more click.
- The model can still misjudge intent.

## ADR 0013: Show saved recipes in a tab on the Recipes page

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Recipes saved with the heart appeared only at the bottom of My recipes, behind the account menu, and were hard to find while browsing.

**Decision:** Add a Saved tab beside For you and Explore recipes. My recipes keeps only recipes the user wrote. Chat and Explore copies of a TheMealDB recipe count as the same saved recipe.

**Alternatives considered:**

- **Keep the list in My recipes, moved higher, with a link after saving:** less work, but mixes the user's own recipes with other people's.

**Consequences:**

- Saved recipes are one click from where they are saved.
- The open tab is kept in the URL, so signing in returns to it.

## ADR 0014: Use an icon on every tab

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** The Saved tab had a heart and a count while every other tab was text only, so it looked inconsistent.

**Decision:** Every tab in the app has an outlined icon and a text label. Labels have no counts; the count stays beside the title inside the tab.

**Alternatives considered:**

- **Text only on every tab:** also consistent and needs no icons, but not the look that was chosen.
- **Keep the heart on Saved only:** this was the inconsistency being fixed.

**Consequences:**

- All tabs in the app look the same.
- Every new tab needs a fitting icon.
- The number of saved recipes is visible only after opening the tab.

## ADR 0015: Show public save counts and use them for Popular recipes

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Popular recipes on Home were fixed sample records, and nothing showed how many people had saved a recipe. Saves were previously not allowed to count as a public signal.

**Decision:** Show the total number of saves inside the heart button on every recipe card. Popular recipes shows the four most-saved recipes, filled with other recipes until four have saves. Only totals are public, and only for TheMealDB and published community recipes.

**Alternatives considered:**

- **Count in the details row under the title:** clearer in words, but that row gets crowded on narrow cards.
- **Keep the sample recipes and add a count:** the count would not describe real recipes, and sample records are not allowed on production pages.

**Consequences:**

- Saves influence which recipes appear on Home. Chat results are still ranked by ingredients first (ADR 0005).
- Counts are calculated from `saved_recipes` when requested, so no extra column has to be kept in step.
- A recipe saved from both chat and Explore counts once per person.

## ADR 0016: Import TikTok recipes from a link and pasted text

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Users find cooking guides on TikTok and want them as recipes in the app. TikTok's official embed service returns the video player for a link, but not the caption, so a link alone cannot supply the recipe.

**Decision:** Extend the pasted-text import on My recipes (ADR 0006) with an optional TikTok link.

- The user pastes the link and the recipe text. AI builds the draft from the text only. Code then replaces amounts the text never mentions with "Not specified", because the model sometimes invents them.
- The backend accepts only `https` links on TikTok's own domains, reads the video ID from the link, and removes tracking details before saving. For the short links the TikTok app shares, it follows TikTok's redirect to the full link and never opens the page or downloads the video. If the video cannot be found, the recipe can still be saved with its link.
- The video shows beside the draft and on the recipe page, with a "View on TikTok" source link. The TikTok player loads only after the user presses play.
- The recipe starts private. Submitting one with a TikTok link to the community requires the user to confirm that it is theirs or that they have permission. Moderators see the link.
- The link is stored in the existing `community_recipes.source_url` column.

**Alternatives considered:**

- **Also turn speech into text from an uploaded video:** handles spoken recipes, but needs file uploads, long waits, and a second AI model beside Ollama. It can be added later.
- **Download the video from the link on the server:** the least work for users, but it appears to break TikTok's terms and could stop working at any time.

**Consequences:**

- Recipes that are only spoken or shown on screen must be typed by the user.
- The video disappears from the recipe if the creator deletes it; the ingredients and steps stay.
- Not included: other video sites, automatic captions, and TikTok search.
