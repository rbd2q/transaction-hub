# Design: withdraw money

Final design for TH-260, for 1440 px and 390 px wide screens. It uses the existing components and colors of the
app. Text and native controls look slightly different on each system. That is fine.

The design shows the most important states, not every situation. Where it shows nothing, follow the patterns
that the app already has.

## States

| State                                                        | Desktop                                   | Mobile                                   |
| ------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------- |
| Form, default                                                | [image](images/desktop-01-default.png)    | [image](images/mobile-01-default.png)    |
| Form, populated                                              | [image](images/desktop-02-populated.png)  | [image](images/mobile-02-populated.png)  |
| Form, validation errors                                      | [image](images/desktop-03-validation.png) | [image](images/mobile-03-validation.png) |
| Form, account without payment methods: controls are disabled | [image](images/desktop-04-disabled.png)   | [image](images/mobile-04-disabled.png)   |
| Form, fee is being calculated                                | [image](images/desktop-05-loading.png)    | [image](images/mobile-05-loading.png)    |
| Review                                                       | [image](images/desktop-06-review.png)     | [image](images/mobile-06-review.png)     |
| Success                                                      | [image](images/desktop-07-success.png)    | [image](images/mobile-07-success.png)    |
| Form, API error: the fee could not be calculated             | [image](images/desktop-08-api-error.png)  | [image](images/mobile-08-api-error.png)  |

![Populated form on desktop](images/desktop-02-populated.png)

## Entry point

Images: [desktop](images/desktop-00-entry.png), [mobile](images/mobile-00-entry.png).

A "Withdraw" button in the header, to the left of "New transfer". It is a `Button` with the
variant `inverse`. 12 px between the buttons. Below 640 px, both buttons move to their own row under the logo
and share its width equally. The gap between the logo and this row is 16 px.

## Dialog

|                | Desktop                                    | Mobile (below 640 px)                         |
| -------------- | ------------------------------------------ | --------------------------------------------- |
| Width          | 512 px, centered                           | Screen width minus 16 px on each side         |
| Padding        | 20 px                                      | 20 px                                         |
| Radius         | 12 px                                      | 12 px                                         |
| Tall content   | Scrolls inside the dialog                  | The same                                      |
| Form buttons   | Right, as wide as the text                 | Full width                                    |
| Review buttons | Right, "Back" left of "Confirm withdrawal" | Full width, "Confirm withdrawal" above "Back" |
| Success button | Centered                                   | Full width                                    |

All steps use the same dialog. Only title and content change.

## Form

- Order: From account, Payment method, Amount, summary, button. 20 px between the blocks.
- Label: 12 px medium. 4 px between label, control and the line below it.
- Controls: 44 px high, radius 8 px, 1 px border.
- The line below a control is 12 px. It shows a hint, and the error message instead if there is one.
- Summary: radius 8 px, 1 px border, `surface-muted` background, 16 px padding left and right. Rows have 12 px above and
  below and a line between them. Labels are on the left in `text-muted`, values on the right. "You receive" is
  semibold. Without a value, a row shows a dash.
- While the fee is being calculated, the values are grey bars. The button has a spinner, is disabled and keeps its
  colors.

## Review and success

- Both use the same summary box, with the rows shown in the images.
- Long values wrap to the next line and stay aligned to the right. Labels don't wrap.
- Success: 48 px circle in `accent` with a check mark in `accent-text`, amount in 18 px semibold, reference in 14 px `text-muted`.

## Tokens

They all exist in `src/styles/_tokens.scss`, together with tokens for spacing, type, radii and shadows. You don't
need new ones.

| Token                   | Value     | Use here                                 |
| ----------------------- | --------- | ---------------------------------------- |
| `--color-text`          | `#272f3c` | Text                                     |
| `--color-text-muted`    | `#5c6470` | Hints, labels in the summary             |
| `--color-surface`       | `#ffffff` | Dialog, controls                         |
| `--color-surface-muted` | `#f8fafd` | Summary, disabled controls               |
| `--color-border`        | `#e3e6ec` | Borders and lines                        |
| `--color-primary`       | `#272f3c` | Primary button                           |
| `--color-accent`        | `#c3f2de` | Circle of the check mark, "New transfer" |
| `--color-accent-text`   | `#0c4530` | Check mark                               |
| `--color-danger`        | `#e02424` | Error text, border of an invalid control |

Type: Inter, the font of the app. 18 px semibold for the dialog title, 14 px for everything else unless noted above.

## Texts

Please use these texts. Our tests find elements by their labels.

| Element               | Text                                                 |
| --------------------- | ---------------------------------------------------- |
| Header button         | Withdraw                                             |
| Form title            | Withdraw money                                       |
| Fields                | From account, Payment method, Amount (USD)           |
| Hint for the account  | $196,242.55 available                                |
| Hint for the method   | 1.5% fee · Within 30 minutes                         |
| Hint for the amount   | Between $10.00 and $5,000.00                         |
| Summary               | Fee, You receive                                     |
| Form button           | Continue                                             |
| No payment methods    | This account has no payment methods for withdrawals. |
| Review title          | Review withdrawal                                    |
| Review rows           | From, To, Arrives, Amount, Fee, You receive          |
| Review buttons        | Back, Confirm withdrawal                             |
| Success title         | Withdrawal requested                                 |
| Success message       | $1,231.25 is on its way                              |
| Success reference     | Reference TX-10044                                   |
| Success button        | Done                                                 |
| Repeat after an error | Try again                                            |

Error messages are yours to write where the images don't show one. Keep them short, say what happened and what
the customer can do.
