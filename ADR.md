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

**Status:** Superseded by ADR 0023 for the live site and by ADR 0028 for development  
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

## ADR 0017: Get TikTok recipe text from a link through Supadata

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Users who watch cooking videos on TikTok do not have time to copy or type the recipe, which ADR 0016 requires. TikTok's official embed service returns no caption or speech. The import must be free, with no chance of being billed.

A test with four public videos used 22 credits. Captions came through. Spoken Taglish was readable only with AI speech-to-text set to Filipino (`mode=generate`, `lang=fil`); the default returned garbled English. Two videos had no usable speech. From the spoken text, `qwen3:4b` wrote steps that matched it, while `qwen3:1.7b` did not. Both invented steps when the text had none.

**Decision:** Extend ADR 0016 so a TikTok link alone can fill in the recipe text, using Supadata's free plan.

- **Flow:** the user pastes a link and leaves the recipe text empty. The app gets the text, shows it in the Recipe text box, and creates the draft. If the draft fails, the text stays, so no credits are spent again.
- **Cheapest source first:** get the caption (1 credit). If it describes cooking steps, use it. Otherwise, for videos up to 3 minutes, add the speech (2 credits per minute).
- **No invented steps:** code checks whether the text describes cooking. If it does not, the steps are left empty for the user. The draft gets **Add ingredient** and **Add step** buttons.
- **Model:** spoken text uses `OLLAMA_MODEL`. Captions and pasted text use the faster `OLLAMA_IMPORT_MODEL`, because `qwen3:4b` took over 90 seconds on a long written caption.
- **Limits:** a signed-in user with a verified email gets 5 link imports per calendar month. Every import that uses credits counts. The page shows how many are left. Supadata's free plan blocks requests at 100 credits for the whole app, so nothing can be billed.
- **When it cannot work:** for a long video, no usable speech, or used-up credits, the page says why and asks the user to paste the text. Pasted text stays unlimited.
- **Off switch:** the feature is on only when `SUPADATA_API_KEY` is set. Without it, the page works as in ADR 0016.
- **Data:** a new `recipe_link_imports` table stores the user, the link, the credits used, and the date. It does not store the caption or speech. Only the link is sent to Supadata, never user details.
- **Community rules:** the private start and the permission check from ADR 0016 do not change.

**Accepted risk:** TikTok's terms ban scraping without written approval, and Supadata's terms make the customer responsible for following them. This is meant for a portfolio or a small group. Review it before any public launch.

**Alternatives considered:**

- **Screenshots of the caption:** keeps the creator's recipe without a scraping service, but the user found it was not easy enough.
- **Listening while the video plays:** no download, but needs the microphone and sound, and was not tested.
- **ScrapeCreators or Apify:** ScrapeCreators' handling of videos without subtitles could not be confirmed, and Apify charges extra for speech-to-text.
- **Whisper on our own server:** needs the video file, which a link does not provide.

**Consequences:**

- Pasting a link is enough for many videos, but a spoken recipe can take about two minutes.
- 100 credits cover about 33 one-minute spoken videos a month for the whole app, or about 6 users who use all 5 imports.
- Silent videos and text shown only on screen still need typing. Misheard words are possible, so users must check the draft.
- The import stops working if TikTok blocks Supadata or its free plan changes.
- The `AGENTS.md` rule against scraping captions is replaced: captions may only be read through Supadata, within these limits.

## ADR 0018: Let owners add a recipe photo by link or upload

**Status:** Accepted; its storage part is superseded by ADR 0026, and its rejection of TikTok covers by ADR 0027  
**Date:** 2026-12-29

**Context:** Community recipes had a photo column but no way to fill it, so every user recipe showed "No photo available" or a stock photo of a different dish. The user asked for a photo link as the default, with upload as a second way.

**Decision:** The owner can add, change, or remove the photo on the recipe page.

- **Link first:** the window opens on a photo link field. Only `https://` links are accepted, and the browser checks that the link opens a picture before saving. The backend stores the link and never opens it, so it cannot be used to reach private addresses.
- **Upload second:** the browser shrinks the picture to 1,600 pixels and converts it to JPEG, which also removes hidden details such as location. The backend accepts JPEG only, up to 2 MB, and checks the file's first bytes.
- **Storage:** uploads are kept in PostgreSQL, in `recipe_photos`, one per recipe. They are included in database backups and are deleted with the recipe.
- **Privacy:** an uploaded photo follows the recipe's visibility. Until the recipe is published, only the owner and admins can open it.
- **Review:** a new photo on a published recipe sends it back to `pending_review`, so an approved recipe cannot get an unchecked photo. Removing a photo does not.

**Alternatives considered:**

- **Link only:** the smallest change, but the user also wanted uploads.
- **Files on the server's disk:** needs separate backups and cleanup when a recipe is deleted.
- **An outside storage service:** adds an account and a possible cost.
- **The TikTok cover image:** belongs to the creator, and ADR 0017 keeps only the link.

**Consequences:**

- A linked photo can disappear, or be swapped by the other site after a moderator approved it. A missing one shows "No photo available"; a swapped one relies on user reports.
- Opening a recipe with a linked photo contacts the other site. The page address is not sent to it.
- Photos make the database larger. Move them to file storage if that becomes a problem.
- A copy in someone's Saved tab keeps the photo address from when they saved it.

## ADR 0019: Search community recipes in chat

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Chat searched only TheMealDB. A user with pork belly got no results, although a published community recipe, Sinigang na Malapot, uses it. TheMealDB has no recipes under "pork belly".

**Decision:** Chat searches TheMealDB and published community recipes together.

- **Ranking:** recipes that use more of the user's ingredients come first, then those with fewer ingredients overall. The source does not affect the rank.
- **Matching:** code compares the names. "Pork" finds "pork belly", but not the other way around. "Fish" does not find "fish sauce".
- **Tagalog:** each new word in a published recipe is looked up once in Wiktionary, a free online dictionary, and saved in `ingredient_translations`. Only recipe words are sent, never what the user typed. If the dictionary is unavailable, the search continues with the saved words.
- **Owned ingredients:** only the same ingredient counts as owned, so having pork does not remove pork belly from the shopping list.
- **No match for a meat cut:** chat offers a search with the plain meat, and the reply says what was used instead.
- **Visibility:** only published recipes are searched or used to answer questions about shown recipes.

**Alternatives considered:**

- **Search community recipes only when TheMealDB has no match:** a better community match would stay hidden behind a weaker one.
- **Let AI match ingredients:** slower, and exact comparisons must not rely on AI.
- **A fixed Tagalog word list in the code:** it is static application data, and every missing name would need a code change.
- **Translate with the local AI:** in a test, `qwen3:4b` got about half of 12 names wrong, such as liempo as mushroom.
- **Widen "pork belly" to "pork" automatically:** the user would get recipes for a different cut without choosing it.

**Consequences:**

- A word Wiktionary does not have only matches when the user's search uses the same word.
- The first search after new recipes are published is slower. Each search looks up at most 10 new words, and Wiktionary limits how often it can be asked.
- Words with several meanings keep all of them, so a wrong match is possible but unlikely.
- Every search reads all published community recipes. Search in the database if the catalog grows large.

## ADR 0020: Take suggestions, cuisine groups, and ingredient names from data

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Some application data was fixed in the code. The "Try:" searches on Home never changed. A TheMealDB recipe without a photo showed a stock chicken dish. The cuisine groups named seven nationalities each, but TheMealDB also uses country names, so recipes from "United States", "France", and "India" were never found. Eggplant had its own hand-written name rule.

**Decision:**

- **Suggestions:** built from the first two ingredients of each popular recipe, without staples that more than 5% of all recipes use. When popular recipes cannot load, no suggestions show.
- **Missing photos:** every recipe without a photo shows "No photo available".
- **Cuisine groups:** the `cuisine_countries` table says which country belongs to which cuisine. TheMealDB's own country list gives the nationality and country names to match. The seed adds missing countries and never changes existing rows.
- **Ingredient names:** taken from TheMealDB's ingredient list and its descriptions, such as "Eggplant (US), aubergine (UK)".
- **Whole-cuisine searches:** read the cached catalog instead of one request per recipe, and show at most 100 recipes.

**Alternatives considered:**

- **Longer lists in the code:** every change would still need a code edit.
- **Get the groups from TheMealDB:** it lists countries but does not say which are Asian or Western.

**Consequences:**

- Run `npm run seed:run` after migrating. Without the seed, Asian, Italian, and Western searches find only community recipes.
- Countries without a group, such as Mexico and Turkey, and recipes without an area only appear for "Any cuisine".
- Matching rules, such as "fish sauce is not fish", stay in the code because they are rules and not records.

## ADR 0021: Host the frontend on Cloudflare and the backend on an Oracle VPS

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** The app needs a public address. The backend, PostgreSQL, and Ollama need a server, and a free Oracle VPS is available. Sign-in uses `SameSite=Lax` cookies and the frontend calls `/api` on its own address. A spoken TikTok import can take more than two minutes.

**Decision:**

- **Frontend:** Cloudflare Workers serves the built files. A small Worker forwards `/api` to the backend, so the browser sees one address and no app code changes.
- **Backend:** Nginx, Express, and PostgreSQL run on the VPS. Nginx waits up to five minutes for a reply.
- **Shared secret:** the Worker sends a secret that Nginx checks, so nobody can skip the Worker and fake a visitor address to avoid the rate limits.
- **Visitor address:** the Worker passes the visitor's IP address, and Nginx sends only that one to Express.
- **DNS only:** the backend address does not use Cloudflare's proxy, which stops replies after 125 seconds.

**Alternatives considered:**

- **Everything on the VPS:** simpler, with one server to set up. The owner chose Cloudflare for the frontend.
- **Cloudflare Pages:** Cloudflare recommends Workers for new sites.
- **Vercel:** stops waiting for the backend after 120 seconds, and its free plan is for non-commercial use.
- **A free Cloudflare Tunnel address:** it changes whenever the tunnel restarts.
- **Calling the backend address directly from the browser:** needs changes to cookies, CORS, and every request.

**Consequences:**

- The free Workers plan allows 100,000 `/api` requests a day.
- The VPS has 1 GB of memory, so Ollama does not fit. AI chat and recipe drafts show an error on the live site until the AI runs somewhere else.
- The secret must match in Cloudflare and Nginx. Change both together.
- The VPS address is public in DNS, but requests without the secret get `403`.
- Steps are in the Deployment section of `README.md`.

## ADR 0022: Limit AI requests for each visitor

**Status:** Accepted  
**Date:** 2026-12-29

**Context:** Signed-out visitors can chat, and nothing limited how often. Each request keeps the AI model busy, so one person could slow the app down for everyone.

**Decision:** Allow 20 AI requests every 15 minutes for each IP address. Chat messages and recipe drafts share the count.

**Alternatives considered:**

- **Require sign-in for chat:** visitors could no longer try the app before creating an account.

**Consequences:**

- People on the same network share one limit.
- Counts are kept in memory, so they start again when the backend restarts.
- This does not limit how many requests the AI handles at the same time.

## ADR 0023: Use Cloudflare Workers AI on the live site

**Status:** Accepted; its choice between two providers is superseded by ADR 0028  
**Date:** 2026-12-30

**Context:** The live server has 1 GB of memory. `qwen3:4b` needs about 2.5 GB and `qwen3:1.7b` about 1.4 GB, so chat, Home search, and recipe drafts did not work there. The project must stay free.

**Decision:** Add Cloudflare Workers AI as a second provider, chosen with `AI_PROVIDER`. The live site uses `cloudflare`; development can keep `ollama`. All AI features go through the same function, so one setting switches all of them.

- **Model:** `CLOUDFLARE_AI_MODEL`, by default `@cf/aisingapore/gemma-sea-lion-v4-27b-it`, which is trained for Southeast Asian languages. In tests on 2026-12-30 it read every Taglish message correctly and usually answered chats in 1 to 2 seconds.
- **Daily limit:** when the free allowance is used up, users are asked to come back tomorrow.
- **Checks:** replies are validated with the same schemas as Ollama's.

**Alternatives considered:**

- **Ollama on the live server:** the models do not fit in its memory.
- **A free Oracle Ampere server:** out of capacity on every try.
- **Ollama on the owner's computer through a tunnel:** the AI would stop whenever the computer is off.
- **Groq:** about 100 free requests a day for each model checked.
- **`gemma-4-26b-a4b-it` on Cloudflare:** costs about a third as much per message, but often searched for recipes when the user only named ingredients in Tagalog, and a few replies took 23 to 40 seconds.
- **`glm-4.7-flash` on Cloudflare:** also searched without being asked, and answered Tagalog in English.
- **Google Gemini:** its free use can help improve Google's products.

**Consequences:**

- Users' chat messages and recipe text are sent to Cloudflare, which says it does not train on them.
- The free allowance is 10,000 neurons a day for the whole site. On the free plan the AI stops at the limit instead of adding a charge.
- Cloudflare can change its models. Change `CLOUDFLARE_AI_MODEL` when one is removed.

## ADR 0024: Open recent chats in a drawer on phones

**Status:** Accepted  
**Date:** 2026-12-30

**Context:** On a phone, the 275px chat sidebar filled most of the screen and pushed the conversation and message box out of view.

**Decision:** Below 768px, hide the sidebar and show a bar with **Recent chats** and **New chat** above the conversation. Recent chats opens the same list in an Ant Design `Drawer`. The chat fills the space between the top bar and the bottom navigation, so the message box always stays visible.

**Alternatives considered:**

- **Stack the sidebar above the conversation:** a long list of chats would push the conversation down the page.
- **Hide recent chats on phones:** people could not reopen their saved chats.

**Consequences:**

- Opening a past chat takes one more tap on a phone.
- Wider screens keep the sidebar.

## ADR 0025: Put the TikTok link first when adding a recipe

**Status:** Accepted; its rejection of TikTok covers is superseded by ADR 0027  
**Date:** 2026-12-30

**Context:** My recipes showed an optional TikTok link above a large recipe text box. The user pasted only a link and was asked for a recipe description, because link imports were off and the page did not say so. The user asked for a page centered on pasting a TikTok link, and approved a clickable design before it was built.

**Decision:** The TikTok link is the main way to add a recipe.

- **One field and one button:** the text box opens only when the user asks for it, when a link cannot be read, or when there is text to try again.
- **Say why:** when a link cannot be read, the page gives the reason instead of asking for a description.
- **Video beside the work:** the video shows while the user waits and while they check the draft.
- **Missing amounts:** shown as empty fields and saved as "Not specified".

This changes only the page. The import rules and limits in ADR 0017 stay the same.

**Alternatives considered:**

- **Keep both fields and only fix the message:** the text box would still look required.
- **Show TikTok's cover image in the video panel:** it belongs to the creator, as ADR 0018 says.

**Consequences:**

- People who only paste text need one more tap.
- Canceling while a link is being read still uses that link import, and the page says so.

## ADR 0026: Keep uploaded recipe photos in Cloudflare R2

**Status:** Accepted  
**Date:** 2026-12-31

**Context:** ADR 0018 keeps uploaded photos in PostgreSQL. The user does not want photo files in the database and asked for storage that works consistently in production. The live site already uses Cloudflare.

**Decision:** Store uploaded photos as files in Cloudflare R2. PostgreSQL keeps only each file's name. This replaces only the storage part of ADR 0018.

- **Same behavior:** the upload window, photo addresses, JPEG and 2 MB checks, and review rules do not change. The frontend does not change.
- **Privacy:** the bucket is private. The backend checks who may see the recipe, then sends the photo from R2.
- **Replacing a photo:** save the new file first, then update the database, then delete the old file. A failed upload keeps the old photo.
- **Deleting:** removing a photo, switching to a photo link, or deleting a recipe also deletes the file. If that fails, the user's action still succeeds and the file name is logged.
- **When R2 fails:** an upload shows an error asking the user to try again. A photo that cannot be loaded shows "No photo available".
- **Settings:** `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`, only on the backend. Without them, uploads are off and say so; photo links still work.
- **Separate buckets:** one for the live site and one for development, each with a key that opens only that bucket.
- **Existing photos:** a command copies them to R2 and can safely run again. The old database column stays until the copies are checked, and is removed in a later release.

**Alternatives considered:**

- **Oracle Object Storage:** 20 GiB free, but photos and the server would depend on one provider.
- **The server's disk:** photos would be lost with the server unless backed up separately.
- **Cloudinary:** adds another company, and its resizing is not needed.
- **Let the browser open R2 directly:** faster, but private photos would need temporary addresses.

**Consequences:**

- The database and its backups stay small, but no longer include photos. Photos need their own backup.
- 10 GB is free each month, about 5,000 photos at the 2 MB limit. Going over it is charged.
- Photos still pass through the server, so very high traffic would need another design.
- Photo links can still disappear, and TikTok recipes still have no photo until the owner adds one.
- There is no way to delete an account in the app yet. When one is added, it must also delete the account's photo files.

## ADR 0027: Use the TikTok cover as the recipe photo

**Status:** Accepted  
**Date:** 2026-12-31

**Context:** TikTok recipes have no photo until the owner opens the saved recipe and adds one. The user wants the TikTok cover added automatically, a way to change it on the Add recipe page, and the cover kept, with credit, when the recipe is published. TikTok's embed service returned no cover for two test videos. Supadata returns one in the reply the app already pays for; a test with one public video returned a 120 KB JPEG whose address lasted about two days.

**Decision:** A recipe imported from a TikTok link starts with that video's cover as its photo. This replaces the rejection of TikTok covers in ADR 0018 and ADR 0025.

- **Before saving:** "Check your recipe" shows the cover with **Change photo** and **Remove**. Changing it offers the same photo link and upload as the recipe page. Recipes from pasted text start without a photo and get **Add photo**.
- **Keeping it:** the import saves the cover's address with the import record. When the recipe is saved, the server copies the picture to R2. Nothing is copied if the user changed or removed it.
- **Opening the address safely:** the browser sends only the import's ID, and the import must belong to the user. The server opens only `https` addresses on TikTok's image servers, follows no redirects, stops after a few seconds, and accepts only JPEG, PNG, or WebP pictures of up to 2 MB. It still never opens a photo link that a user pastes.
- **Credit:** while the photo is the TikTok cover, the recipe page shows "Photo: @creator on TikTok" with a link to the video. Changing the photo removes the credit.
- **Publishing:** the permission check before submitting also mentions the cover. Moderators see the photo and credit.
- **When it fails:** the recipe is still saved, and the page asks the user to add a photo.
- **Existing recipes:** they do not change.

**Alternatives considered:**

- **The browser copies the cover:** works only if TikTok lets other websites read its pictures.
- **Save only the cover's address:** the photo could disappear later.
- **Show the cover only on private recipes:** safer for the creator's rights, but the user chose to publish it with credit.

**Accepted risk:** the cover belongs to the creator, and credit is not permission. The owner can remove it and an admin can unpublish the recipe if the creator asks. Review this together with ADR 0017 before any public launch.

**Consequences:**

- Covers cost no extra Supadata credits, but use R2 storage.
- A cover's address may expire if the user waits too long before saving. The recipe is then saved without a photo.
- Covers stop appearing if Supadata stops returning them.

## ADR 0028: Use Cloudflare Workers AI everywhere and remove Ollama

**Status:** Accepted  
**Date:** 2026-12-31

**Context:** The live site used Cloudflare Workers AI while development used Ollama, so chat and recipe drafts behaved differently in each. The user asked for development to match the live site and for Ollama to be removed.

**Decision:** Cloudflare Workers AI is the only AI provider. The Ollama client, its settings, and `AI_PROVIDER` are removed. The model and the checks from ADR 0023 stay the same.

This also replaces the model choice in ADR 0017: captions and speech use the same Cloudflare model, and speech still gets more time.

**Alternatives considered:**

- **Keep Ollama as an option:** works offline and without a daily limit, but every AI change must be tested on two providers. In tests on 2026-12-30, its recipe drafts took 42 to 122 seconds and were less accurate, while Cloudflare's took 3 to 4 seconds.

**Consequences:**

- Development needs an internet connection, a Cloudflare account, and an API token.
- Development and the live site share the free daily limit when they use the same account. A separate account avoids this.
- Text used in development is sent to Cloudflare.

## ADR 0029: Label community recipes and show video tutorials

**Status:** Accepted; its rule that nothing loads from YouTube before play is superseded by ADR 0031  
**Date:** 2026-12-31

**Context:** TheMealDB and community recipes carry the same grey label, so community recipes do not stand out. TikTok recipes play their video on the recipe page, but nothing on a card says so. TheMealDB gives a YouTube link for many recipes (304 of 429 in a sample on 2026-12-31), and the app drops it.

**Decision:**

- A community recipe's card shows a green **Community** tag with an icon. A TheMealDB card shows no source tag; the recipe page keeps "Source: TheMealDB".
- Any recipe with a video tutorial shows a grey **Video** tag with a play icon, whatever its source.
- The recipe page plays TheMealDB's YouTube video the same way as a TikTok: nothing loads until the user presses play, and a "View on YouTube" link stays below it. A wide video sits above the ingredients and steps.
- The backend passes on the link only when it is a YouTube video address. The player uses YouTube's privacy-enhanced address.

**Alternatives considered:**

- **Keep a quiet TheMealDB label on cards:** keeps every title lined up and credits the source on the card, but the user preferred labeling only what stands out.
- **Put the label on the photo:** most noticeable, but covers the food and crowds the heart button.
- **Search YouTube for every recipe:** covers more recipes, but needs an API key with a daily limit and may return a video of a different recipe.

**Consequences:**

- No database migration, API key, or cost is needed.
- Cards with neither tag have a title that sits higher than its neighbors.
- Recipes saved before this change show their video only after they are saved again.
- Videos belong to YouTube creators and can be removed at any time; the app does not check them.

## ADR 0030: Sort Explore recipes by most saved

**Status:** Accepted  
**Date:** 2026-12-31

**Context:** Explore recipes was always in A to Z order. Each card shows how many people saved the recipe, so the order looked like it followed the saves when it did not.

**Decision:** Add a **Sort by** menu to Explore recipes with **Most saved**, the default, and **A to Z**. Recipes with the same number of saves stay in A to Z order. The backend sorts the whole filtered list before splitting it into pages.

**Alternatives considered:**

- **Keep only A to Z:** the user wanted the most-saved recipes first.
- **Sort in the browser:** would order only the 12 recipes on the current page.
- **Add a Newest option:** would help new community recipes get noticed; left for later.

**Consequences:**

- No database migration is needed; the order uses the public save counts from ADR 0015.
- Popular recipes stay at the top and may collect even more saves, so new community recipes are harder to find.
- Chat results are still ranked by ingredients first (ADR 0005).

## ADR 0031: Show the YouTube thumbnail before the video plays

**Status:** Accepted  
**Date:** 2026-12-31

**Context:** The YouTube video now fills the width of the recipe page. Before it plays, the plain green panel is a large empty block that pushes the ingredients and steps down and shows nothing about the video.

**Decision:** Show the video's own YouTube thumbnail with a round play button. The app tries the large thumbnail, then the smaller one. When YouTube has neither, a small message says the video is no longer available. When the request itself fails, the green panel with its Play button shows instead, because the video may still work. The player itself still loads only after the user presses play.

TikTok videos get the same play button over the recipe's photo, which is the video's cover unless the owner chose another one (ADR 0027). Nothing extra is requested from TikTok on the recipe page.

**Alternatives considered:**

- **Short green bar that opens:** contacts YouTube only after play and keeps the steps close, but the page jumps when the video opens.
- **Recipe photo:** contacts no new site, but the same photo is already at the top of the page.
- **Keep the green panel:** takes the most space and tells the user the least.

**Consequences:**

- Google sees a visitor's IP address when a recipe with a video opens. The thumbnail request does not send the page's address.
- On 2026-12-31, 442 of 581 videos had the large thumbnail and 113 only the smaller one, which looks softer on a computer.
- The other 26 had no thumbnail, and YouTube reported all of them as removed or private. They show the message, but their cards keep the **Video** tag, because the app learns this only when the recipe opens.
- A TikTok recipe whose owner chose another photo shows that photo on the video, not a picture from the video.

## ADR 0032: Keep the shopping list working without data

**Status:** Accepted  
**Date:** 2026-12-31

**Context:** The user follows the shopping list in stores without mobile data and cannot cross items off, because every tap waits for the server. If the phone closes or refreshes the page, the list cannot be opened at all.

**Decision:** Keep the app and the signed-in user's shopping list on the device. Crossing off, adding, removing, and clearing work at once. Each change is saved on the device and sent when the app is open and has data.

- **Opening without data:** a service worker (`Frontend/public/service-worker.js`) keeps the app's own files and fonts on the device, so `/Shopping-List` opens offline. It runs only in the built app, not in development, and never keeps API replies. With a weak signal, the saved app opens after 3 seconds. The list and the user it belongs to are saved separately.
- **What the user sees:** a short line above the list says how many changes are waiting, and disappears once they are sent. Taps no longer show an error when there is no connection.
- **New items:** the device creates the item's ID, and the server ignores an ID it already has. Sending an item twice cannot create a duplicate. The server never changes an item that belongs to another user.
- **Changes on two devices:** only the user's own changes are sent, so items added on another device stay. If both devices change the same item, the change sent last wins. A change to an item that was removed elsewhere is dropped.
- **Clear all:** removes only the items shown on this device, not ones added elsewhere in the meantime.
- **Same name:** today's rule stays. An item whose name is already on the list in the account is not added again.
- **Sign-in:** having no connection no longer looks like being signed out. If the sign-in has expired, the waiting changes are kept until the same user signs in again.
- **Signing out:** removes the list from the device. If changes are still waiting, the app warns first that they will be lost.
- **Home Screen:** a web app manifest lets phones add the app to the Home Screen.
- **Not included:** chat, recipes, and saved recipes still need data. Changes are not sent while the app is closed.

**Alternatives considered:**

- **Send the whole list later:** simplest, but it would delete items added on another device.
- **Make a phone app:** has the most dependable storage, but needs app stores and a second version, and still needs one of the other two ways to send changes.
- **Only crossing off without data:** smaller, but adding an item in the store would still fail.

**Consequences:**

- The user must open the app once with data, signed in, before going out.
- On an iPhone, Safari may delete the saved copy after about a week without use, unless the app is added to the Home Screen.
- Anyone who can open the browser on the device can see the saved list until the user signs out.
- After an update, a device may show the previous version of the app once before it loads the new one.

## ADR 0033: Add an illustrated cooking mode

**Status:** Accepted  
**Date:** 2027-01-01

**Context:** Recipe steps are a plain list of small text, which is hard to follow while cooking. The user wants one large step at a time, a screen that stays awake, timers, and a drawing that says what to do, such as "Put garlic now". The user also wants it for TikTok recipes, does not want pictures taken from the video, and worries that some ingredients will have no drawing.

In a rough check of 792 TheMealDB recipes with 946 ingredient names, 33 drawings shared by similar ingredients covered 96.5% of all ingredient uses. Drawing the 100 most common names one by one covered 67%. TheMealDB has few Filipino recipes, so this does not show how well Filipino cooking is covered.

**Decision:** Add a full-screen cooking mode to the recipe page, for every recipe source and also for guests. Every ingredient gets a drawing: its own, one shared with similar ingredients, or a plain bowl. Its real name always shows below.

The user approved this record on 2027-01-01. A few details changed while building it and are described here as built.

**Goals**

- A cook can follow the recipe from across the kitchen and change steps with one tap.
- No ingredient leaves an empty space, in English, Tagalog, or a mix of both.
- The name and amount always come from the recipe. A drawing never replaces them.

**Must not happen**

- A drawing of a different ingredient, such as a chicken for chicken stock. When unsure, show the bowl.
- A guessed amount, time, or ingredient.

**Not included:** photos of ingredients, AI-made pictures, frames from videos, jumping to a moment in a video, voice control, changing the servings, and opening recipes without data.

**Opening and closing**

- A **Start cooking** button sits below the recipe's title and details. It is hidden when a recipe has no steps.
- Cooking mode covers the whole screen, including the navigation. The X and the phone's Back both return to the recipe page. Opening it adds one history entry that keeps the address and its current state, so closing the recipe still returns to My recipes when it was opened there. An entry left over after a refresh is ignored.
- The step and the timers are kept until the user leaves the recipe page. The button then says **Continue cooking**. A refresh loses them, as it already loses the open recipe.

**Each step, from top to bottom**

1. X, recipe title, "Step 4 of 8", and a progress bar. "Screen stays on" shows only while the browser really keeps it on.
2. The drawing: a pot, pan, or other cookware, with up to three ingredients above it.
3. A label: **Put in now** when the step says to add something, **You will need** when it only names an ingredient, and **Do this now** when it names none.
4. Every ingredient found in the step, with its amount.
5. The step's full text, large. Long text scrolls while the buttons stay in place.
6. Timers, then **Back** and **Next step**. The last step says **Finish** and opens a short "Time to eat" screen.

- **Amounts:** they belong to the whole recipe. Add "in total" when more than one step uses the ingredient. Show "Amount not listed" when it is empty, "Not specified", or "Not listed", and never add "in total" to it.
- **Video:** a **Watch the TikTok** button opens the existing player over the step. Closing it returns to the same step. YouTube tutorials get the same button, named **Watch the video**.

**Finding the ingredients in a step**

- Code compares the step only with the recipe's own ingredients. Longer names are matched first, so "chicken stock" does not also find "chicken".
- Part of a name may match when only one ingredient has that word: "penne" finds "Penne rigate". It may not match when the missing word changes the ingredient: "chicken" does not find "Chicken stock", and "butter" does not find "Peanut butter". In Tagalog, the food comes before "ng", so "manok" does not find "Sabaw ng manok". Names like these are left out first, so "chicken" still finds "Chicken thighs" in a recipe that also has stock. The frontend needs its own list of such words, because `productWords` in the backend has no butter, milk, or beans.
- A step and an ingredient in different languages do not match: "bawang" in a step does not find "Garlic". The step then shows cookware and its text.
- "Ilagay lahat" and other steps that name no ingredient show cookware and the text only.

**Choosing a drawing**

One fixed list of drawing keys is used everywhere. When a recipe is shown, the first answer wins:

1. The key saved with the recipe's ingredient.
2. Word rules on the name, in English only, such as "vinegar" meaning a bottle. Foods that could be several things, such as a sinigang mix, get no rule.
3. The bowl.

- **Tagalog names:** the user chose to keep Tagalog food words out of the rules, so the "never hardcode translations" rule in `AGENTS.md` stays as it is. A Tagalog name gets its drawing from the AI during import or from the owner while checking the draft. Otherwise, it shows the bowl.
- **TikTok and pasted recipes:** the AI that writes the draft also returns each ingredient's English name, or an empty one when unsure. The word rules try the real name first and the English name only where they find nothing. The English name is never shown or saved, and a missing one never rejects the draft. Recipes read without AI use only the real name. The first version asked the AI for a drawing key instead, but it chose a potato for "baboy" (pork) and an egg for "talong" (eggplant).
- **Checking the draft:** each ingredient shows its drawing as a small button, which opens the list so the owner can change it. Editing the name runs the rules again and drops the AI's English name, but keeps a choice the owner made.
- **Saved data:** a nullable `drawing` column on `community_recipe_ingredients` stores the final key. A bowl the owner chose is saved as `bowl`; an ingredient nobody could place is saved empty, so better rules can still find it later. TheMealDB recipes, older recipes, and older saved copies and chats use the rules.

**First drawings**

| Kind | Drawings |
|---|---|
| Own | garlic, onion, spring onion, tomato, ginger, chilli, bell pepper, potato, carrot, egg, mushroom, lemon or lime, calamansi, ampalaya, coconut milk, banana leaf, butter, cheese, salt, black pepper, sugar |
| Shared | leafy greens, herbs, other vegetables, root vegetables, squash, fruit, beans and nuts, rice and grains, noodles and pasta, bread and dough, chicken and poultry, meat, fish, shellfish, sauce bottle, oil bottle, paste jar (also bagoong), spice jar, flour bag, milk and cream, water and stock |
| Anything else | plain bowl |
| Cookware and actions | pot, pan, oven tray, chopping board, mixing bowl, plate; boil, fry, bake, chop, mix, serve |

- Cookware stays from step to step until a step names another, so garlic added after "heat the pan" still goes into the pan. Mixing keeps the current cookware too.
- Action words in the step choose the cookware and action, in English and Tagalog. These are cooking verbs, like the Tagalog ones `recipe-import.helpers.ts` already uses, not ingredient names. Without any, a plain pot shows.
- The drawings are SVG components in the app's own colors, like `CookingPotIllustration`. They move gently, and stay still when the device asks for less motion. Screen readers skip them.
- The look follows the mockup shown to the user on 2027-01-01. Each scene sits on the pale green circle that other illustrations use. On a phone, the step text is 25px and bold, labels are 16px, and the main buttons are 56px tall. On a laptop, the drawing is on the left and the text, 26px to 42px, on the right. Ingredient names sit in pale green tags, and running timers in a dark green bar. These values now live in `DESIGN.md`.

**Timers**

- Code finds times such as "5 minutes", "1 to 2 minutes", "25-30 mins", "1 1/2 hours", and "10 minuto". A range uses the shorter time, so the cook checks early. A step offers at most two timers.
- Nothing starts by itself. Several timers can run at once, stay visible on every step, and can be paused or removed. After cooking mode closes, they stay in a small bar on the recipe page, so a ringing timer can always be stopped.
- A timer counts from the clock, so it is still correct after the phone was locked. When it ends, it plays a sound, vibrates where supported, and says "time is up" until removed.
- It may not ring while the phone is locked or the app is closed. A small note under the timers says so.

**Keeping the screen on:** uses the browser's Screen Wake Lock. It is asked for again when the user returns to the app and released when cooking mode closes. Without support, everything else still works.

**Where the code goes**

- Frontend: a cooking mode component opened by `RecipeDetailPage`, drawing components, `cooking-step.helpers.ts` and `ingredient-drawing.helpers.ts`, and hooks for timers and the wake lock. `RecipeDetailPage` holds the step and timers. The word rules live only in the frontend.
- Backend: the migration, the import prompt with `englishName`, and the `drawing` field. It knows the list of keys only to check them.
- `drawing` must pass through every place that copies ingredients, or it is lost: saving a draft in `MyRecipesPage`, the community schema and repository with `toCommunityRecipe`, the published list in `recipe.repository.ts`, `toCommunitySourceRecipe`, `toExternalChatRecipe`, `mapAiRecipe` in `App.tsx`, and `savedRecipeSnapshotSchema`.
- Give drafts their own ingredient schema. Recipe suggestions share the current one and must not change.
- `DESIGN.md` gets a feature row and the drawing rules, and `AGENTS.md` the new column, in the same change as the code.

**Done when**

- Tests cover names that look alike: chicken and chicken stock, egg and eggplant, butter, peanut butter and butter beans, milk and coconut milk, pepper and bell pepper, beef and ground beef. They also cover the time formats above and steps without an ingredient. The frontend has no tests yet, so a test script uses `node:test`, as the backend does.
- A long TikTok text with 20 ingredients and 12 steps still gives a complete draft within the AI's reply limit.
- Ten common Filipino dishes, including adobo, sinigang, kare-kare, pinakbet, and laing, are imported as Tagalog or Taglish text and checked by hand. No ingredient has a wrong drawing, and at least 9 in 10 have something other than the bowl. Missing drawings are added before release.
- It fits a 320px screen, a phone on its side, and a laptop, with a long step and three timers.
- It works for a TheMealDB, community, TikTok, chat, and saved recipe, signed in and as a guest.

**Alternatives considered:**

- **Tagalog food words in the drawing rules:** would give older Filipino recipes better drawings, but needs an exception to the rule against hardcoded translations. The user chose English only.
- **One drawing for every ingredient:** the best match, but hundreds of drawings, and every new ingredient would wait for one.
- **TheMealDB's ingredient pictures:** 294 of 300 checked had one, but they are photos, and the user prefers drawings. Calamansi, kangkong, ampalaya, and malunggay are not in its list.
- **AI-made pictures:** could draw anything in one style, but may show the wrong food, and each picture needs checking.
- **Pictures from the TikTok video:** the project does not download TikTok videos, and the user does not want them.
- **Look up every private recipe's words in Wiktionary:** would send words from private recipes outside the app and widen ADR 0019.
- **Read the saved translations for older Tagalog recipes:** needs a new public endpoint, but the table holds only words from published recipes that came up in a search, so it would often find nothing.

**Consequences:**

- There are 43 ingredient drawings, counting the bowl. Adding one later needs a drawing, a key, and a rule, but no migration.
- Recipes saved before this feature have no saved drawings, so their Tagalog ingredients mostly show the bowl with the name.
- Similar ingredients look the same, so the cook must read the name to tell patis from toyo.
- In a check of ten Filipino dishes and a 20-ingredient one on 2027-01-01, 111 of 118 ingredients (94%) had something other than the bowl, and none of the drawings was wrong. Banana blossom, annatto, liver, lumpia wrapper, sinigang mix, and one of the siling labuyo show the bowl.
- Word rules, or a wrong English name from the AI, can still choose a wrong drawing. The owner can fix it only while checking the draft, because saved recipes cannot be edited yet.
- The AI's draft gets slightly longer, which uses a little more of the daily limit.

## ADR 0034: Show the video for each step, with action animations as the fallback

**Status:** Accepted (stages 1 and 2 built; stage 3 built, except **Suggest times** for imports that used only the caption)  
**Date:** 2027-01-01

**Context:** Cooking mode (ADR 0033) shows food floating above a pot. The user said they cannot picture the action from it, and suggested splitting the video by step. After seeing a mockup, the user chose: show the video first, and use the action animations only when there is no video.

What was tested on 2027-01-01, in a throwaway page:

- **YouTube works.** With a TheMealDB tutorial, a jump took 0.1 to 0.9 seconds, landed within 0.3 seconds of the time asked for, and stopped within 0.1 seconds of the end.
- **TikTok did not play.** Its player answered `TOO_MANY_REQUESTS` in the test browser, and the same blocked screen appeared in the user's own browser. TikTok says it may limit a player by website address and that access returns by itself. Whether the live site is affected is unknown.

**Decision:** Each step shows the first of these that is available:

1. **The video clip**, when the step has a marked start time and the video plays.
2. **The action animation**, when the app recognizes what the step asks the cook to do.
3. **The ingredient drawing above the cookware**, as today, for any other step.

This replaces the "jumping to a moment in a video" exclusion and the action drawings of ADR 0033. Everything else there stays, including timers, labels, ingredient names, and amounts.

**Goals**

- A cook can see the action at a glance, from across the kitchen.
- Every step works without a video, because most recipes have no marked times and TikTok may block its player.
- The video is always the creator's own, in the official player. Nothing is downloaded, cut, or copied.

**Must not happen**

- A clip that plays from a time nobody checked. The app may suggest a time, but only a person can save it.
- An animation that shows a different food from the recipe, such as an onion while the step says to slice a carrot.
- A black "Watch this video on TikTok" screen in place of a step.

**Not included:** saving suggested times without a check, LottieFiles or Rive animations, videos uploaded to this app, and a video search.

**Build order**

Each stage is useful by itself and is released separately.

| Stage | What is added | Condition |
|---|---|---|
| 1 | Eight action animations and the blocked-video message | None |
| 2 | Clips for TheMealDB's YouTube tutorials, with times marked by an admin | After stage 1, and only if an admin will mark recipes |
| 3 | Clips for TikTok recipes, with times suggested from the speech and checked by the recipe's owner | Only after a TikTok plays on the live site, over mobile data and Wi-Fi |

Community recipes can only link to TikTok today, so their owners get nothing to mark until stage 3.

### Stage 1: animations and the blocked-video message

**The eight actions**

| Action | What moves | Example words |
|---|---|---|
| Add *(new)* | A hand drops the step's ingredients into the cookware | add, pour, put, ilagay, ibuhos |
| Season *(new)* | A hand shakes a seasoning over the cookware | season, sprinkle, timplahan, budburan |
| Chop | A hand and knife cut on a board | chop, slice, hiwain, tadtarin |
| Fry | A hand shakes a pan over a flame | fry, saute, iprito, igisa |
| Boil | Water bubbles in a see-through pot over a flame | boil, simmer, pakuluan |
| Mix | A hand stirs | mix, whisk, haluin, ihalo |
| Bake | Food heats in an oven | bake, roast, ihurno |
| Serve | A ladle fills a plate | serve, ihain |

- **Choosing the action:** the first action word in the step wins, as today. "Add the garlic and fry for a minute" shows Add. Words are still cooking verbs only, in English and Tagalog, never Tagalog food names.
- **When Add does not count:** words such as "put", "place", and "pour" count only when one of the recipe's ingredients, or a word for everything such as "all" or "lahat", follows before the next action word. So "put the pan on the heat and fry the garlic" shows Fry, and "put the lid on" and "pour off the water" do not show a hand adding food.
- **The right food:** an animation shows only the ingredients named between its own action word and the next one, up to three, using the existing 43 drawings. "Slice the carrot and add it to the onion" puts only the carrot on the board. When none is named there, it shows plain food shapes, never a recognizable food. The name tags below still list every ingredient in the step.
- **Season:** the hand holds the first named ingredient whose drawing is a seasoning: salt, pepper, sugar, a spice jar, or a sauce bottle. Otherwise, it holds a plain shaker. Other food named in the step, such as the chicken in "season the chicken with salt", is not drawn.
- **The right cookware:** Add, Season, and Mix use the cookware that the food is already in. The other actions have their own.
- **Look:** the style of the mockup the user approved, "Cooking mode with step-by-step video" (https://claude.ai/artifact/EnvLzgYapybb3NeQuZKr46, private to the user), in the app's colors, on the pale green circle. Its six drawings are the starting point. Its onion, chicken, and other fixed foods are replaced as described above. Drawings stay SVG components, hidden from screen readers.
- **Motion:** each action repeats slowly. When the device asks for less motion, the drawing stays still and a **Play animation** button runs it for about 6 seconds. *(proposed)* The user's own computer has this setting on, so without the button nothing would move for them.

**When TikTok blocks the video**

- The app listens to the messages of TikTok's player, and accepts them only from `https://www.tiktok.com`. An error, or no answer within 8 seconds *(proposed)*, counts as blocked.
- The player is replaced by "TikTok isn't playing this video here right now." with a **Try again** button and the existing link to TikTok. It never retries by itself, because more requests could extend the limit.
- This applies everywhere `TikTokPlayer` is used: the recipe page, cooking mode, and Add recipe.

**Stage 1 as built, 2027-01-01**

- "Cook" and "heat" are followed too, because recipes use them more than "fry" or "boil". The cookware decides what they show: a pan fries, a tray bakes, and a pot boils, or fries when the step says "until golden" or "brown". Heating a pan or pot with no food named shows it empty.
- Bottles, jars, and bags are drawn only while they are added or used to season. They are never chopped or tossed in a pan.
- **The 8 in 10 check was not met.** In 19 recipes read by hand (nine Filipino, which is all the local app had, and ten others), 199 of 299 steps (67%) got an action: 106 of 138 (77%) in the Filipino ones and 93 of 161 (58%) in the others. Most of the rest have no matching action, such as "Set aside", "Drain", "Leave in the fridge", or a writer's comments, and show their ingredients above the cookware. The user accepted this result for stage 1.
- Wrong foods and actions found while reading were fixed and the common ones added to the tests. Long sentences that describe several things can still show a less useful action.
- The blocked message was checked with a real blocked TikTok. A TikTok that plays could not be checked, because the player was blocked on this computer.
- Corrected after release: an iPhone in Low Power Mode showed the blocked message on the live site. When the browser refuses autoplay, TikTok reports `AUTOPLAY_ERROR`, and the app wrongly counted it as blocked. It now keeps the player, and one press plays the video. On the same day, TikTok played on the live site from a computer but still refused `localhost`.

### Stage 2: step times and clips

**Who marks the times**

- **Stage 2, TheMealDB recipes:** an admin, because they have no owner in the app.
- **Stage 3, community and private recipes:** the recipe's owner.
- Marking is always optional. It can be done for some steps only, and changed later.

**Marking**

- A **Mark video steps** button shows on the recipe page to the person who may mark, when the recipe has a playable video.
- It opens a full-screen page with the video, the current time, **Play**, **Back 5 seconds**, and a large **Step 3 starts here** button. Below is the list of steps with their times, each of which can be cleared. **Save** stores them all at once.
- In stage 3, saving times does not send a published recipe back for review, because it changes only numbers. *(proposed)*

**Cooking with clips**

- The video loads only after the cook presses play once, as today. Until then, a marked step shows its animation with a **Play this step** button. *(proposed)* After that, every marked step plays by itself when it opens.
- One player stays loaded while steps change, so moving between steps does not load the video again.
- A clip ends at the next marked time in the video, in video order rather than step order, or at the end of the video. It then pauses. **Replay** and **Repeat** are beside it.
- A step without a time shows its animation and pauses the video. The existing **Watch the video** button still opens the whole video.
- If the video fails, the step shows its animation with the blocked-video message. The timers and steps never depend on the video.
- On a phone, a portrait video sits on the left with its buttons on the right, and a wide video fills the width. A video is never smaller than 200 by 200 pixels, which YouTube requires. The clip and the step text scroll together, while the timers and the **Back** and **Next step** buttons stay in place. On a phone on its side, the clip is on the left and the text on the right. When less than 200 pixels of height is left for the clip, the step shows its animation, and **Watch the video** still opens the whole video.

**Saved data**

- Stage 2: a new `tutorial_step_times` table with the meal's ID, the video's ID, the step's position and text, and the start time.
- Stage 3: a nullable `video_start_seconds` on `community_recipe_steps`, so deleting a recipe or account deletes its times.
- Both change through Knex migrations. Times are in tenths of a second, from 0 to 3 hours. *(proposed)*
- The browser uses a time only when the video's ID and the step's exact text match the recipe on screen. Saved recipes and old chats are copies and can differ from the current recipe, so comparing the number of steps would not be enough.

**API**

- `GET /api/v1/recipes/:recipeId/step-times` returns the video's ID and, for each marked step, its text and start time. The recipe page asks for it when it opens, so saved recipes and recipes in old chats get times too. In stage 3, a private recipe answers `404` to everyone but its owner and admins.
- Stage 2: `PUT /api/v1/moderation/tutorials/:mealId/step-times` is for admins.
- Stage 3: `PUT /api/v1/community/recipes/:recipeId/step-times` is for the owner. Anyone else gets `404`.

**Stage 2 as built, 2027-01-01**

- Saving checks the video and every step's text against TheMealDB's current recipe. When they differ, it answers `409` and nothing changes.
- A time is used only when the step's place in the recipe matches too, because some recipes repeat a step such as "Set aside".
- In the marking page, pressing a marked step plays the video from its time, so it can be checked. Leaving with unsaved times asks first.
- When YouTube fails, the message shows under the animation with **Try again**.
- Tested with one tutorial on a computer: clips stopped within 0.1 seconds of the next mark. The check on a real phone is still to be done.

### Stage 3: TikTok clips

Uses the same marking page and clip rules, with the recipe's owner marking the times. TikTok's player accepts a jump to a second and reports the current time, but has no end time, so the app pauses it. If TikTok does not play on the live site, this stage waits, and TikTok recipes keep the animations.

**Stage 3 as built, 2027-01-02: marking and clips, without suggested times**

- The user chose to start before the iPhone check, because TikTok played on the live site from a computer: 17 of 17 jumps in five videos worked and landed within 0.25 seconds. A real phone, on Wi-Fi and mobile data, must still be checked before release.
- The owner can mark a private, waiting, or published recipe. Saving answers `409` when the video or a step's text changed, and never sends the recipe back for review. Admins can read the times but not change them.
- TikTok's player ignores every command unless it starts with autoplay, so the video starts by itself, without sound, when the marking page opens or the cook presses **Play this step**. The sound button is TikTok's own.
- When the browser refuses autoplay, as an iPhone in Low Power Mode does, "Press the video to play it." shows beside the video. In a test browser, one press was enough and the next step played by itself.
- TikTok covers a paused video with other videos, so the step's animation covers it when a clip ends. **Replay** plays the clip again.
- Tested with one real TikTok in a test browser that used the live site's address, because TikTok refuses `localhost`: clips started at the marked time and stopped within 0.4 seconds of the next one.

**Suggested times as built, 2027-01-02**

- The user proposed that the app fills in the times during the import, because it already writes the steps then, and the creator only reviews them.
- The import asks Supadata for the speech as lines with their times. A real import confirmed that this works. The lines go to the browser and back to the draft request, and are never stored.
- After the draft is written, a second, short AI request picks the spoken line for each step. The time always comes from Supadata, never from AI. It took about 1 second, and when it fails or takes more than 15 seconds, the draft simply has no times.
- This replaces the code matching in the plan below. With steps newly written from the same five videos, 31 of 39 clear steps (79%) were within 3 seconds of the real moment.
- **Check your recipe** says how many steps have a time, with **Check step times**. Each time is labeled "Suggested" until the creator plays or changes it. Only times saved there are stored, right after the recipe. If storing them fails, the recipe is still saved and a warning says so.
- Editing the imported text drops the spoken lines, because they may no longer match it.
- Not built: **Suggest times** for an import that used only the caption. Its creator marks the steps by hand on the recipe page.

**Test and original plan for suggested times**

The check below was done on 2027-01-02 with five TikToks. When AI picked the spoken line for each step and Supadata gave that line's time, 31 of 41 steps (76%) were within 3 seconds of the real moment. Matching words in code reached 13 of 41 (32%). Six more steps were left out because the video does not show clearly when they start. The AI method is therefore preferred over the code matching described below: AI would pick only the line, never the time, and the owner still checks every time.

The user expected Supadata to mark the times. They chose that the app suggests them and the owner checks them.

- When an import already reads the speech, the app also asks Supadata for the time of each spoken line. Its documentation lists these times at no extra credit; this has not been tried here.
- Code, not AI, compares each line with the recipe's steps, using the cooking verbs in both languages and the recipe's ingredient names. A step stays empty when no line fits, or when two fit equally well.
- After the import, **Check your recipe** offers **Check step times**, which opens the marking page with the suggestions filled in and labeled "Suggested". The owner can play, change, or clear each one. Suggestions that are not saved there are dropped.
- When the caption was enough, the speech was never read. The marking page then offers **Suggest times**, which says how many credits it uses: 2 for each started minute. It counts toward the owner's 5 imports a month and keeps the 3-minute limit. *(proposed)*
- Videos with only music get no suggestions, and the owner marks them by hand.
- The spoken lines are never stored, as `AGENTS.md` requires. Only the times the owner saves are kept.
- **Before building this:** read the speech of five real cooking TikToks and compare the suggestions with the real moments. If fewer than half are within 3 seconds, leave suggestions out and keep marking by hand. *(proposed)*

**Checks before each release**

- Stage 1: the steps of ten Filipino and ten TheMealDB recipes are read by hand. No animation may show the wrong action or a wrong food, and at least 8 in 10 steps must get an action. *(proposed)*
- Stage 1: a blocked TikTok shows the message, and the steps still work.
- Stage 2: clips start and stop within half a second of the marked times on a real phone.
- All stages: 320px wide, a phone on its side, a laptop, and a device that asks for less motion.

**Alternatives considered:**

- **Animations only:** simplest and never blocked, but real hands show an action better than any drawing. The user prefers the video first.
- **Video only:** most recipes have no marked times, some have no video, and TikTok can block its player.
- **Saving times from the speech without a check:** needs no work from the owner, but does nothing for silent videos, and a creator may speak before or after doing the step, so some clips would show the wrong moment.
- **Marking by hand only:** the most accurate and free, but the user wants the app to do most of the work.
- **LottieFiles animations:** free ones may be used commercially, but no matching set was found, and they could not show the recipe's own ingredients.
- **Downloading and cutting the video:** not allowed by the project's rules, and the video belongs to its creator.

**Consequences:**

- Steps show an action instead of floating food, for every recipe and without new data.
- Recipes get clips only as people mark or check them. Suggestions share the 100 monthly Supadata credits with link imports. TheMealDB clips depend on an admin's time.
- Eight animations must be drawn with room for any ingredient, which is the largest part of stage 1.
- YouTube's player script loads from YouTube when a clip is played.
- A TikTok or YouTube outage never stops someone from cooking.

## ADR 0035: Cooking animations always play and repeat

**Status:** Accepted  
**Date:** 2027-01-01

**Context:** ADR 0034 kept the drawings still when the device asks for less motion, with a **Play animation** button. The user's own computer has that setting on, so they saw a still drawing and a button on every step. They asked for the animation to play and repeat by itself, without the button, and to stay light on a low-end PC.

**Decision:** The cooking mode animations play and repeat on every device, also when it asks for less motion. This replaces the **Motion** rule of ADR 0034. They pause while a video covers them and stop when cooking mode closes.

To keep them light, they only use CSS that moves, turns, stretches, or fades a part, never JavaScript or a property that redraws a shape. Measured on a development build in a browser without a graphics card and with its processor slowed 6 times, every animation ran at about 60 frames a second. Serve used 35% of the main thread until its moving dashed line was replaced by drops, and about 5% after.

**Alternatives considered:**

- **Keep the Play animation button:** respects the device's setting, but the user does not want to press it on every step.
- **A separate browser layer for the drawing:** measured, and it used more processor time.

**Consequences:**

- People who turn motion off because it makes them unwell still see these drawings move. The motion is small and stays in one place, but there is no way to stop it.
- Not measured on a real low-end PC.

## ADR 0036: Ask the user about ingredients the app does not know

**Status:** Accepted  
**Date:** 2027-01-02

**Context:** In a TikTok import, the speech-to-text wrote "safe pa na lang", most likely a misheard "same pan na lang". AI then listed "safe" as an ingredient, and nothing told the user that it was doubtful.

**Decision:** On "Check your recipe", a name that gets no drawing from the app's word rules, in its own words or in AI's English name, shows "Is this an ingredient? Remove it if not." below it. Nothing is removed by itself. The AI instructions also say that pans, tools, and words that are not food are never ingredients.

- The note goes away when the user types a new name or picks a drawing. It is not saved, and it does not stop the user from saving.
- A list without any English name was typed by the user and read without AI, so nothing in it is marked.
- The instructions alone are not enough: in six runs of the same video, AI still listed "safe" five times. The note marked it all five times.

**Alternatives considered:**

- **Remove unknown names automatically:** no work for the user, but it could silently delete real food the app does not know, such as puso ng saging or sinigang mix.
- **Stricter AI instructions only:** the smallest change, but AI still makes the mistake.

**Consequences:**

- Real ingredients without a drawing, such as tofu, chicken liver, and sinigang mix, are marked too. The user leaves them as they are.
- A misheard word that is also a real food is not marked.

## ADR 0037: Remember words that are not ingredients

**Status:** Accepted  
**Date:** 2027-01-02

**Context:** ADR 0036 asks the user about a name the app does not know, but forgets the answer, so a misheard word such as "safe" can come back in the next import. The user wants a marked word to stay out of later imports. They decided that the creator requests it first and only an admin can approve it.

**Decision:** The question on "Check your recipe" gets two buttons, **Yes** and **Not an ingredient**. The second one removes the word from the draft. The request goes to the admins when the creator presses **Save privately**. After an admin approves it, code removes that word from every later AI-written draft, for every user.

- **Creator:** **Yes** hides the question in this draft and sends nothing. The X only removes the row, because people also use it for real food they do not want. The word stays out of the creator's own later imports once the request is sent, before any approval. *(proposed)*
- **Saving never waits for an admin.** The recipe is saved without the word, and the creator can also submit it for review while the request is open. Until they save, **Undo** brings the word back. Discarding the draft sends nothing. *(Undo is proposed)*
- **Admin:** the Moderation page gets a **Words** tab with the word, how many users requested it, and two choices: **Not an ingredient** and **It is food**. An admin can change a decision later. *(proposed)*
- **It is food** also teaches the app: the word is kept in drafts and the question no longer shows for it. This covers real food without a drawing, such as pork cubes. *(proposed)*
- **Code, not AI, removes the words**, because AI still listed "safe" in five of six runs after it was told not to. Only the whole name counts, without capitals and accents, so "safe" does not remove "safe flour".
- **Only names that show the question can be requested**, so the page offers no such button for a food the app knows, such as garlic. The admin's approval is the real protection. *(proposed)*
- **Ingredients the user typed themselves are never removed**, including text that is read without AI.
- Requests need a signed-in user with a verified email and have a rate limit. One user counts once for each word. Only the word is stored, never the speech or the recipe. Deleting an account deletes its requests, but an admin's decision stays.
- If a request fails, the recipe is still saved without the word, and a message says the request was not sent.

**Left to the builder:** table and endpoint names, exact wording, and how the draft request reads the words. It follows the existing moderation, repository, and rate limit patterns.

**Checks before release:** the giniling video's words are drafted five times with "safe" approved, and it never appears. A second user still sees it before approval. A user who is not an admin gets `403` when deciding. A word the user typed stays.

**As built, 2027-01-02:** `ingredient_words` keeps each word and its decision, and `ingredient_word_requests` keeps who asked. The draft request reads them after AI answers. AI lists "safe" only in some runs, so the removal was also checked with "giniling", which it listed every time: after approval it was missing from all five drafts, and other users still had it before approval.

**Alternatives considered:**

- **Only for the user who marked it:** needs no review, but every user has to mark the same word.
- **For everyone right away:** the fastest, but one wrong press on "tokwa" would remove tofu from everyone's imports.
- **Telling AI the list of words:** AI does not reliably follow it, and every request would get longer.

**Consequences:**

- A new misheard word still has to be marked once, and other users see it until an admin decides.
- Admins get one more list to review.
