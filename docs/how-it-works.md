# How it learns

## 1. The eye turns a picture into numbers

A picture of 160 by 160 pixels goes through the first 23 layers of ResNet-34, a network that others trained on a million photos. The last part of that network knows 1,000 English names. It is cut off, because this creature should get its names from you.

What is left is a map of 10 by 10 places. At each place, 256 numbers say what it looks like there: edges, colours, materials, shapes.

## 2. It finds the thing

You hold a thing in the middle. So whatever looks like the edge of the picture is the room, the table or your arm.

For every place, the eye asks how unlike the edge it is. The most unlike places count, and those near the middle count more. The rest is dimmed, and you can see that in the pupil. The 256 numbers of the places that count are averaged into one description.

Without this step the best guess is right in only 28% to 43% of cases, because the creature learns the table.

## 3. It remembers

Four pictures of one moment become one look. Pictures that are less than 0.9 alike are from different things, so a new moment begins.

An average thing is subtracted from every look. What is left is what makes this thing special. The looks of one word are averaged.

## 4. It recognises, asks, or says that it does not know

A new look is compared with every word. The likeness is 1 for the same picture, and about 0 for two things that have nothing in common.

| Likeness | What it does |
| --- | --- |
| 0.55 or more | Says the word |
| 0.40 to 0.55 | Asks "Is that a cup?" after two seconds |
| Below | "What is that?" |

With "Yes, right" it remembers this look too, and gets better.

## 5. Its voice

The silence before and after your word is cut away. The word is then made longer by repeating pieces of 30 milliseconds where their waves fit, and squeezed back to its old length. It is higher then, but not faster.

## What it cannot do

- **Only drawn things were measured.** The table in the README comes from emoji in front of photos. Real things have more sides, and two of the same kind can look very different.
- **One thing at a time, in the middle.** It cannot say what is where.
- **It knows how things look, not what they are.** A photo of a cup is a cup to it. The back of a book can be a new thing until it has seen it.
- **Very similar things** are hard: two mugs of one colour, a spoon and a fork, two faces. The map warns about words that it could mix up.
- **It does not understand speech.** It repeats a sound that belongs to a thing.
- **It lives in one browser.** Clearing the data of the browser deletes it. The file for friends is also a copy to keep.
