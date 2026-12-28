# LUX, the gaming companion

**State:** a preview works in the three concepts. It answers with **fixed rules** from the game list. No AI service is connected, no key exists, and nothing is paid. The running application has no LUX yet.

## Two stages

| | Stage 1: fixed rules | Stage 2: conversation |
| --- | --- | --- |
| Starts | With the public website | Only after your yes |
| Understands | Six moods, game names, known words | Free questions in English and Arabic |
| Answers from | Game list and questions and answers | The same sources, nothing else |
| Cost | None | Per question, see below |
| Can be wrong | It can fail to understand, never invent | Possible, so it is limited and tested |

Stage 1 stays forever. It takes over when the AI service is off, too slow or over budget.

## What LUX helps with
**Website:** welcome, suggest a game, explain rules, categories and membership, find a page, answer common questions, show the way to registration.
**Portal:** suggest games, explain controls, achievements, points, rooms and settings, hand over to support.

## What LUX never does
- Push anyone to play, pay, upgrade or continue. After a play limit is reached, it only speaks about the break and about support.
- Invent games, numbers, rewards or rules. If the answer is not in its sources, it says so and offers support.
- Appear during a match. In a game it is closed.
- Change an account, points or a result. It has no right to do so on the server.

Minimise, mute and switch off are always visible, and the choice is remembered.

## How stage 2 works
```
Browser ── question, language ──► our API ──► AI service
                                   │  1 limit per person and per day
                                   │  2 cleans the text, removes emails and numbers
                                   │  3 adds the approved sources
                                   │  4 checks the answer
Browser ◄── text, pose, games ─────┘
```
- The key stays on our server. The browser never sees it.
- Sent: the question, the language, the last few messages. **Not sent:** name, email, player number, points, history.
- The answer has a fixed form: text, one pose, up to three games. Games must exist in our list, otherwise the answer is dropped and stage 1 answers.
- Text on a page or in a question can't change its instructions, and it has no tools that change anything.
- Conversations are not stored by default. Counts are, so cost and quality can be seen.

**Knowledge search.** All 19 games, the questions and the plan texts are only a few pages long. They fit into every request, so no search database is needed. That is simpler and more reliable. If the texts grow a lot, PostgreSQL on Supabase can search them later.

## Services compared
Official prices on 26 December 2026, per million tokens (about 750,000 English words; Arabic needs more tokens). The last column is my estimate for 1,000 questions, with 10,000 tokens of sources, 500 of question and 400 of answer.

| Service | Model | Input | Input, repeated | Output | 1,000 questions |
| --- | --- | --- | --- | --- | --- |
| Claude | Opus 5.6 | $4.00 | $0.20 | $20.00 | about $12 |
| Claude | Sonnet 5.6 | $2.00 | $0.10 | $10.00 | about $6 |
| Claude | Haiku 5.5 | $0.10 | $0.01 | $0.50 | about $0.35 |
| OpenAI | gpt-6.1-terra | $1.00 | $0.05 | $5.00 | about $3 |
| OpenAI | gpt-6-luna | $0.10 | $0.01 | $0.50 | about $0.35 |
| Google | Gemini 3.8 Flash, price from 1 January 2027 | $1.50 | not looked up | $7.50 | about $19 without repeats |
| Google | Gemini 3.5 Flash-Lite | $0.30 | not looked up | $2.50 | about $4 without repeats |

Sources: [Claude](https://platform.claude.com/docs/en/about-claude/pricing), [OpenAI](https://developers.openai.com/api/docs/pricing), [Gemini](https://aistudio.google.com/docs/pricing). The Claude and OpenAI estimates assume that the sources are repeated often enough to get the lower price. With few visitors the cost per question is higher, and the total is still small.

**Suggestion: choose by a test, not by price.** I write 100 real questions, half in Arabic, some of them tricky. Two or three models answer them, and you and a native Arabic speaker judge. For Claude I would start with Opus 5.6 as the quality mark and see whether a cheaper model is good enough; that choice is yours. Opus 5.6 requires that Anthropic keeps requests for 30 days, which the privacy text must mention.

Still to check before a choice: whether each service may be used for customers in all your countries, where the data is processed, and the terms for young adults.

**Spending is limited three ways:** a monthly limit at the service, a daily limit in our API, and a switch in the admin portal that returns LUX to stage 1.

## Voice, optional and later

| Part | Option | Note |
| --- | --- | --- |
| Speaking | Recorded lines by an actor | Best for a fixed greeting. Same voice everywhere |
| | Voice service. OpenAI: from $15 per million characters. Gemini 3.8 Flash TTS: $18 per million audio tokens from January 2027 | Arabic quality must be heard first |
| | The voice in the device | Free, but different on each device and often missing in Arabic |
| Listening | Speech service, OpenAI from about $0.003 a minute | Needs the microphone. Not planned for the first version |

Off by default. Nothing plays before a click.

## Moving the character
One state at a time: `sleep`, `idle`, `greet`, `listen`, `think`, `talk`, `point`, `celebrate`. A new state fades in within a third of a second. Eyes, blinking and small head turns run on top.

**Mouth.** LUX's face is a screen, so the mouth is drawn, not modelled. Six mouth pictures follow the loudness of the voice. That works for Arabic and English without speech recognition. Characters with real faces need more, for example the free tool [Rhubarb](https://github.com/DanielSWolf/rhubarb-lip-sync). Its Arabic quality is unknown.

## Finished when
- Stage 1: every answer names existing games only, in both languages. Keyboard and screen reader work. It closes, mutes and stays off.
- Stage 2: at least 95 of the 100 test questions are right, and none invents a game, price, reward or rule. Nobody is pressured in the test talks about losing, limits or money.
