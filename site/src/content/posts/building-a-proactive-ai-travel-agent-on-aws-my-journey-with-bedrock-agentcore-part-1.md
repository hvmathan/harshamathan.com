---
title: "Building a Proactive AI Travel Agent on AWS: My Journey with Bedrock AgentCore (Part 1)"
description: "AWS recently introduced Bedrock AgentCore, a powerful new capability packed with exciting features. Before diving into development, I highly recommend watching the official AWS…"
date: "2025-09-01T17:06:43Z"
updated: "2025-09-02T03:41:34Z"
tags: ["aws","genai"]
source: "devto"
originalUrl: "https://dev.to/aws-builders/building-a-proactive-ai-travel-agent-on-aws-my-journey-with-bedrock-agentcore-part-1-36c7"
canonicalUrl: "https://dev.to/aws-builders/building-a-proactive-ai-travel-agent-on-aws-my-journey-with-bedrock-agentcore-part-1-36c7"
readingTime: 3
series: "Building a Proactive AI Travel Agent on AWS Bedrock AgentCore"
seriesPart: 1
draft: false
imported: true
---
##  Introduction: The Vision of an Intelligent Travel Concierge

AWS recently introduced Bedrock AgentCore, a powerful new capability packed with exciting features. Before diving into development, I highly recommend watching the official AWS YouTube walkthrough on Bedrock AgentCore to gain a solid understanding of its core concepts and potential.

This is **Part 1** of a series documenting my journey: from a foundational prototype to a sophisticated, multi-agent system on AWS.

Amazon Bedrock AgentCore covers the following components: 

- Runtime
- Gateway 
- Memory
- Identity 
- Tools 
- Observability

This blog focuses exclusively on the **_Runtime_**.

In this installment, I focused on the first goal: **get a foundational agent running** using **Amazon Bedrock AgentCore**.

---

##  Phase 1: Laying the Foundation

Before booking flights or planning itineraries, I needed:

- A **secure, scalable runtime** to host the AI agent.
- A **clean abstraction** to communicate with a Large Language Model (LLM).
- A **simple HTTP interface**, so future systems can invoke it cleanly.

Enter **Amazon Bedrock AgentCore**—a serverless agent runtime that handles the scaffolding: scaling, security, endpoints, and more. This frees me to concentrate on the actual logic of the agent, not infrastructure plumbing.

---

##  The Tools of the Trade

For this phase, I’m using:

- **Amazon Bedrock AgentCore** – the serverless Agent runtime on AWS.
- **Strands Agent framework** – makes wrapping LLM calls in “agents” easy.
- **Anthropic Claude** – the conversational foundation model accessible via Bedrock.
- **Python 3.10+** – the language for my agent code.

---

##  Getting Started: Step-by-Step

### Step 1. Environment Setup

1. Ensure your AWS account is provisioned for **Bedrock** and **AgentCore** in a supported region (e.g., `us-east-1`, `us-west-2`).
2. Run `aws configure` to set up your credentials.
3. In a terminal, create a Python virtual environment (optional but recommended)
4. Install the required packages:

`pip install bedrock-agentcore strands-agents bedrock-agentcore-starter-toolkit`

### Step 2. Write the Agent (my_agent.py)

Create a file named my_agent.py and paste in this code:

```
from bedrock_agentcore import BedrockAgentCoreApp
from strands import Agent

# Initialize the AgentCore application
app = BedrockAgentCoreApp()

# Initialize the agent to use a specific model
agent = Agent(
    model="anthropic.claude-3-sonnet-20240229-v1:0"  # Use a model ID you have access to
)

@app.entrypoint
def invoke(payload):
    """
    Entrypoint for AgentCore: receives JSON payload, invokes LLM, returns response.
    Expecting payload like: {"prompt": "Your prompt here"}
    """
    user_message = payload.get("prompt", "Hello! How can I help you today?")
    result = agent(user_message)
    return {"result": result.message}

if __name__ == "__main__":
    app.run()  # Starts local server (default: http://127.0.0.1:8080)
```
I have hardcoded the agent here otherewise by default, the strands.Agent() in your my_agent.py uses a default LLM (Anthropic Claude 4.0) through Amazon Bedrock.

Also, please double check on the below settings before executig the code.

_Model access must be granted_

- You need to go to the AWS Management Console → Amazon Bedrock → Model access, and explicitly enable Claude 4.0 (or whichever model you want).

I was struck at point for a while as Claude 4 was not provisioned to my account and hence I ended up in hardcoding to another version. 

The below screenshots shows on how to obtain access to Claude 4.0 model.

_Your AWS user/role must have the right permissions
You need to attach the following managed policies (as per quickstart):_

1. AmazonBedrockFullAccess
2. BedrockAgentCoreFullAccess



![Image description](/images/posts/building-a-proactive-ai-travel-agent-on-aws-my-journey-with-bedrock-agentcore-part-1/fdc4617607.png)



![Image description](/images/posts/building-a-proactive-ai-travel-agent-on-aws-my-journey-with-bedrock-agentcore-part-1/2d634f730f.png)




-
### Step 3. Run the Agent Locally

Start the agent:

```python my_agent.py```


You should see:

```INFO:     Uvicorn running on http://127.0.0.1:8080 (Press CTRL+C to quit)```

### Step 4. Test the Agent with a Prompt

```
Invoke-WebRequest -Uri "http://localhost:8080/invocations" `
    -Method POST `
    -ContentType "application/json" `
    -Body '{"prompt": "Plan a 3-day trip to Goa!"}'

```
You should get a JSON response:

```

{
  "result": {
    "role": "assistant",
    "content": [
      {
        "text": "Here's a suggested 3-day itinerary for a trip to Goa..."
      }
    ]
  }
}


```

Thats it! Your AgentCore-backed agent is up and responding to real prompts.

The AgentCore approach wraps your logic inside a server that stays alive, waits for prompts, and returns model outputs—making it production-ready and extensible for multi-agent orchestration.

## What’s Next?

So far, we have:

Built a living agent service backed by an LLM.

Wrapped it in a clean, HTTP-accessible interface via AgentCore.

✅ Runtime
Gateway
Memory
Identity
Tools
Observability

Next: Phase 2! I’ll introduce real-world capabilities—connecting the agent to travel APIs via Amazon Bedrock AgentCore Gateway so it can start retrieving flights, hotels, and more. Stay tuned for that in the next post of this series.


Thank you,
Harsha
