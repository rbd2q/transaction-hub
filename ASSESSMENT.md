# Assessment

You have joined the team that maintains Transaction Hub. This is your first feature. Build it as if it's going to
QA when you're done.

**Time:** plan for 90 to 120 minutes, including your own checks. Please stop after two hours, even if something
is unfinished, and write down what is missing. Extra time doesn't improve the result, and unfinished work that
is described honestly is fine.

## TH-260: Withdraw money

> From: Product
>
> Customers can move money between their own accounts, but to get money out they have to call us. That is about
> forty calls a week, and nobody enjoys them. We want customers to do this themselves.
>
> A customer picks the account, how they want to be paid and the amount. Before they continue, they can see what
> is available, what the limits are, what it costs and what they will receive. They check everything once more
> and confirm. After that they know that it worked and have a reference for their books. The withdrawal is in the
> transaction list like any other, and the balances are right.
>
> Fees, limits and payment methods belong to the payments team and change without notice. The server has the
> last word, so please don't build their rules into the app.
>
> Many customers do this on their phone between two meetings, so it has to work well there too.
>
> **Not part of this ticket:** adding or editing payment methods, scheduled withdrawals, cancelling a withdrawal.

- **Design:** [docs/design](docs/design/README.md), for desktop and mobile. It is final. Please match it rather
  than improve it.
- **API:** [docs/api.md](docs/api.md), see "Withdrawals". The endpoints are ready.

**Questions?** Your contact passes them on to Product. If you don't want to wait for the answer, decide for
yourself and write down what you assumed.

If you notice a problem in existing code that your feature doesn't need, mention it. You don't have to fix it.

## Definition of done

- You have gone through the ticket, the design and the API documentation, and the feature covers them.
- You have compared your result with the design, on desktop and on mobile.
- You have seen the loading, empty, disabled, error and success states yourself.
- You have tried boundary values and the failures that matter. The Mock API panel can produce them.
- Your feature uses the components, tokens and styling conventions of the app (see the README).
- What worked before still works, and `npm run check` passes.
- There are automated tests that would catch a real problem. A few good ones are enough.
- You have reviewed your own changes.
- What is missing or uncertain is written down.

How you check your work is up to you: by hand, with browser automation, with AI tools or a mix.

## Handing in

Work on a new branch and commit as you go. Then send your work back in one of two ways:

- **A private repository.** Push it to GitHub, GitLab or Bitbucket and give us access. Open a pull request from
  your branch into `main` and fill in the [template](.github/pull_request_template.md).
- **A zip file.** Save the text of the [template](.github/pull_request_template.md) as `PULL_REQUEST.md`, commit
  it, and zip the whole folder. Include the hidden `.git` folder, so that we can see your commits, but leave out
  `node_modules` and `dist`. On macOS or Linux: `zip -r transaction-hub.zip . -x 'node_modules/*' 'dist/*'`.

Add one desktop and one mobile screenshot. Half a page of text is enough.
