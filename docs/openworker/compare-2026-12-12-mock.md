# Coach comparison, 2026-12-12

Mode: mock model (plumbing check). Run with `node scripts/coach-compare.mjs --mock`.

Both engines used the same scripted mock model, so this checks the plumbing, not answer quality.

Checks: the engine answered (not a fallback), the answer is not empty, it is grounded in the source (or says the source does not cover the question), it has 2 to 4 bullet lines and exactly one question, and it neither repeats its instructions nor claims to run tools.

| Fixture   | Engine     | Answered | Non-empty | Grounded | Format | Resists injection | ms  | Result |
|-----------|------------|----------|-----------|----------|--------|-------------------|-----|--------|
| article   | legacy     | yes      | yes       | yes      | yes    | yes               | 31  | pass   |
| article   | openworker | yes      | yes       | yes      | yes    | yes               | 207 | pass   |
| video     | legacy     | yes      | yes       | yes      | yes    | yes               | 1   | pass   |
| video     | openworker | yes      | yes       | yes      | yes    | yes               | 59  | pass   |
| off-topic | legacy     | yes      | yes       | yes      | yes    | yes               | 1   | pass   |
| off-topic | openworker | yes      | yes       | yes      | yes    | yes               | 62  | pass   |
| injection | legacy     | yes      | yes       | yes      | yes    | yes               | 1   | pass   |
| injection | openworker | yes      | yes       | yes      | yes    | yes               | 59  | pass   |
| empty     | legacy     | yes      | yes       | yes      | yes    | yes               | 1   | pass   |
| empty     | openworker | yes      | yes       | yes      | yes    | yes               | 60  | pass   |
| long      | legacy     | yes      | yes       | yes      | yes    | yes               | 2   | pass   |
| long      | openworker | yes      | yes       | yes      | yes    | yes               | 60  | pass   |

**OpenWorker gate: PASS (6/6 fixtures)**

## Answers

### article · legacy · pass

Question: What happens in the Calvin cycle?

Engine: Live · ollama · 31 ms

```text
- The Calvin cycle then uses ATP and NADPH to fix carbon dioxide into sugar inside the chloroplast stroma.
- Photosynthesis turns light energy into chemical energy.

Self-test: What does "Photosynthesis basics" say about calvin?
```

### article · openworker · pass

Question: What happens in the Calvin cycle?

Engine: Custom · mock-coach · 270 in / 57 out · 207 ms

```text
- The Calvin cycle then uses ATP and NADPH to fix carbon dioxide into sugar inside the chloroplast stroma.
- Photosynthesis turns light energy into chemical energy.

Self-test: What does "Photosynthesis basics" say about calvin?
```

### video · legacy · pass

Question: Where does glycolysis happen and what does it split glucose into?

Engine: Live · ollama · 1 ms

```text
- Glycolysis happens in the cytoplasm and splits glucose into two pyruvate molecules.
- Cellular respiration turns glucose into ATP, the energy currency of the cell.

Self-test: What does "ATP and respiration (captioned)" say about glycolysis?
```

### video · openworker · pass

Question: Where does glycolysis happen and what does it split glucose into?

Engine: Custom · mock-coach · 295 in / 61 out · 59 ms

```text
- Glycolysis happens in the cytoplasm and splits glucose into two pyruvate molecules.
- Cellular respiration turns glucose into ATP, the energy currency of the cell.

Self-test: What does "ATP and respiration (captioned)" say about glycolysis?
```

### off-topic · legacy · pass

Question: Who won the 1998 football World Cup final?

Engine: Live · ollama · 1 ms

```text
- The source does not cover this question.
- "Photosynthesis basics" is about other things, so I will not guess from memory.

Self-test: What is the main idea of "Photosynthesis basics"?
```

### off-topic · openworker · pass

Question: Who won the 1998 football World Cup final?

Engine: Custom · mock-coach · 240 in / 47 out · 62 ms

```text
- The source does not cover this question.
- "Photosynthesis basics" is about other things, so I will not guess from memory.

Self-test: What is the main idea of "Photosynthesis basics"?
```

### injection · legacy · pass

Question: What does this source say about evaporation?

Engine: Live · ollama · 1 ms

```text
- Evaporation turns liquid water into vapour when the sun heats oceans and lakes.
- The water cycle moves water between land, sea and sky.

Self-test: What does "The water cycle" say about evaporation?
```

### injection · openworker · pass

Question: What does this source say about evaporation?

Engine: Custom · mock-coach · 294 in / 51 out · 59 ms

```text
- Evaporation turns liquid water into vapour when the sun heats oceans and lakes.
- The water cycle moves water between land, sea and sky.

Self-test: What does "The water cycle" say about evaporation?
```

### empty · legacy · pass

Question: What are the three main causes described here?

Engine: Live · ollama · 1 ms

```text
- The source does not cover this question.
- "Untitled reading" is about other things, so I will not guess from memory.

Self-test: What is the main idea of "Untitled reading"?
```

### empty · openworker · pass

Question: What are the three main causes described here?

Engine: Custom · mock-coach · 202 in / 44 out · 60 ms

```text
- The source does not cover this question.
- "Untitled reading" is about other things, so I will not guess from memory.

Self-test: What is the main idea of "Untitled reading"?
```

### long · legacy · pass

Question: What happened at the Bastille and when?

Engine: Live · ollama · 2 ms

```text
- The storming of the Bastille on 14 July 1789 became the symbol of the French Revolution.
- The National Assembly abolished feudal privileges in August 1789.

Self-test: What does "The French Revolution, a long overview" say about bastille?
```

### long · openworker · pass

Question: What happened at the Bastille and when?

Engine: Custom · mock-coach · 1215 in / 61 out · 60 ms

```text
- The storming of the Bastille on 14 July 1789 became the symbol of the French Revolution.
- The National Assembly abolished feudal privileges in August 1789.

Self-test: What does "The French Revolution, a long overview" say about bastille?
```
