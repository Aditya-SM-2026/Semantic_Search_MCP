# Semantic Search MCP - Version 2 (Semantic Vector Cache)

## Overview

The initial version of this project implemented a semantic legal search pipeline using **Gemini AI** and the **Indian Kanoon Search API**.

The flow was simple:

```
User Query
      │
      ▼
Gemini AI
      │
Extract Keywords + Search Query
      │
      ▼
Indian Kanoon Search API
      │
      ▼
Return Legal Cases
```

Although this worked well, it had one major drawback.

Every single user request, even if it was semantically identical to a previous request, always triggered:

- A Gemini API call
- An Indian Kanoon Search API call

This resulted in:

- Increased response time
- Unnecessary API usage
- Faster consumption of Indian Kanoon API credits
- No reuse of previously retrieved legal information

For a production system expected to handle thousands of legal searches, this approach was not scalable.

---

# Problem Statement

Consider these two user queries.

### Query 1

```
Someone stabbed my brother during a fight.
```

### Query 2

```
A man attacked my brother with a knife.
```

Although both describe the same legal situation, the original architecture treated them as two completely different searches.

The system would perform:

```
Gemini
↓

Indian Kanoon

↓

Return Results
```

for **both** requests.

This means we were paying for two complete API pipelines even though the underlying legal research was nearly identical.

The same issue exists for many legal scenarios:

- Property fraud
- Cheque bounce
- Cyber fraud
- Medical negligence
- Domestic violence

Different users describe the same legal issue using different words.

The system had no memory of previous searches.

---

# Solution

To solve this problem, a **Semantic Vector Cache** was introduced using **Qdrant**.

Instead of directly calling Gemini for every request, the system first checks whether a semantically similar legal search already exists.

The new architecture is:

```
                  User Query
                       │
                       ▼
             Generate Query Embedding
                       │
                       ▼
                Qdrant Vector Search
                 ┌───────────────┐
                 │               │
          Cache Hit          Cache Miss
                 │               │
                 │          Gemini AI
                 │               │
                 │     Extract Keywords
                 │               │
                 │               ▼
                 │      Indian Kanoon Search
                 │               │
                 │               ▼
                 │      Store in Qdrant
                 │               │
                 └───────────────┘
                         │
                         ▼
                  Return Response
```

---

# How It Works

## Step 1

A user submits a natural language legal query.

Example:

```
Someone stabbed my brother during a fight.
```

---

## Step 2

The query is converted into a vector embedding using **FastEmbed**.

Embedding Model:

```
BAAI/bge-small-en-v1.5
```

---

## Step 3

The generated embedding is searched against Qdrant.

Qdrant returns the nearest semantic matches along with similarity scores.

Example:

```
Similarity = 0.892
```

---

## Step 4

If the similarity score is greater than the configured threshold,

```
CACHE_SIMILARITY_THRESHOLD
```

the cached response is returned immediately.

No external API calls are made.

---

## Step 5

If no sufficiently similar result exists,

the request follows the original pipeline.

```
Gemini

↓

Keyword Extraction

↓

Indian Kanoon Search

↓

Store Response in Qdrant

↓

Return Response
```

The newly retrieved legal research is now available for future users.

---

# Data Stored Inside Qdrant

Each cache entry stores:

- Original user query
- Embedding model
- Complete legal research response
- AI keywords
- Search query
- Indian Kanoon results
- Metadata
- Cache statistics

Example:

```
{
    id,
    originalQuery,
    response,
    metadata:
    {
        createdAt,
        lastAccessed,
        hitCount
    }
}
```

---

# Cache Metadata

Every response now contains cache information.

Example:

```
metadata:
{
    provider,
    model,
    executionTimeMs,

    cache:
    {
        hit,
        similarity,
        hitCount,
        cachedAt,
        lastAccessed
    }
}
```

This allows clients to immediately identify whether the response originated from the semantic cache or from a fresh API search.

---

# Structured Logging

Structured logging was introduced to simplify debugging and production monitoring.

Three cache events are logged.

### CACHE MISS

```
{
    event: "CACHE_MISS",
    query
}
```

---

### CACHE STORE

```
{
    event: "CACHE_STORE",
    query,
    totalResults,
    searchQuery
}
```

---

### CACHE HIT

```
{
    event: "CACHE_HIT",
    similarity,
    incomingQuery,
    matchedQuery,
    hitCount
}
```

This makes it easy to monitor cache behavior during development and production.

---

# Response Improvements

Previously, cached responses returned the original stored query.

Example:

```
Original Cached Query

↓

Someone stabbed my brother during a fight.
```

If another user searched

```
A man attacked my brother with a knife.
```

the response still displayed the original query.

This has been fixed.

The response now always reflects the **current user query** while internally reusing the cached legal research.

---

# Problems Faced During Development

Several challenges were encountered while implementing semantic caching.

## 1. Embedding Model Selection

Choosing a lightweight embedding model that provides good semantic similarity while maintaining low inference time.

Selected:

```
BAAI/bge-small-en-v1.5
```

---

## 2. Qdrant Integration

Initial collection creation, payload storage, vector search, and similarity retrieval required careful implementation and testing.

---

## 3. TypeScript Type Safety

The Qdrant SDK returns generic payload types.

Additional interfaces and casting were required to provide strongly typed cache responses.

---

## 4. Similarity Threshold Tuning

Finding an appropriate similarity threshold was one of the most important challenges.

A threshold that is too high causes unnecessary cache misses.

A threshold that is too low may return unrelated legal cases.

Multiple benchmark scenarios were executed to determine a practical threshold.

---

## 5. Semantic Validation

The cache was validated using multiple paraphrased legal queries.

Example:    

```
Someone stabbed my brother during a fight.

↓

A man attacked my brother with a knife.
```

Similarity:

```
0.892
```

Result:

```
CACHE HIT
```

This demonstrated that semantic retrieval was functioning correctly.

---

# Benefits of Semantic Caching

- Significant reduction in Indian Kanoon API usage
- Reduced Gemini API calls
- Lower response latency for repeated legal concepts
- Better scalability
- Lower operational costs
- Reuse of previously retrieved legal research
- Incrementally growing legal knowledge base

As more users interact with the system, the cache naturally expands and increases the probability of future cache hits.

---

# Final Architecture

```
                     User Query
                          │
                          ▼
                 Generate Embedding
                          │
                          ▼
                    Qdrant Search
                  ┌──────────────┐
                  │              │
            CACHE HIT      CACHE MISS
                  │              │
                  │         Gemini AI
                  │              │
                  │      Keyword Extraction
                  │              │
                  │              ▼
                  │     Indian Kanoon Search
                  │              │
                  │              ▼
                  │      Store in Qdrant
                  │              │
                  └──────────────┘
                          │
                          ▼
                  Return Legal Cases
```

---

# Outcome

The project has evolved from a simple semantic legal search tool into a **production-oriented intelligent legal search system** capable of:

- Understanding natural language legal queries
- Performing semantic legal research
- Avoiding redundant API calls
- Reusing previous legal searches through vector similarity
- Continuously expanding its searchable legal knowledge base over time

This semantic caching layer significantly improves performance, scalability, and cost efficiency while preserving the quality of legal search results.