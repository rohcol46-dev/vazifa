# Store text for the form filler

Copy each part into the matching box.

## Name and short description

Both come from the package, so there is nothing to type.

## Category

Productivity.

## Description

> Applying for scholarships in India often means typing the same details into one form after another. Vazifa form filler types them for you.
>
> Fill in your profile once on the free Vazifa website. Press the Vazifa icon there to copy your details into the extension. Then open a scholarship form, press the icon again and choose "Fill this page". The extension fills the empty boxes it recognises and outlines them in blue, so you can check every one.
>
> You stay in charge:
>
> - It looks at a page only after you press its icon.
> - It never fills Aadhaar, bank, password, OTP or captcha boxes.
> - It never ticks a declaration, uploads a file or submits a form.
> - It leaves boxes alone when you have already typed in them.
> - Your details stay inside your browser. They are not sent anywhere, and one button deletes them.
>
> It also keeps the written answers you saved in Vazifa, ready to copy into a form.
>
> Vazifa is free. It is not a government website and is not connected with any scholarship provider.

## Search terms (Edge)

scholarship, scholarship form, India scholarships, autofill form, form filler, student, NSP

## Single purpose

> Fills empty boxes on a scholarship application form with details the student saved in Vazifa, when the student presses the button.

## Why it needs each permission

| Permission | Reason to give |
|---|---|
| `activeTab` | Lets the extension look at the open page only after the student presses its icon, to copy details from Vazifa or to fill a form. |
| `scripting` | Runs the extension's own code on that page to find the empty boxes and type into them. |
| `storage` | Keeps the student's details and saved answers inside the browser, so they can be used on the next form. |

## Remote code

No. All the code is in the package.

## Data use

The student's details stay in the browser and nobody receives them. Choosing "Personally identifiable information" is still the more open answer, because the extension does handle a name, date of birth, address, phone number and email address. The three statements the store asks you to certify are true: the data is not sold, not used for anything else, and not used to judge anyone's credit.

## Addresses

| Box | Address |
|---|---|
| Privacy policy | `https://rohcol46-dev.github.io/vazifa/privacy.html` |
| Website | `https://rohcol46-dev.github.io/vazifa/` |
| Support | `https://github.com/rohcol46-dev/vazifa/issues` |

## Notes for the people who check it

> No account is needed.
>
> 1. Open https://rohcol46-dev.github.io/vazifa/#profile. Choose a class and type a name under "For filling in forms".
> 2. Press the Vazifa icon in the toolbar and choose "Copy my details".
> 3. Open https://rohcol46-dev.github.io/vazifa/practice.html. Press the icon again and choose "Fill this page".
>
> The boxes it filled get a blue outline. Aadhaar, bank account and OTP boxes stay empty, and nothing is submitted.

## Pictures

| File | Size | Use it as |
|---|---|---|
| `store/logo-300.png` | 300 × 300 | Extension logo (Edge) |
| `store/form-filler.png` | 1280 × 800 | Screenshot |
| `store/tile-440x280.png` | 440 × 280 | Small promotional tile |

Chrome takes its icon from the package.
