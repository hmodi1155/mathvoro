#!/usr/bin/env python3
"""Add five SEO articles to the English guide source."""
import json
from pathlib import Path

CONTENT = Path(__file__).resolve().parent / "content"
PATH = CONTENT / "guides.en.json"

PAGES = {
    "math-brain-teasers": {
        "title": "Math Brain Teasers with Answers: 15 Logic Puzzles",
        "desc": "Fifteen math brain teasers with clear answers, from quick warm-ups to tricky logic puzzles for adults and kids. Learn the reasoning behind each one.",
        "h1": "Math Brain Teasers with Answers: 15 Puzzles That Build Logic",
        "eyebrow": "BRAIN TEASERS",
        "intro": [
            "A good math brain teaser is not a trick question. It gives you a small set of facts and asks you to notice a constraint that is easy to miss. The pleasure comes from the moment the hidden assumption becomes visible.",
            "This collection contains fifteen puzzles arranged from quick warm-ups to longer logic problems. Every puzzle includes an answer and a short explanation, so you can learn the method instead of simply checking a number."
        ],
        "sections": [
            {
                "id": "how-to-approach",
                "h2": "How to approach a math brain teaser",
                "p": [
                    "Read the puzzle twice before calculating. Most wrong answers come from misreading a relationship, not from arithmetic. Write down what is known, what is unknown and what the question actually asks for. If the puzzle describes people, objects or ages, a small table often makes the relationships easier to see.",
                    "When a direct calculation feels messy, test a small case, work backwards from the answer, or translate the words into one equation. Ask which assumption you have made without noticing. Brain teasers often depend on a word that changes the meaning of the whole problem."
                ]
            },
            {
                "id": "warm-ups",
                "h2": "Warm-up puzzles 1 to 5",
                "p": [
                    "These five puzzles take one to three minutes each. They are a good place to start if you want a short mental warm-up before work or school."
                ],
                "list": [
                    "Puzzle 1: A bat and a ball cost $1.10 together. The bat costs $1.00 more than the ball. How much does the ball cost? Answer: $0.05. If the ball cost $0.10, the bat would cost $1.10 and the total would be $1.20. The equation is x + (x + 1) = 1.10, so x = 0.05.",
                    "Puzzle 2: When does 9 + 5 equal 2? Answer: On a clock. Nine o'clock plus five hours is two o'clock.",
                    "Puzzle 3: Use four 4s and any standard operations to make 20. Answer: 4 × (4 + 4 ÷ 4) = 4 × 5 = 20. Other solutions exist; the point is to build the target from familiar parts.",
                    "Puzzle 4: I am a two-digit number. My digits add to 9, and reversing my digits increases me by 27. What number am I? Answer: 36. Reversing gives 63, and 63 − 36 = 27.",
                    "Puzzle 5: A snail climbs 3 feet each day and slips 2 feet each night. The wall is 10 feet high. How many days does it take to reach the top? Answer: 8 days. After seven days it is at 7 feet; on day eight it climbs the final 3 feet and does not slip back."
                ]
            },
            {
                "id": "logic-puzzles",
                "h2": "Logic puzzles for adults 6 to 10",
                "p": [
                    "The next five puzzles need a little more patience. They reward careful reading and a willingness to test one possibility at a time."
                ],
                "list": [
                    "Puzzle 6: A room has three light switches outside and one bulb inside. You may enter the room only once. How do you identify which switch controls the bulb? Answer: Turn switch A on for several minutes, then turn it off. Turn switch B on and enter. The lit bulb belongs to B, the warm bulb belongs to A, and the cold bulb belongs to C. This assumes the bulb produces noticeable heat; it may not work with a cool LED.",
                    "Puzzle 7: Two ropes each burn for exactly 60 minutes, but they burn unevenly. How do you measure 45 minutes? Answer: Light both ends of rope A and one end of rope B. When A finishes, 30 minutes have passed. Light the other end of B. The remaining part of B burns in 15 minutes, giving 45 minutes in total.",
                    "Puzzle 8: You have eight coins and a balance scale. One coin is heavier. How do you find it in two weighings? Answer: Weigh three coins against three. If they balance, weigh the remaining two against each other. If they do not balance, take the heavier group of three and weigh one coin against another; if they balance, the third coin is the heavy one.",
                    "Puzzle 9: A father is four times as old as his son. In 20 years he will be twice as old. How old are they now? Answer: The son is 10 and the father is 40. Check: in 20 years they will be 30 and 60.",
                    "Puzzle 10: Using 3, 3, 8 and 8 exactly once, with +, −, × and ÷, make 24. Answer: 8 ÷ (3 − 8 ÷ 3) = 8 ÷ (1 ÷ 3) = 24. This one is difficult because the useful division creates a fraction before the final step."
                ]
            },
            {
                "id": "number-patterns",
                "h2": "Number and pattern puzzles 11 to 15",
                "p": [
                    "Pattern puzzles ask you to find the rule behind a sequence or arrangement. Always test a rule on at least two steps before you trust it."
                ],
                "list": [
                    "Puzzle 11: What comes next: 2, 6, 12, 20, 30, ? Answer: 42. The terms are 1×2, 2×3, 3×4, 4×5, 5×6 and 6×7.",
                    "Puzzle 12: What comes next: 1, 11, 21, 1211, 111221, ? Answer: 312211. This is the look-and-say sequence: each term describes the digits of the previous term.",
                    "Puzzle 13: Find two numbers whose sum is 20 and whose product is 96. Answer: 8 and 12. The equation x(20 − x) = 96 gives x² − 20x + 96 = 0, which factors as (x − 8)(x − 12) = 0.",
                    "Puzzle 14: Arrange the digits 1, 2 and 3 once each to make a three-digit number divisible by 4. Answer: 132 or 312. A number is divisible by 4 when its last two digits form a multiple of 4; 12 and 32 both qualify.",
                    "Puzzle 15: At 3:15, what is the angle between the hour and minute hands of a clock? Answer: 7.5 degrees. The minute hand is at 90 degrees. The hour hand has moved 15 minutes past 3, so it is at 3 × 30 + 15 × 0.5 = 97.5 degrees. The difference is 7.5 degrees."
                ]
            },
            {
                "id": "what-they-teach",
                "h2": "What these puzzles actually train",
                "p": [
                    "Brain teasers train you to represent a problem clearly, notice hidden constraints and check a result against the original wording. Those are the same habits that make word problems and everyday estimates easier. They also give you practice holding several pieces of information in working memory while you compare possibilities.",
                    "They are not a substitute for learning arithmetic or algebra. A puzzle can make a concept memorable, but it cannot replace structured instruction. The best use of a brain teaser is as a short, repeatable warm-up that keeps reasoning skills active."
                ]
            },
            {
                "id": "daily-habit",
                "h2": "Turn brain teasers into a daily habit",
                "p": [
                    "Pick one warm-up and one longer puzzle rather than rushing through the whole list. Give yourself a time limit, then read the explanation even when you answered correctly. Explain the solution aloud in your own words; this exposes gaps that a quick check can hide.",
                    "Keep a small log of the puzzles that surprised you. Once a week, retry two of them without looking at the answer. A daily equation game such as MathVoro is another way to keep the same habit: one short round, one review of the clues and one lesson for tomorrow."
                ]
            }
        ],
        "faq": [
            {"q": "Are these math brain teasers suitable for children?", "a": "The warm-up puzzles are suitable for older children who can add, subtract, multiply and divide. The logic puzzles are better for teenagers and adults, although younger players can enjoy them with guidance."},
            {"q": "Do I need advanced math to solve them?", "a": "No. Most puzzles use basic arithmetic, a little algebra and careful reading. The difficulty comes from the reasoning, not from advanced formulas."},
            {"q": "Why do I keep getting the wrong answer?", "a": "The most common cause is misreading a relationship or adding an assumption that the puzzle did not state. Write the facts down and check the answer against the original wording."},
            {"q": "Where can I find more puzzles like these?", "a": "Try the other MathVoro guides for strategies, equation puzzles and logic practice, or play the daily equation puzzle to apply the same reasoning in a timed format."}
        ],
        "related": ["math-puzzle-strategies", "logic-puzzles-for-adults", "equation-puzzles"],
        "cta": {
            "h2": "Put your reasoning to work",
            "p": "Play today's MathVoro equation puzzle and use the colour clues to test your logic one step at a time.",
            "button": "Play MathVoro"
        }
    },
    "mental-math-tricks": {
        "title": "Mental Math Tricks for Multiplication and Percentages",
        "desc": "Learn practical mental math tricks for multiplying by 5, 9, 11 and 25, estimating percentages, and squaring numbers, with worked examples.",
        "h1": "Mental Math Tricks That Actually Work",
        "eyebrow": "MENTAL MATH",
        "intro": [
            "Mental math tricks are not magic. They are shortcuts built on number relationships you already know, especially the relationships around 10, 100 and halves. Once you understand why a trick works, you can adapt it instead of memorising a rule.",
            "This guide covers the tricks with the best effort-to-payoff ratio: multiplying by 5, 9, 11 and 25, estimating percentages, squaring numbers that end in 5, and adding from left to right. Each section includes worked examples and a short practice suggestion."
        ],
        "sections": [
            {
                "id": "number-sense",
                "h2": "Start with number sense, not memorisation",
                "p": [
                    "Every shortcut in this guide comes from decomposing a number, compensating for a change, or using the distributive property. For example, 47 × 5 is easier when you see it as 47 × 10 ÷ 2. The calculation changes form, but the value does not.",
                    "If a trick ever feels like a mysterious chant, stop and write out the algebra behind it. Understanding the reason makes the trick easier to remember and much easier to repair when you forget a step."
                ]
            },
            {
                "id": "times-five",
                "h2": "Multiply by 5: multiply by 10, then halve",
                "p": [
                    "Because 5 is half of 10, multiplying by 5 is the same as multiplying by 10 and dividing by 2. For 18 × 5, calculate 18 × 10 = 180, then halve it to get 90. For 47 × 5, 470 ÷ 2 = 235.",
                    "The same idea works with decimals. 3.6 × 5 becomes 36 ÷ 2 = 18 after shifting the decimal place. If the number is odd, halving produces a .5, which is often easier to handle than a long multiplication."
                ]
            },
            {
                "id": "times-nine",
                "h2": "Multiply by 9: subtract one group",
                "p": [
                    "Nine is one less than ten, so n × 9 is n × 10 minus n. For 14 × 9, calculate 140 − 14 = 126. For 23 × 9, calculate 230 − 23 = 207.",
                    "A useful check for whole numbers is that the digits of a multiple of 9 add to a multiple of 9. The digits of 126 add to 9, and the digits of 207 add to 9. The check does not prove the answer, but it catches many slips."
                ]
            },
            {
                "id": "times-eleven",
                "h2": "Multiply by 11: add the digits",
                "p": [
                    "For a two-digit number, keep the outer digits and put their sum in the middle. 43 × 11 becomes 4, 4 + 3, 3, which is 473. 52 × 11 becomes 5, 7, 2, which is 572.",
                    "If the middle sum is 10 or more, carry the extra 1 to the left. 78 × 11: 7 + 8 = 15, so the middle digit is 5 and the 1 carries to make 858. For larger numbers, use the safer form: n × 11 = 10n + n. For 135 × 11, 1,350 + 135 = 1,485."
                ]
            },
            {
                "id": "times-twenty-five",
                "h2": "Multiply by 25: divide by 4, multiply by 100",
                "p": [
                    "Twenty-five is one quarter of 100. To multiply by 25, divide the number by 4 and then multiply by 100. 16 × 25 becomes 4 × 100 = 400. 28 × 25 becomes 7 × 100 = 700.",
                    "If the number is not divisible by 4, split it into a multiple of 4 and a remainder. For 15 × 25, use 12 × 25 = 300 and 3 × 25 = 75, then add to get 375. The remainder always contributes 25, 50 or 75."
                ]
            },
            {
                "id": "percentages",
                "h2": "Percentage shortcuts: build from 10%, 5% and 1%",
                "p": [
                    "Percentages are easier when you build them from familiar pieces. Ten percent is one tenth, five percent is half of ten percent, and one percent is one hundredth. For 15% of $48, take 10% = $4.80 and 5% = $2.40, then add to get $7.20.",
                    "Use the same method for discounts and tips. A 35% discount is 30% plus 5%. A 12.5% tax is one eighth, so divide by 8. If you only need an estimate, round the base number first and adjust at the end."
                ]
            },
            {
                "id": "squares-ending-five",
                "h2": "Square numbers ending in 5",
                "p": [
                    "To square a number ending in 5, multiply the leading part by the next integer and append 25. For 35², calculate 3 × 4 = 12 and append 25 to get 1,225. For 65², calculate 6 × 7 = 42 and append 25 to get 4,225.",
                    "The algebra explains why: (10n + 5)² = 100n² + 100n + 25 = 100n(n + 1) + 25. The first part of the answer is n(n + 1) in the hundreds place, and the last two digits are always 25."
                ]
            },
            {
                "id": "left-to-right",
                "h2": "Add and subtract from left to right",
                "p": [
                    "Most people are taught to add from right to left, but mental arithmetic is often faster from left to right because you hear the approximate answer sooner. For 47 + 38, add 47 + 30 = 77, then add 8 to get 85. For 83 − 47, subtract 40 to get 43, then subtract 7 to get 36.",
                    "This method also makes estimation natural. You always know whether the answer is in the tens, hundreds or thousands before you finish the units. That early estimate is useful when a final digit feels wrong."
                ]
            },
            {
                "id": "division-shortcuts",
                "h2": "Divide by 5 and 25 without long division",
                "p": [
                    "Division has the same kind of shortcut. To divide by 5, multiply by 2 and divide by 10. For 36 ÷ 5, calculate 36 × 2 = 72, then 72 ÷ 10 = 7.2. To divide by 25, multiply by 4 and divide by 100. For 300 ÷ 25, calculate 1,200 ÷ 100 = 12.",
                    "The method works because 5 and 25 are factors of 10 and 100. It is especially useful for unit prices and averages, where the numbers are often awkward but the answer only needs one or two decimal places."
                ]
            },
            {
                "id": "estimate-or-exact",
                "h2": "Estimate first, calculate exactly when it matters",
                "p": [
                    "Not every calculation needs an exact answer. A rough estimate is enough to check a restaurant bill, decide whether a discount is worth a detour or choose between two products. Round the numbers to convenient values, do the easy calculation and adjust for the rounding.",
                    "Use an exact method when the result affects a payment, a measurement or a decision you cannot reverse. The useful habit is to estimate first and then calculate exactly, so you notice when a final answer is off by a factor of ten."
                ]
            },
            {
                "id": "practice-routine",
                "h2": "A 10-minute practice routine",
                "p": [
                    "Spend three minutes on a warm-up you already know, five minutes on one new trick, and two minutes checking your answers and explaining one of them aloud. Accuracy comes before speed; a fast wrong answer teaches nothing.",
                    "Use real numbers from your day: a restaurant bill, a discount, a recipe or a game score. Once a week, play a short timed round such as MathVoro's Quick Challenge to see which tricks you can retrieve under pressure. Keep a note of the trick that failed and practise only that one next time."
                ]
            }
        ],
        "faq": [
            {"q": "Are mental math tricks worth learning?", "a": "Yes, when you understand the reasoning behind them. They improve fluency and confidence with everyday numbers, but they do not replace a solid understanding of arithmetic."},
            {"q": "Which trick should I learn first?", "a": "Start with multiplying by 5 and 9, then 11 and 25. These four cover many everyday calculations and make the underlying place-value ideas visible."},
            {"q": "How can I practise mental math every day?", "a": "Use a ten-minute routine with one warm-up, one new trick and a short review. Real-life totals, discounts and a daily puzzle game provide natural practice."},
            {"q": "Do these tricks work with decimals?", "a": "Yes. The same place-value logic applies; you simply track the decimal point. Multiplying by 10 shifts it one place, and halving or dividing by 4 works the same way."}
        ],
        "related": ["mental-math-practice", "math-puzzle-strategies", "daily-math-practice"],
        "cta": {
            "h2": "Practise under gentle pressure",
            "p": "Try today's MathVoro puzzle and use the colour clues to decide which calculation to test next.",
            "button": "Play MathVoro"
        }
    },
    "number-puzzle-games-for-kids": {
        "title": "Number Puzzle Games for Kids: Free and Educational",
        "desc": "Discover number puzzle games for kids by age, how they build math confidence, and how to choose free screen-time activities that actually teach.",
        "h1": "Number Puzzle Games for Kids That Build Real Math Confidence",
        "eyebrow": "FOR PARENTS",
        "intro": [
            "Children build number sense by handling numbers, noticing patterns and getting feedback while an idea is still fresh. A well-designed number puzzle game packages that cycle into a few minutes of play.",
            "This guide explains what to look for, which games suit which age group, and how to keep screen time purposeful. It includes free and low-prep options, with MathVoro as one daily choice for older children and families."
        ],
        "sections": [
            {
                "id": "what-makes-good",
                "h2": "What makes a number puzzle good for kids?",
                "p": [
                    "The rules should be learnable in under a minute, and each round should practise one or two skills rather than everything at once. Feedback should explain what happened, not merely announce that an answer is wrong. The difficulty should rise in steps, and the game should let a child stop without losing progress.",
                    "For a parent, the practical checks are simple: no forced autoplay, no loot boxes, no paywall in the middle of a learning activity, and a clear privacy policy. A short session that ends while the child is still curious is more valuable than a long session that ends in fatigue."
                ]
            },
            {
                "id": "ages-four-to-six",
                "h2": "Ages 4 to 6: counting, matching and comparing",
                "p": [
                    "At this age, the goal is not speed. It is the idea that a number represents a quantity and that quantities can be combined or compared. Ten-frame cards, number matching pairs, stacking towers with numbered blocks and simple 'make 10' games all fit this stage.",
                    "Play alongside your child and narrate what you notice: 'You have three and I have two; how many altogether?' Five to ten minutes is enough. Stop before attention fades, and repeat the same game another day rather than collecting many new ones."
                ]
            },
            {
                "id": "ages-seven-to-nine",
                "h2": "Ages 7 to 9: fact fluency and place value",
                "p": [
                    "Children at this stage benefit from missing-number equations, hundreds-chart puzzles and simple 24-game variations. The useful question is not only 'what is the answer?' but 'how did you find it?' Ask your child to explain the strategy, even when the answer is correct.",
                    "MathVoro's Daily mode can work here with adult support. The five-tile equation and colour clues give immediate feedback, and the six attempts encourage a child to revise an idea instead of giving up. Keep the session short and treat the puzzle as a conversation starter, not a test."
                ]
            },
            {
                "id": "ages-ten-to-twelve",
                "h2": "Ages 10 to 12: multi-step logic",
                "p": [
                    "Older children can handle longer equations, several constraints and a little productive frustration. MathVoro's Genius mode, KenKen, cross-number puzzles and equation-building challenges all ask them to hold more than one rule in mind.",
                    "Encourage a written or spoken plan before the first guess. After the round, ask which clue changed their thinking. This turns a game result into a transferable strategy: form a hypothesis, test it, read the evidence and revise."
                ]
            },
            {
                "id": "screen-time",
                "h2": "Screen-time rules that keep the habit healthy",
                "p": [
                    "Fifteen to twenty minutes of purposeful play is a reasonable starting point for many families, but the right amount depends on the child, the day and the alternatives. Co-play when you can, especially with younger children, and keep the device in a shared room.",
                    "Avoid games that reward constant notifications or endless scrolling. A daily puzzle with a clear ending is easier to switch off than an infinite feed. Pair screen puzzles with offline ones: dice, cards, a hundreds chart and a few written equations are enough."
                ]
            },
            {
                "id": "weekly-plan",
                "h2": "A simple weekly puzzle plan",
                "p": [
                    "A repeating plan removes the daily negotiation about what to play. On Monday, use a counting or matching game. On Tuesday, play a make-10 card game. On Wednesday, try three missing-number equations. On Thursday, play one MathVoro Daily round together. On Friday, ask your child to invent a puzzle for you and explain the rule.",
                    "Keep each session to ten or fifteen minutes and write down one thing your child explained well. The record is more useful than a score because it shows which ideas are becoming stable. Rotate the plan every few weeks rather than adding more apps."
                ]
            },
            {
                "id": "red-flags",
                "h2": "Red flags to avoid",
                "p": [
                    "Be cautious with games that put a countdown on every answer, sell hints in the middle of a learning task, or reward streak pressure over understanding. A leaderboard can motivate an older child, but it can also turn a puzzle into a comparison with strangers.",
                    "Avoid games that give the answer before the child has had time to think, and avoid long autoplay videos disguised as math practice. A good puzzle leaves room for a wrong first idea, a hint and a second attempt."
                ]
            },
            {
                "id": "math-conversation",
                "h2": "Turn a puzzle into a math conversation",
                "p": [
                    "The learning happens in the explanation. Ask 'How did you know that?', 'What would happen if we changed this number?' and 'Can you find another way?' These questions teach a child to monitor their own thinking.",
                    "Praise the strategy rather than the speed. A slow, well-explained answer is more valuable than a lucky guess. If the child is stuck, offer one small hint and let them keep ownership of the solution."
                ]
            },
            {
                "id": "free-options",
                "h2": "Free options worth trying",
                "p": [
                    "MathVoro is free, works in ten languages and does not require an account. It offers a daily equation, a longer Genius mode, a 60-second challenge and a Spot the Flaw mode. For a family, the daily puzzle is the easiest routine to share.",
                    "Offline options are just as useful: a hundreds chart with missing numbers, dice games that target a total, number cards for 'make 10' or 'make 24', and simple logic puzzles from a library book. Rotate a small set instead of chasing every new app."
                ]
            }
        ],
        "faq": [
            {"q": "What age is MathVoro suitable for?", "a": "The Daily mode can be used by children around seven and older with adult help. Genius mode is better for ages ten and up, and adults can enjoy both modes."},
            {"q": "Are number puzzles better than worksheets?", "a": "They are different tools. Puzzles add feedback and motivation, while worksheets provide structured repetition. A mix of both works best."},
            {"q": "How much screen time is appropriate?", "a": "Many families aim for fifteen to twenty minutes of purposeful play at a time, but the right amount depends on the child and the day. Co-play and clear stopping points matter more than an exact number."},
            {"q": "Do puzzle games improve school grades?", "a": "They can support fluency, reasoning and confidence, but they are not a substitute for instruction or practice with a teacher. Use them as one part of a balanced routine."}
        ],
        "related": ["brain-training", "daily-math-practice", "math-puzzle-strategies"],
        "cta": {
            "h2": "Try a daily puzzle together",
            "p": "Open MathVoro with your child, read the colour clues together and talk through one guess at a time.",
            "button": "Play MathVoro"
        }
    },
    "logic-puzzles-for-adults": {
        "title": "Logic Puzzles for Adults: 10 Math Challenges with Answers",
        "desc": "Ten logic and number puzzles for adults with step-by-step answers. Practice deductive reasoning, pattern spotting, and mental math in short sessions.",
        "h1": "Logic Puzzles for Adults: 10 Challenges with Step-by-Step Answers",
        "eyebrow": "LOGIC PRACTICE",
        "intro": [
            "Logic puzzles for adults are a low-pressure way to practise sustained attention, deduction and numerical reasoning. Unlike trivia, they reward careful reading and a willingness to test an idea instead of guessing.",
            "The ten puzzles below move from two-minute warm-ups to longer deductions. Each answer includes the reasoning, so you can compare your method as well as your result."
        ],
        "sections": [
            {
                "id": "systematic-solving",
                "h2": "How to solve logic puzzles systematically",
                "p": [
                    "Start by writing down the categories, the known facts and the question. A table, a short list or one equation is usually enough. Then eliminate possibilities that contradict a fact, and test the remaining options one at a time.",
                    "Resist the urge to keep everything in your head. External structure reduces working-memory load and makes it easier to notice when two clues conflict. When you think you have the answer, check it against every clue, not just the one that inspired it."
                ]
            },
            {
                "id": "warm-ups",
                "h2": "Warm-up puzzles 1 to 3",
                "p": [
                    "These puzzles are short enough for a coffee break. Time yourself only if you find that helpful; the goal is accurate reasoning, not speed."
                ],
                "list": [
                    "Puzzle 1: A drawer contains 10 black socks and 10 white socks. Without looking, what is the smallest number you must take to guarantee a matching pair? Answer: 3. With two socks you could have one of each colour; the third must match one of them.",
                    "Puzzle 2: A cube is painted on all six faces and then cut into 27 equal smaller cubes. How many small cubes have exactly two painted faces? Answer: 12. These are the cubes at the middle of each edge; a cube has 12 edges.",
                    "Puzzle 3: What number comes next: 3, 7, 15, 31, ? Answer: 63. Each term is double the previous term plus one."
                ]
            },
            {
                "id": "deduction",
                "h2": "Deduction puzzles 4 to 6",
                "p": [
                    "Deduction puzzles give you statements that may be true or false. The key is to test one consistent assignment of truth values and see whether it survives every statement."
                ],
                "list": [
                    "Puzzle 4: A says 'B is a liar.' B says 'C is a liar.' C says 'A and B are both liars.' If exactly one person tells the truth, who is it? Answer: B. If A were truthful, B would be a liar, so C would be truthful, but C says A is a liar, a contradiction. If C were truthful, A would be a liar, but then A's statement about B would be true, another contradiction. Only B's statement survives.",
                    "Puzzle 5: Three boxes are labelled Apples, Oranges and Mixed, but every label is wrong. You may draw one fruit from one box without looking inside. Which box do you choose, and how do you label all three? Answer: Draw from the box labelled Mixed. If you get an apple, that box is Apples; the box labelled Oranges cannot be Oranges, so it is Mixed; the box labelled Apples is Oranges. If you get an orange, reverse the reasoning.",
                    "Puzzle 6: Two doors lead to freedom and to danger. One guard always tells the truth and one always lies, but you do not know which is which. You may ask one guard one question. What do you ask? Answer: Ask either guard, 'Which door would the other guard say leads to freedom?' Then choose the opposite door. Both guards point to the dangerous door."
                ]
            },
            {
                "id": "number-arrangement",
                "h2": "Number and arrangement puzzles 7 to 10",
                "p": [
                    "These puzzles combine arithmetic with spatial or algebraic reasoning. Write down the constraints before you start moving numbers around."
                ],
                "list": [
                    "Puzzle 7: Place the numbers 1 to 9 in a 3 by 3 grid so that every row, column and diagonal adds to 15. Answer: 8 1 6 on the top row, 3 5 7 in the middle, 4 9 2 on the bottom. The centre must be 5, and opposite pairs around it sum to 10.",
                    "Puzzle 8: Use the numbers 1, 2, 3 and 4 once each to make 24. Answer: (1 + 3) × (2 + 4) = 4 × 6 = 24. Another solution is 1 × 2 × 3 × 4 = 24.",
                    "Puzzle 9: A four-digit number ABCD, multiplied by 4, gives the reverse DCBA. Find the number. Answer: 2,178. Check: 2,178 × 4 = 8,712.",
                    "Puzzle 10: You have a 5-litre jug and a 3-litre jug, with no markings between the top and bottom. How do you measure exactly 4 litres? Answer: Fill the 5-litre jug, pour into the 3-litre jug until it is full, leaving 2 litres in the large jug. Empty the small jug, pour the 2 litres into it, fill the large jug again, then pour from the large jug into the small jug until the small jug is full. One litre leaves the large jug, so 4 litres remain."
                ]
            },
            {
                "id": "benefits",
                "h2": "Why adults benefit from logic puzzles",
                "p": [
                    "Logic puzzles give you a contained problem with a clear ending. That structure is useful after a day of open-ended work: you can see progress, make a decision and stop. The reasoning practice also carries over to planning, debugging and evaluating an argument.",
                    "They are not a magic IQ treatment. The honest benefit is practice in attention, working memory and metacognition: noticing when you have made an assumption and choosing to check it. Short, regular sessions are more useful than occasional marathon sessions."
                ]
            },
            {
                "id": "ten-minute-habit",
                "h2": "Build a ten-minute logic habit",
                "p": [
                    "Choose one puzzle type per day and alternate between deduction, number patterns and spatial reasoning. Spend two minutes reading and representing the problem, five minutes solving and three minutes checking the answer against every clue.",
                    "Keep a list of the puzzles that defeated you and retry one after a week. If you want a daily numerical version, MathVoro's equation puzzle and Spot the Flaw mode provide the same cycle of hypothesis, feedback and revision in a much shorter format."
                ]
            }
        ],
        "faq": [
            {"q": "Are these logic puzzles suitable for beginners?", "a": "Yes. Start with the three warm-ups and read the explanations even when you answer correctly. The longer puzzles become easier once you are used to writing down the constraints."},
            {"q": "Do I need math beyond basic arithmetic?", "a": "No. A little algebra helps with the age and number puzzles, but the main skill is careful deduction."},
            {"q": "Can logic puzzles improve IQ?", "a": "There is no reliable evidence that a particular puzzle raises IQ. They do provide practice in attention, reasoning and working memory, which are useful skills."},
            {"q": "How long should I spend on one puzzle?", "a": "Ten to twenty minutes is a reasonable limit. If you are stuck, write down what you know, take a break and return with a fresh approach."}
        ],
        "related": ["math-brain-teasers", "math-puzzle-strategies", "equation-puzzles"],
        "cta": {
            "h2": "Practise deduction every day",
            "p": "Play MathVoro's daily equation puzzle and treat each colour clue as a new fact to test.",
            "button": "Play MathVoro"
        }
    },
    "equation-puzzles": {
        "title": "Equation Puzzles with Solutions: Number and Matchstick",
        "desc": "Solve equation puzzles with confidence: missing-number equations, matchstick puzzles, order of operations, and the mistakes that trip most people up.",
        "h1": "Equation Puzzles with Solutions: A Practical Solving Guide",
        "eyebrow": "EQUATION PUZZLES",
        "intro": [
            "Equation puzzles look simple because they use familiar symbols. The difficulty is that one number may be missing, one operator may be wrong, or one matchstick may need to move.",
            "This guide covers four common types, worked solutions and a five-step checklist. The goal is not to memorise answers but to recognise the structure of a puzzle and choose a method that fits."
        ],
        "sections": [
            {
                "id": "four-types",
                "h2": "Four types of equation puzzles",
                "p": [
                    "Missing-number puzzles ask you to complete an equation. Wrong-operator puzzles give a complete but false equation and ask you to repair it. Matchstick puzzles add a physical constraint: you may move a limited number of matches. Alphametic puzzles replace digits with letters and require every letter to stand for one digit.",
                    "Each type rewards a different habit. Missing-number puzzles need inverse operations, wrong-operator puzzles need systematic testing, matchstick puzzles need spatial awareness, and alphametics need column-by-column logic with carries."
                ]
            },
            {
                "id": "missing-number",
                "h2": "Type 1: missing-number equations",
                "p": [
                    "Work backwards using inverse operations. For 4x − 6 = 18, add 6 to both sides to get 4x = 24, then divide by 4 to get x = 6. For 7 + ? = 15, subtract 7 from 15 to get 8.",
                    "Always respect the order of operations. In 3 + 2x = 11, subtract 3 before dividing by 2, so x = 4. If you divide the whole left side by 2 first, you change the equation and get the wrong answer."
                ]
            },
            {
                "id": "wrong-operator",
                "h2": "Type 2: find the wrong symbol",
                "p": [
                    "Test one change at a time and evaluate both sides after each change. Start with 8 − 3 + 2 = 3. The left side is 7, so the equation is false. Change the plus to a minus: 8 − 3 − 2 = 3, which is true. One change is enough.",
                    "When more than one symbol could be wrong, list the possibilities and eliminate those that break the equation by too much. A change that turns a result from 7 to 3 is more promising than one that produces 30."
                ]
            },
            {
                "id": "matchstick",
                "h2": "Type 3: matchstick equation puzzles",
                "p": [
                    "Matchstick puzzles add a constraint that pure arithmetic does not have: a move must be physically possible and must leave valid symbols. Begin with 6 + 4 = 4. Move the vertical match from the plus sign to the 6, turning the plus into a minus and the 6 into an 8. The equation becomes 8 − 4 = 4.",
                    "Before moving anything, list which digits and operators can be made with one match. Then check both sides. A move that creates an elegant-looking symbol but a false equation is still wrong."
                ]
            },
            {
                "id": "alphametic",
                "h2": "Type 4: alphametic puzzles",
                "p": [
                    "In an alphametic, each letter is a different digit and leading letters cannot be zero. Start from the units column and work left, tracking carries. For the simpler puzzle AB + BA = 99, write 10A + B + 10B + A = 99, so 11(A + B) = 99 and A + B = 9. Any pair of different non-zero digits that adds to 9 works: 18 + 81, 27 + 72, 36 + 63 and 45 + 54.",
                    "The famous SEND + MORE = MONEY puzzle uses the same method but has more columns. Write the column equations, note that M must be 1 because the sum gains a new leading digit, and propagate the carry one column at a time."
                ]
            },
            {
                "id": "order-of-operations",
                "h2": "Order of operations: the hidden trap",
                "p": [
                    "Many equation puzzles are really tests of convention. Multiplication and division are evaluated before addition and subtraction, and parentheses override the normal order. So 5 + 2 × 3 = 11, not 21. If you want the addition first, write (5 + 2) × 3 = 21.",
                    "Expressions such as 8 ÷ 2(2 + 2) are ambiguous in ordinary notation because some readers treat the implied multiplication as part of the parentheses. In a well-designed puzzle, add brackets to remove the ambiguity. If a puzzle relies on the ambiguity for its trick, explain the convention you are using."
                ]
            },
            {
                "id": "checklist",
                "h2": "A five-step solving checklist",
                "p": [
                    "First, copy the equation exactly and mark what is missing or wrong. Second, list the allowed changes: one number, one operator, one match or one digit substitution. Third, test changes one at a time and evaluate both sides. Fourth, check the order of operations. Fifth, substitute your answer back into the original equation and confirm that every symbol is valid.",
                    "If the puzzle still does not work, return to the wording. A constraint such as 'move exactly one match' or 'use each digit once' is part of the problem, not a detail to ignore."
                ]
            },
            {
                "id": "common-mistakes",
                "h2": "Common mistakes and how to catch them",
                "p": [
                    "The first mistake is changing two things at once. When a puzzle allows one move or one substitution, changing a number and an operator together makes it impossible to tell which change produced the result. Test one variable at a time.",
                    "The second mistake is ignoring a constraint. 'Use each digit once', 'move exactly one match' and 'leading digit cannot be zero' are part of the puzzle. The third mistake is trusting a plausible pattern without checking every column or every clue. A quick substitution at the end catches most of these errors."
                ]
            },
            {
                "id": "practice",
                "h2": "Practise with a daily equation game",
                "p": [
                    "MathVoro gives you a hidden equation and colour-coded feedback for each guess. The Daily mode uses five tiles and six attempts; Genius mode uses eight tiles. Spot the Flaw gives you a completed equation with one mistake and asks you to find it.",
                    "The game does not replace a lesson on algebra, but it builds the habit of testing a hypothesis and reading evidence. Use the guides when a round exposes a gap, then return to the puzzle and apply the fix."
                ]
            }
        ],
        "faq": [
            {"q": "What is an equation puzzle?", "a": "An equation puzzle is a problem where you complete, repair or rearrange an equation using a limited set of allowed moves."},
            {"q": "Are matchstick puzzles really math?", "a": "They combine arithmetic with spatial reasoning. The math is in the equation; the puzzle is in the physical constraint."},
            {"q": "Why do I keep getting order of operations wrong?", "a": "It is a convention, not an instinct. Parentheses come first, then multiplication and division, then addition and subtraction. Write the steps down until the order becomes automatic."},
            {"q": "Does MathVoro teach equation solving?", "a": "It gives you practice with valid equations and feedback on each guess. The guides explain the strategies, but the game is not a replacement for a structured math course."}
        ],
        "related": ["how-to-solve-number-puzzles", "math-puzzle-strategies", "logic-puzzles-for-adults"],
        "cta": {
            "h2": "Solve one equation at a time",
            "p": "Play today's MathVoro puzzle, then use the clues to explain why each guess was close or far away.",
            "button": "Play MathVoro"
        }
    }
}


def main():
    data = json.loads(PATH.read_text(encoding="utf-8"))
    for slug, page in PAGES.items():
        data["pages"][slug] = page
    PATH.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("added", len(PAGES), "pages; total", len(data["pages"]))


if __name__ == "__main__":
    main()
