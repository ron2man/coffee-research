# YourCoffeeSetup style guide

The writer agent receives this file. The lint (M4) and the post judge enforce it. Quality reference: [content/reference/bambino-grinder-picker.html](../../content/reference/bambino-grinder-picker.html).

## Voice

- Open with the recommendation in the first paragraph, in a human voice. "Get the X" beats "There are several options to consider."
- Argue one clear opinion. Add a "When I'd choose differently" section.
- Always include a "don't buy / keep yours" path, with a test the reader can run on what they already own.
- Prefer a tool, decision rule or diagnosis over a spec table.
- No hedging chains. State what is unknown once, plainly.

## Honesty

- Never write "we tested", "in our testing", "hands-on" or "we measured" unless the post carries human-supplied data with an author and a date.
- Attribute other people's tests to them ("a reviewer for X ran two blind tastings"), and say how much weight they deserve.

## Links and sources

- At most **2 inline links** in the body.
- All sources go in a collapsed "How this guide was put together" section at the end. It says what we did and did not do.
- Factual statements map to claim IDs in `claims.json`. Evidence lives there, not in the prose.
- Affiliate URLs are never written into post text. The layout renders offers and the disclosure.

## Sources in the body

The reader's text is plain; the evidence lives in `claims.json` and the sources section (principle 1). Readers should get the instruction without wading through who said it.

- Name a source in a sentence only when it changes what the reader trusts or does: a figure they act on, a point sources disagree on, an owner's or reviewer's report or opinion, or a manufacturer instruction that overrides common advice. Steps and facts from the manual that nobody disputes get one line for the section ("The steps below are from the manual."), not "the manual says" in every sentence.
- A fact from one edition of a manual or one market's page: one scope line for the section or step list, or a short scope in the one sentence where the figure decides what to do. Which edition, and what couldn't be confirmed, goes in the sources section.
- Don't tell the reader what the guide doesn't cover or what couldn't be found ("This post doesn't cover…", "I couldn't confirm…", "the page didn't load"). Put the gap in the sources section. In the body, point the reader to where the answer is (the manual, the manufacturer's support, a repairer), or leave the sentence out. A real unknown that changes the decision is stated once, plainly ("No source gives a gauge reading that separates a worn pump from a valve fault").
- The honesty line under the opening paragraph and the full sources section stay on every guide.

## Patterns to avoid

- "In conclusion", "Ultimately", "It's worth noting", "When it comes to".
- Every section built from the same template (intro sentence, three bullets, summary).
- Repeating the recommendation as a summary after every section.
