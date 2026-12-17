# Customer conversations

**Format and honesty note:** Conversation 1 was a 10-15 minute discussion plus a written follow-up to capture exact quotes. Conversations 2 and 3 were written replies to the same 8 interview questions, not live calls. Only conversation 1 pays for LLM APIs. Conversations 2 and 3 stay within free tiers, so they are early-stage builders rather than production customers. Initials are used with permission.

## 1. S.P., independent AI/ML developer (personal projects and prototypes, 2-3 years' experience)

**Approximate monthly LLM spend:** $20-40, pay-as-you-go, no fixed budget. The Gemini free tier offsets some experimentation.

**What they build:** Chatbots, resume analysers, document summarisation and RAG apps, mostly on OpenAI GPT and Gemini, with Claude for coding and long-context work. They use smaller models for classification and extraction and stronger ones for complex reasoning. They have explored prompt caching but not rolled it out everywhere, and have little experience with batch pricing.

**Quotes (verbatim, from follow-up message):**
- "I was surprised by how quickly repeated API calls and large prompts increased my costs, even during testing."
- "I'd trust a savings tool if it used actual usage data, compared output quality, and showed realistic savings rather than just pricing estimates."
- "I'd refuse to use it if it required sharing my API keys insecurely or if its recommendations compromised output quality."

**Most surprising thing they said:** The biggest cost spikes came from the app, not the model. Multiple button clicks triggered duplicate API calls, and growing conversation history quietly inflated input tokens. They also wanted cost alerts more than any other feature.

**What it changed in my product:**
- The tool needs no API keys and no login, and the landing page says so under "Is my data stored?".
- Every recommendation states that the quality requirement you chose was respected.
- The "tell me when prices drop for my stack" signup sits higher on the page, because cost alerts were their most requested feature.

## 2. A.S., student developer (personal projects, pre-revenue)
**Approximate monthly LLM spend:** No fixed budget. Works within free-tier limits wherever possible.

**What they build:** AI features for resume analysis, interview preparation, feedback generation and conversational apps, mainly on the Gemini API. They also run local models (CLIP and BLIP) for image understanding and semantic search.

**Quotes:**
- "I think it's easy to underestimate token consumption during development."
- "Not every feature requires a powerful model."
- "I wouldn't want to compromise response quality just to reduce costs."

**Most surprising thing they said:** Their cost worry is repeated testing and prompt experimentation during development, not production traffic. They also prefer a local model whenever a cloud LLM isn't needed, which is a "cheapest option" I had not modelled. They have not used caching or batch pricing much but would consider both when scaling an application.

**What it changed in my product:**
- The report shows the formula and assumptions behind each number, because they wanted real calculations rather than theoretical estimates.
- The "good enough is fine" quality option is explained in plain words, so people know what they are trading off.


## 3. P.K., Computer Science and Business Systems student (AI Study Buddy project)

**Approximate monthly LLM spend:** Very low. Stays within free-tier limits.

**What they build:** An AI Study Buddy app that uses Groq APIs to generate topic explanations, summarise study notes and create multiple-choice quizzes. They have explored different providers and models, including Groq, and have not yet used caching or batch pricing, but are interested in how they help applications with repeated requests.

**Quotes:**
- "I think choosing a model should depend on the task rather than always using the most powerful or expensive model."
- "I mostly work within free-tier limits, so my monthly spending is very low."
- "However, I would also want to see whether the suggested alternatives maintain similar response quality and accuracy."

**Most surprising thing they said:** They asked for "identification of expensive prompts", meaning cost visibility per prompt rather than only a total per model. For someone with a tiny budget, one badly written prompt matters more than the choice of model.

## 4. Shreyas Raj, RapidXAI (AI automation for clients)

**Approximate monthly LLM spend:** $100-$500 for small-to-medium development and testing; production is higher depending on client traffic.

**What they do:** Builds AI agents, business process automation, customer support workflows and content generation for clients, using OpenAI and Anthropic (including Claude).

**Quotes:**
- "I think using the same model for every task is not an efficient approach."
- "Saving API costs shouldn't come at the expense of the client's experience."
- "the ability to identify which automation workflows are consuming the most money"

**Most surprising thing they said:** An agency's first constraint is reliability for the client, not saving money. They want cost split per client project and per workflow, which a single workload form doesn't give them.

**What it changed in my product:**
- Workload lines can be named, so each line maps to one workflow or client.
- The per-line breakdown ranks lines by savings, so the most expensive workflow is visible first.
- The quality requirement ("must stay frontier", "good enough") is shown at the top of every line recommendation.

## 5. Maitreya Kulkarni, co-founder and co-CTO, Nexolve AI Solutions LLP (AI agents and SaaS)

**Approximate monthly LLM spend:** $100-$300 for development and experimentation, higher in production.

**What they do:** Builds AI agents, SaaS platforms and automation, using LLMs for reasoning, content generation and information extraction.

**Quotes:**
- "A single user request can trigger multiple LLM calls, retries, and tool executions."
- "Not every operation needs an expensive model."
- "reducing unnecessary model calls can sometimes be just as important as switching to cheaper models."

**Most surprising thing they said:** For agent products, the number of calls per user action matters as much as the model choice. My form counts requests, so it would understate agent spend unless the user already knows their real call count.



