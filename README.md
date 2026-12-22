# Vazifa

Shows students in India which scholarships fit them, and why. It is free, has no accounts and no adverts, and works without internet once it has been opened.

**[Open Vazifa](https://rohcol46-dev.github.io/vazifa/)**

![The Vazifa start page: a matchbox full of matches, one for each scholarship](public/og.png)

## What it does

- **Asks a few questions.** Each scholarship is a match in a box. The ones that cannot fit drop out as you answer.
- **Shows why.** Every rule gets a yes, a no or "not answered". Nothing is guessed, and no chance of winning is promised.
- **Counts down.** A match burns towards each last date. The dates can go into your calendar.
- **Gets the papers ready.** My list shows which paper to get next and how many scholarships need it.
- **Checks messages for scams.** Paste a WhatsApp or SMS message, or share it to Vazifa from an Android phone once the app is installed.
- **Tells your parents.** A short note in Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada or Malayalam, to read aloud or send on WhatsApp.
- **Helps with written answers.** It starts from your own words, warns about worn-out phrases and points out numbers you never gave.
- **Fills in forms.** A sheet to copy from or print for the cyber café, and an extension for Chrome and Edge.
- **Looks ahead.** See what opens in your next class or course.

## Start it on your computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else has to be installed.

On Windows, double-click `start.bat`. Anywhere else, run this in the folder and open http://127.0.0.1:4173:

```
node server.mjs
```

## Publish your own copy

[PUBLISH.md](PUBLISH.md) has the steps for putting it online for free.

## What the list covers

32 scholarships, checked on 22 December 2026:

| Where they come from | How many | How the last dates are kept |
|---|---|---|
| National Scholarship Portal | 21 | Read from the portal every day on the published site, or by `node scripts/refresh.mjs` |
| Schemes that each state runs for SC, ST, OBC, EBC and DNT students | 6 | Each state sets its own, so Vazifa links to your state's website |
| Kendriya Sainik Board, Federal Bank, Azim Premji Foundation, Vidyadhan and Foundation for Excellence | 5 | By hand |

Good to know:

- 24 of the 32 close on 31 December 2026. Most open again later in the year.
- **Some students get no match.** Unless they have a disability or a special situation, that is every General or EWS student in Class 9 to 12 or an ITI, General and EWS boys in a diploma, and everyone doing a PhD, CA, CS or CMA. The app says so and points them to their state's website.
- Schemes that only one state runs, college funds and most company scholarships are missing.
- Five central schemes are missing because nobody has read their rules yet: the National Renewable Energy Fellowship, the ISI stipend, the two ICAR postgraduate and research awards, and free coaching for SC and OBC students.
- The official rules could not be opened for the police, CAPF and labour schemes. Their pages say what to confirm.
- Foundation for Excellence gives no last date on its own page.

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
| `scripts/` | `build.mjs` makes the files to publish, `refresh.mjs` reads new last dates |
| `store/` | Text and pictures for browser stores |
| `test/` | Run them with `node --test` |
