# Vazifa

Shows students in India which scholarships fit them, and why. It is free, has no accounts and no adverts, and works without internet once it has been opened.

**[Open Vazifa](https://rohcol46-dev.github.io/vazifa/)**

![The Vazifa start page: a matchbox full of matches, one for each scholarship](public/og.png)

## What it does

- **Asks a few questions.** Each scholarship is a match in a box. The ones that cannot fit drop out as you answer.
- **Shows why.** Every rule gets a yes, a no or "not answered". Nothing is guessed, and no chance of winning is promised. A page with every scholarship has a search and says which rule stopped each one that does not fit.
- **Counts down.** A match burns towards each last date. The dates can go into your calendar.
- **Gets the papers ready.** My list shows which paper to get next and how many scholarships need it.
- **Follows the form after you apply.** A form on the national portal is lost if the college never verifies it. Vazifa shows each step with its last date, keeps the application number and writes the message for the college office.
- **Checks messages for scams.** Paste a WhatsApp or SMS message, or share it to Vazifa from an Android phone once the app is installed.
- **Tells your parents.** A short note in Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada or Malayalam, to read aloud or send on WhatsApp.
- **Helps with written answers.** It starts from your own words, warns about worn-out phrases and points out numbers you never gave.
- **Fills in forms.** A sheet to copy from or print for the cyber café, and an extension for Chrome and Edge.
- **Says when it is now or never.** Many scholarships only take first-year students, or stop after one class. Those get a stamp, so nobody waits for a next year that never comes.
- **Packs a box for a whole class.** A teacher chooses the class and state and prints a poster with a QR code and tear-off strips. Students who scan it answer only what is left. The code holds no names, and nobody can see who scanned it.
- **Folds into a real matchbox.** Print one sheet of A4, cut and fold. Every paper match is a form to send, with its last date.
- **Looks ahead.** See what opens in your next class or course.
- **Holds several students.** Brothers, sisters or a whole class can share one phone, each with their own answers and list.
- **Shares one scholarship at a time.** Each has its own page and picture, so a link on WhatsApp shows what it is about.

## Start it on your computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else has to be installed.

On Windows, double-click `start.bat`. Anywhere else, run this in the folder and open http://127.0.0.1:4173:

```
node server.mjs
```

## Publish your own copy

[PUBLISH.md](PUBLISH.md) has the steps for putting it online for free.

## What the list covers

105 scholarships, checked on 23 December 2026. A scheme with different rules for school, degree and postgraduate students counts once for each:

| Where they come from | How many | How the last dates are kept |
|---|---|---|
| National Scholarship Portal | 30, which is every central scheme on it | Read from the portal every day on the published site, or by `node scripts/refresh.mjs` |
| Schemes that each state runs for SC, ST, OBC, EBC and DNT students | 6 | Each state sets its own. The portal's dates are read every day too. Andhra Pradesh, Chhattisgarh, Karnataka, Odisha, Rajasthan and Uttar Pradesh are kept by hand. For any other state Vazifa links to the state's website |
| Schemes that one state runs for its own students | 63 | By hand. Karnataka 14, Odisha 10, Maharashtra 8, Haryana 5, West Bengal 5, Gujarat 4, Bihar 3, Madhya Pradesh 3, Uttar Pradesh 3, Rajasthan 2, Tamil Nadu 2, and one each in Andhra Pradesh, Jharkhand, Kerala and Telangana |
| Kendriya Sainik Board, Federal Bank, Azim Premji Foundation, Vidyadhan, Foundation for Excellence and ICAI | 6 | By hand |

Good to know:

- **This is not every scholarship in India.** The government's own list, [myScheme](https://www.myscheme.gov.in/), shows more than a thousand schemes for education. Smaller state schemes, the states that are not named above, college funds and most company scholarships are missing.
- 54 of the 105 close between 28 and 31 December 2026, and 8 in January 2027. For 6 it depends on the state, and 26 give no last date on their page. 11 have closed for this year. They stay in the list, because most open again and their papers can be made ready.
- **Some students get no match.** Without a disability or a special situation, that is most General and EWS students in Class 9 to 12 or an ITI, and most General and EWS boys in a diploma. The exceptions live in the states named above. The app says so and points them to their state's website.
- In some states the last date for SC, ST or OBC students has already passed. The app shows those schemes as closed.
- For ten schemes in Bihar, Karnataka and Rajasthan the official site does not show how much they pay, so Vazifa does not either.
- The rules for ePASS in Telangana and for the Higher Education Scholarship in Kerala are from an earlier year. Their pages say so.
- The official rules could not be opened for the police and CAPF schemes. Their pages say what to confirm.
- The ICAI amounts are from its flyer for the January 2026 quarter.

A match means that you pass the rules Vazifa can check. The provider decides who is selected.

## Writing answers

On the published site, a student starts from an outline made of their own words, or copies ready-made instructions into any AI chat. Newer versions of Chrome on a computer can also write a draft in English without going online. That last one has not been tested on a real computer yet.

When you run Vazifa yourself, it also looks for an AI on your computer at ports 8001, 8000 and 11434 (Ollama). To use another service that works like OpenAI's, set `VAZIFA_AI_URL`, `VAZIFA_AI_MODEL` and `VAZIFA_AI_KEY` before you start it. The student's studies, gender, home state, income, marks and story then go to that service. Their name and contact details do not.

## For developers

| Folder | What is in it |
|---|---|
| `public/` | The app. It needs no build step and no packages. |
| `public/lib/match.js` | The matching rules |
| `public/data/scholarships.json` | The list |
| `extension/` | The form filler |
| `public/share/` | The picture that WhatsApp shows for each scholarship |
| `scripts/` | `build.mjs` makes the files to publish, with a page for each scholarship. `refresh.mjs` reads new last dates |
| `store/` | Text and pictures for browser stores |
| `test/` | Run them with `node --test` |
