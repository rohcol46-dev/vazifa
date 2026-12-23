# Publish Vazifa for free

Vazifa is a set of plain files, so it needs no paid server. Students' answers stay in their own browsers and never reach you.

| Where | What goes there | Cost |
|---|---|---|
| [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) | The app, with last dates updated every day | Free for a public repository |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/direct-upload/) | The app, updated by hand | Free plan |
| [Microsoft Edge Add-ons](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account) | The form filler | Free |
| [Chrome Web Store](https://developer.chrome.com/docs/webstore/register) | The form filler | US$5 once |

Phones need no app store. On Android, open the site in Chrome and choose "Install app". On an iPhone, open it in Safari and choose Share, then "Add to Home Screen".

## Change the live app

This copy is live at https://rohcol46-dev.github.io/vazifa/. Get the newest files before you change anything, because the daily job saves new dates in the repository too:

```powershell
git pull
```

Make your change, then upload it:

```powershell
git commit -am "What you changed"
```

```powershell
git push
```

GitHub tests every change and publishes it by itself. If a test fails, the old version stays up.

## Publish another copy on GitHub Pages

You get an address like `https://your-name.github.io/vazifa/`. Run the commands in this folder, in PowerShell.

**1. Keep your email address private.** Everything in a public repository can be read by anyone, including the email address on each change. In GitHub, open Settings, then Emails, and tick "Keep my email addresses private". GitHub shows you an address ending in `users.noreply.github.com`. Use that one here:

```powershell
git init -b main
```

```powershell
git config user.name "the name people may see"
```

```powershell
git config user.email "the address GitHub showed you"
```

```powershell
git add -A
```

```powershell
git commit -m "Vazifa 1.0"
```

**2. Make the public repository and turn Pages on.** These use GitHub's own tool, `gh`, and the account it is signed in to:

```powershell
gh repo create vazifa --public --source . --remote origin
```

```powershell
gh api 'repos/{owner}/{repo}/pages' -X POST -f build_type=workflow
```

**3. Upload it.** The Actions tab shows how far it is. When it has finished, the address is under Settings, then Pages.

```powershell
git push -u origin main
```

Without `gh`, make an empty repository on GitHub and upload to it. The first run stops with an error, because Pages is still off. Open Settings, then Pages, and under "Build and deployment" set Source to "GitHub Actions". Then open the Actions tab, choose "Publish Vazifa" and press "Run workflow".

### What happens every day

At about 7:10 in the morning in India, GitHub reads two lists on the National Scholarship Portal: the central schemes, and the last dates that states have set for theirs. Then it runs the tests and publishes the new dates. Rules and amounts are never changed automatically. Open the newest run in the Actions tab to see its summary. It lists:

- last dates that changed, for central schemes and for each state
- schemes on the portal that Vazifa does not have yet
- schemes whose rules document was replaced
- listings a person has not read for 30 days

The portal let GitHub's computers read it when this was first tried, on 22 December 2026. If a summary says it "could not be read", run this on your own computer about once a week, then upload the change as shown above:

```powershell
node scripts/refresh.mjs
```

If the dates have not been read for more than ten days, the run fails on purpose, so that GitHub emails you.

GitHub [switches off scheduled jobs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) in public repositories that have had no activity for 60 days. If that happens, open the Actions tab, choose the workflow and press "Enable workflow".

GitHub Pages is not meant for running an online business, and has a soft limit of 100 GB a month. A first visit to Vazifa needs roughly 0.15 MB, plus pictures the phone asks for when installing.

## The app on Cloudflare Pages instead

Use the address you are going to pick:

```powershell
$env:SITE_URL = 'https://vazifa.pages.dev'; node scripts/build.mjs
```

Then upload `dist/vazifa-site.zip` on Cloudflare's "Upload assets" page. To update the dates, run `node scripts/refresh.mjs`, build again and upload again.

## The form filler in browser stores

Publish the app first, because the stores ask for the address of your privacy page.

1. Run `node scripts/build.mjs`. It makes `dist/vazifa-extension.zip`.
2. Register with Microsoft Edge Add-ons, choose "Create new extension" and upload the zip.
3. Copy the text from [store/listing.md](store/listing.md) and add the pictures from the `store` folder. Microsoft says its check takes [up to seven business days](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension).
4. Use the same zip, text and pictures for the Chrome Web Store if you want to be there too.
5. When it is accepted, open your GitHub repository's Settings, then "Secrets and variables", Actions, Variables. Add `EXTENSION_URL` with the address of the store page, then run the workflow again. The app then shows a "Get the extension" button in place of the steps for adding it by hand.

Until then, anyone can still download the form filler from the app's About page and add it by hand.

## Before you tell many people

- **Translations.** A machine wrote the note for parents in eight languages. Ask someone who reads each one to check it, in `public/lib/parents.js`. Until then the app tells people so.
- **Reports.** "Report a mistake" opens your repository's issues page, and people need a GitHub account to write there. To use an online form instead, put its address after `REPORT_URL:` in `.github/workflows/publish.yml`.
- **Licence.** There is none yet, so people can look at the code but have no permission to reuse it. [Choose a License](https://choosealicense.com/) explains the options. The fonts have their own licence in `public/fonts/OFL.txt`, which has to stay with them.
- **The list.** Half of its 105 scholarships close between 28 and 31 December 2026, so many students see fewer matches in January. Most open again later in the year.
- **The name.** "Vazifa" means scholarship in Hindi and Urdu. "Wazifa" is also the word for a daily Islamic recitation.
- **Permission.** The National Scholarship Portal [asks for permission and credit](https://scholarships.gov.in/copyright-policy) when its content is reproduced. Vazifa lists facts in its own words and credits every source. Asking is still the safer choice, and there is a message you can use below. This is not legal advice.

> Hello. I run Vazifa, a free app that helps students in India find scholarships they can apply for. It has no adverts, no accounts and no fees. It lists the names, last dates and main rules of schemes on your website, in its own words, credits you and links to your official pages. Once a day it reads your two public lists, of central schemes and of schemes that states run, to keep the last dates right. May I continue to do this? If anything should be shown differently, I will change it. Thank you.

## Keeping the list right

Every scholarship is a record in `public/data/scholarships.json`. Of the 105, 30 come from the National Scholarship Portal and get their last dates automatically. Another 6 are run by the states, and the portal gives the dates of most states that use it. The other 69 are checked by hand, and so are the dates of Andhra Pradesh, Chhattisgarh, Karnataka, Odisha, Rajasthan and Uttar Pradesh.

States often move a last date at the end of the month. Look at the ones that are about to close first: until somebody changes the date here, Vazifa shows them as closed. The daily summary lists every record that nobody has read for 30 days.

- **To check one,** open its `url` and `guideline`, compare every rule and date, fix what changed, and set `checked` to today's date.
- **To add one,** copy a similar record and change it. Use the provider's own page, write the facts in your own words and link to that page. Do not copy from other listing sites: [Vidyasaarathi](https://www.vidyasaarathi.co.in/Vidyasaarathi/TermsOfUse) and [Buddy4Study](https://www.buddy4study.com/terms-and-conditions) do not allow it.
- **Its picture for WhatsApp** goes in `public/share`, named after the `id` of the record, 800 by 420. Without one, shared links show the general picture.
- **Then run the tests.** They say which field is missing or misspelt:

```powershell
node --test
```
