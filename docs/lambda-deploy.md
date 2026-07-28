# Deploying to AWS Lambda (with GitHub Actions CI/CD)

This server deploys to AWS Lambda as a **container image**, fronted by an
**API Gateway HTTP API**, with **Qdrant Cloud** as the vector store and
**Gemini embeddings** for the cache. Every `git push` to `main` rebuilds and
redeploys the function automatically via GitHub Actions + OIDC.

The app runs unchanged behind the **AWS Lambda Web Adapter** — it keeps using
the existing `Bun.serve()` HTTP transport; the adapter translates API Gateway
events into localhost HTTP calls.

---

## 0. What each piece does

| Component | Purpose |
|---|---|
| `Dockerfile.lambda` | Builds the Lambda container image (Bun + Web Adapter) |
| `.github/workflows/deploy.yml` | Builds image → ECR → updates Lambda on push |
| `scripts/init-qdrant.ts` | One-off: creates the Qdrant collection with the right dimension |
| `src/index.ts` | Detects Lambda and runs the HTTP transport (stateless sessions) |

---

## 1. Qdrant Cloud (vector store)

1. Sign up at https://cloud.qdrant.io → create a free cluster.
2. Note the **cluster URL** (`https://xxxx.aws.cloud.qdrant.io:6333`) and an
   **API key**.
3. Create a collection with the dimension matching your embedding model:

   ```bash
   bun run scripts/init-qdrant.ts
   # with env set:
   #   QDRANT_URL=<cluster url>
   #   QDRANT_API_KEY=<key>
   #   VECTOR_COLLECTION=legal_cases_gemini
   #   EMBEDDING_PROVIDER=gemini
   #   EMBEDDING_MODEL=gemini-embedding-001
   #   EMBEDDING_DIMENSION=3072
   ```

   **Important:** `EMBEDDING_DIMENSION` MUST match the model:
   - `gemini-embedding-001` → 3072
   - `Xenova/all-MiniLM-L6-v2` (local) → 384

   If you ever switch embedding providers, **recreate the collection** (delete +
   re-run the script) — Qdrant won't resize an existing collection.

   If a collection already exists with the wrong dimension, use `--force` to
   recreate it:

   ```bash
   bun run scripts/init-qdrant.ts --force
   ```

---

## 2. ECR repository

```bash
export AWS_REGION=ap-south-1
aws ecr create-repository --repository-name semantic-search-mcp
# Note the repositoryUri from the output -> this is $ECR_URI
```

---

## 3. Lambda function (container image)

Create the function first with a placeholder image, then let CI update it.

```bash
export AWS_REGION=ap-south-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export ECR_URI=$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/semantic-search-mcp
export LAMBDA_NAME=semantic-search-mcp

# Create function pointing at the ECR image (build/push once, or let CI do it).
aws lambda create-function \
  --function-name "$LAMBDA_NAME" \
  --package-type Image \
  --code ImageUri=$ECR_URI:latest \
  --role arn:aws:iam::$ACCOUNT_ID:role/lambda-exec-role \
  --timeout 60 \
  --memory-size 1024 \
  --environment Variables={
    GEMINI_API_KEY=...,INDIAN_KANOON_API_KEY=...,
    QDRANT_URL=https://xxxx.aws.cloud.qdrant.io:6333,
    QDRANT_API_KEY=...,
    MCP_TRANSPORT=http,
    EMBEDDING_PROVIDER=gemini,
    EMBEDDING_MODEL=gemini-embedding-001,
    EMBEDDING_DIMENSION=3072,
    VECTOR_COLLECTION=legal_cases_gemini,
    CACHE_SIMILARITY_THRESHOLD=0.85,
    LLM_PROVIDER=gemini,
    MODEL=gemini-2.5-flash
  }
```

The Lambda **execution role** (`lambda-exec-role`) needs at minimum
`AWSLambdaBasicExecutionRole` (for CloudWatch logs). Create it if it doesn't exist:

```bash
aws iam create-role --role-name lambda-exec-role \
  --assume-role-policy-document file://docs/lambda-trust.json
aws iam attach-role-policy --role-name lambda-exec-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
```

`docs/lambda-trust.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "lambda.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

> Prefer storing secrets in **AWS Secrets Manager / SSM Parameter Store** and
> referencing them, rather than inline env vars. The inline form above is for
> a quick first deploy.

---

## 4. API Gateway HTTP API (the MCP endpoint)

```bash
export AWS_REGION=ap-south-1
export LAMBDA_NAME=semantic-search-mcp
export LAMBDA_ARN=$(aws lambda get-function-configuration \
  --function-name "$LAMBDA_NAME" --query FunctionArn --output text)
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

# Create the HTTP API
export API_ID=$(aws apigatewayv2 create-api \
  --name semantic-search-mcp \
  --protocol-type HTTP \
  --target arn:aws:apigateway:$AWS_REGION:lambda:path/2015-03-31/functions/$LAMBDA_ARN/invocations \
  --query ApiId --output text)

# Allow API Gateway to invoke the Lambda
aws lambda add-permission \
  --function-name "$LAMBDA_NAME" \
  --statement-id apigw-invoke \
  --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$AWS_REGION:$ACCOUNT_ID:$API_ID/*/*"

# Deploy a stage
aws apigatewayv2 create-deployment --api-id "$API_ID" --stage-name "\$default"

echo "MCP endpoint: https://$API_ID.execute-api.$AWS_REGION.amazonaws.com/mcp"
```

Point your MCP client at that `/mcp` URL. Health check: `GET /health`.

---

## 5. GitHub Actions — OIDC role + secrets

### 5a. IAM OIDC provider for GitHub (one-time)

```bash
export AWS_REGION=ap-south-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export GH_REPO=Aditya-SM-2026/Semantic_Search_MCP

# Create the OIDC provider (idempotent if it already exists)
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com \
  --thumbprint-list 6938fd4d98bab03faadb97b3439fbdc436028d1f
```

### 5b. Deploy role the workflow assumes

`docs/github-deploy-trust.json` (scoped to your repo + main branch):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": "repo:Aditya-SM-2026/Semantic_Search_MCP:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
sed -i "s/ACCOUNT_ID/$ACCOUNT_ID/" docs/github-deploy-trust.json

aws iam create-role --role-name github-deploy-role \
  --assume-role-policy-document file://docs/github-deploy-trust.json
```

`docs/github-deploy-policy.json` (least privilege: ECR push + Lambda update):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:InitiateLayerUpload",
        "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload",
        "ecr:PutImage",
        "ecr:BatchGetImage",
        "ecr:DescribeImages",
        "ecr:DescribeRepositories"
      ],
      "Resource": "arn:aws:ecr:ap-south-1:ACCOUNT_ID:repository/semantic-search-mcp"
    },
    {
      "Effect": "Allow",
      "Action": [
        "lambda:UpdateFunctionCode",
        "lambda:GetFunction",
        "lambda:ListTagsForResource"
      ],
      "Resource": "arn:aws:lambda:ap-south-1:ACCOUNT_ID:function:semantic-search-mcp"
    }
  ]
}
```

```bash
sed -i "s/ACCOUNT_ID/$ACCOUNT_ID/" docs/github-deploy-policy.json
aws iam put-role-policy --role-name github-deploy-role \
  --policy-name github-deploy-policy \
  --policy-document file://docs/github-deploy-policy.json

echo "Role ARN: arn:aws:iam::$ACCOUNT_ID:role/github-deploy-role"
```

### 5c. GitHub repo secrets

In the repo **Settings → Secrets and variables → Actions → New repository secret**:

| Secret name | Value |
|---|---|
| `AWS_DEPLOY_ROLE_ARN` | `arn:aws:iam::<acct>:role/github-deploy-role` |
| `AWS_REGION` | `ap-south-1` |
| `ECR_REPO` | `semantic-search-mcp` |
| `LAMBDA_FUNCTION_NAME` | `semantic-search-mcp` |

Now `git push origin main` triggers the workflow: build → ECR → Lambda update.

---

## 6. Local testing (unchanged)

None of the above affects local dev. Defaults preserve current behavior:

```bash
bun run dev          # MCP_TRANSPORT=stdio (default) — MCP Inspector / stdio
MCP_TRANSPORT=http bun run dev   # local HTTP server for testing
```

Local embedding stays the HuggingFace ONNX model (`EMBEDDING_PROVIDER=local`,
384 dims) — no new env vars needed locally. Scripts moved to `scripts/`:

```bash
bun run scripts/test-research.ts
bun run scripts/test-cache-flow.ts
bun run scripts/test-vector.ts
```

---

## 7. Known limitations on Lambda

- **No SSE streaming for notifications.** Lambda returns one buffered response
  per invocation, so MCP streaming notifications won't stream. Single-call tool
  requests (`search_legal_cases`) work normally. The Web Adapter handles a
  normal JSON-RPC request/response fine.
- **Cold start.** First invocation after idle spins up the container. Add
  **provisioned concurrency** if latency matters.
- **Session statelessness.** Sessions can't persist across Lambda instances, so
  the transport runs stateless on Lambda (`sessionIdGenerator: undefined`).