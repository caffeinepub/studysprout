# StudySprout

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Email/password authentication with session management
- User profile with credit balance (starts at 10 credits on signup)
- Answer evaluation flow: upload handwritten image, enter question, select marks (10/15/20), submit
- Dummy AI evaluation engine (simulates OpenAI Vision + UPSC rubric scoring) — returns mocked scores for MVP, real API keys inserted later
- Evaluation result: marks awarded, rubric breakdown (Relevance, Structure, Dimensions, Examples, Analytical depth), model answer, cosine similarity score, alignment label
- Credit deduction (10 credits per evaluation) before calling AI; refund on failure
- Evaluation history dashboard: remaining credits, list of past submissions, expandable detail view
- Buy credits page: purchase 50 credits minimum via dummy Stripe checkout (real keys inserted later)
- Blob storage for uploaded answer images
- Minimal academic UI: neutral palette, clean typography, no animations

### Modify
- Nothing (new project)

### Remove
- Nothing (new project)

## Implementation Plan
1. Select components: authorization, blob-storage, stripe
2. Generate Motoko backend with:
   - User profiles (credits field, default 10)
   - Evaluation records (question, image ref, marks selected, rubric scores, model answer, similarity, alignment, timestamp)
   - submitEvaluation(imageId, question, maxMarks) → deduct credits, run dummy eval, store result
   - getHistory() → list of user's evaluations
   - getCredits() → current balance
   - buyCredits(paymentRef) → add 50 credits, store payment record
   - Dummy eval logic: generates plausible rubric scores summing to ~80-90% of maxMarks, returns mock model answer and similarity score
3. Frontend pages:
   - /login and /signup
   - /dashboard: credits display + evaluation history list with expandable rows
   - /evaluate: image upload, question input, marks selector, submit button, result display
   - /buy-credits: credit package display, dummy Stripe checkout button
