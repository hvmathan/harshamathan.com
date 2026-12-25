---
title: "AWS RE:Invent 2024 — Utility Computing"
description: "The Monday Night Live session at AWS re:Invent 2024, hosted by Peter DeSantis, featured major advancements across AWS infrastructure and services, emphasizing performance,…"
date: "2024-12-03T10:58:48.000Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/aws-re-invent-2024-utility-computing-e77059b4f3e9"
canonicalUrl: "https://medium.com/@harshavignesh1/aws-re-invent-2024-utility-computing-e77059b4f3e9"
readingTime: 2
draft: false
imported: true
---
The **Monday Night Live session** at AWS re:Invent 2024, hosted by Peter DeSantis, featured major advancements across AWS infrastructure and services, emphasizing performance, efficiency, and sustainability.

This blog emphasises on the below concepts

> Trainium 2

> Graviton3 and Graviton4

> Llama 3.2

> Anthropics

![](/images/posts/aws-re-invent-2024-utility-computing/62e4892934.png)

There was significant discussion around **AWS Trainium**, a custom-built AI accelerator designed by AWS for high-performance training of machine learning models, particularly in generative AI and large language models (LLMs). Trainium aims to address the increasing demand for cost-effective and efficient infrastructure for training complex AI models at scale.

![Trianium chip](/images/posts/aws-re-invent-2024-utility-computing/8abe043c78.png)
*Trianium chip*

Trainium 2, Amazon’s second-generation AI accelerator, was announced as a major upgrade designed to improve machine learning model training efficiency. Building on the capabilities of the original Trainium, Trainium 2 offers enhanced support for lower-precision data types like FP8, FP16, and BF16, essential for large-scale AI workloads. It significantly boosts training performance, with reports suggesting a 4x improvement over the first generation for specific tasks​

![](/images/posts/aws-re-invent-2024-utility-computing/e850840d2a.png)

![](/images/posts/aws-re-invent-2024-utility-computing/2c99704897.png)

**Graviton3e Processors:**

-   These ARM64 processors are designed for high-performance computing (HPC), offering up to a 60% performance improvement over comparable x86 processors. This new iteration targets floating-point and vector math-intensive applications.

![](/images/posts/aws-re-invent-2024-utility-computing/f7f0a72492.png)

![](/images/posts/aws-re-invent-2024-utility-computing/273d747352.png)

**AWS Lambda SnapStart:**

A new feature for Java-based Lambda functions, SnapStart reduces cold start latency by up to 90% using Firecracker snapshotting. This feature is designed for serverless applications where minimizing latency is critical.

![](/images/posts/aws-re-invent-2024-utility-computing/c229b86b92.png)

There was a significant focus on the advancements of large language models (LLMs) such as Anthropics’ Claude models and Meta’s Llama models within Amazon Bedrock.

### Llama 3.2 Integration

Meta’s latest Llama 3.2 models, now available on Bedrock, were a key topic of discussion. These models bring groundbreaking capabilities, such as multimodal support, enabling text and high-resolution image processing. They range from lightweight 1B and 3B models for edge devices to larger 11B and 90B models designed for complex tasks like image reasoning and sophisticated NLP applications. Notable enhancements in Llama 3.2 include improved efficiency for AI workloads and reduced latency, making it versatile for diverse use cases like customer support, creative content, and multilingual processing. The addition of vision tasks to the Llama models represents a significant evolution, combining text and image understanding for advanced applications.

![](/images/posts/aws-re-invent-2024-utility-computing/115c0dfcf3.png)

### Anthropics on Bedrock

Anthropics’ Claude models, particularly Claude 3, were highlighted for their capabilities in safe and responsible generative AI development. These models emphasize transparency, safety, and user control, making them suitable for applications requiring sensitive data handling. Claude models are used extensively for content summarization, creative writing, and enterprise AI solutions, integrating seamlessly into Bedrock for custom AI deployment scenarios.

![](/images/posts/aws-re-invent-2024-utility-computing/f896f911f4.png)

I will be closely wathcing the subsequent innovations and discussion as well from AWS perspective and see what we can inherit and learn from it. I will keep updating the blogs as they comeby.

Let me know how excited you are and if you are part of it as well. In my experience RE\_Invent something one should never miss.

Thank you,

Harsha
