# 2. Learning is remembering

**Status:** accepted, December 2026

## The question

The creature should learn a word while a child is waiting, from one look, on a phone, and never forget the words before it.

## Options

- **Train the network a little for every word.** Slow on a phone, needs many pictures, and new words push out old ones.
- **Train a small last layer on the phone.** Fast enough, but it can only choose between words that it knows. It has no way to say "I do not know that".
- **Remember the looks, and compare.** Learning is one addition. Forgetting a word is deleting it.

## Decision

Remember and compare. Every word is the average of its looks, after an average thing was subtracted.

Comparing with the average of a word was tested against comparing with its best look. With 30 words and 3 looks, the average is right more often (99% against 97%), and at a limit of 0.5 it takes an empty room for a known thing in 0% instead of 22% of cases.

## Consequences

- Two creatures can teach each other by exchanging looks.
- What it knows can be shown: every memory has a picture, and likeness is a distance on a map.
- It cannot learn that two things which look very different belong together, except by averaging both. That works for the front and back of a book, but less well for "toy".
