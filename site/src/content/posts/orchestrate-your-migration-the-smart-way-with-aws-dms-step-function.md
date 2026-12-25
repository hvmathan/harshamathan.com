---
title: "Orchestrate your migration the smart way with AWS DMS + Step Function"
description: "Are you planning to migrate data from a legacy database to a new one, like Snowflake? AWS offers the Database Migration Service (DMS)…"
date: "2024-08-07T16:05:56.029Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/orchestrate-your-migration-the-smart-way-with-aws-dms-step-function-5ba28c6daf54"
canonicalUrl: "https://medium.com/@harshavignesh1/orchestrate-your-migration-the-smart-way-with-aws-dms-step-function-5ba28c6daf54"
readingTime: 2
draft: false
imported: true
---
Are you planning to migrate data from a legacy database to a new one, like Snowflake? AWS offers the Database Migration Service (DMS), which seamlessly assists in migrating data. DMS provides flexibility to perform full-load, Change Data Capture (CDC), or apply transformations based on your organization’s needs.

I’ve previously written articles to address challenges when building DMS for endpoints and instance creation. In this blog, I’ll share how you can orchestrate your pipeline, especially when using DMS. As you may know, AWS DMS doesn’t provide built-in functionality to schedule your replication instances or an API to call your replication instance, which would trigger all associated replication tasks.

**Scenario:**

Imagine you’ve created a replication instance with 50+ replication tasks. What’s the best way to orchestrate them?

![](/images/posts/orchestrate-your-migration-the-smart-way-with-aws-dms-step-function/e85d831fe1.png)

For a few tasks, you can use the API call `start-replication-task <arn>` to trigger each task individually. But if you need to trigger 50+ tasks under the same replication instance, the process can be cumbersome. Unfortunately, AWS doesn't currently offer a straightforward command like `start-replication-instance <arn>` to simplify this process.

> **Wish there is a straightforward way in AWS like** `**start-replication-instance <arn>**`**to get our life easier but at the time of writing this blog, we don't have this functionality.**

![High-level overview of Orchestration](/images/posts/orchestrate-your-migration-the-smart-way-with-aws-dms-step-function/3022ed2896.png)
*High-level overview of Orchestration*

#### Orchestration Strategy

The best approach is to leverage the `describeReplicationTasks <arn>` API, which provides complete metadata for the replication instance, including associated tasks. You can then extract the replication task ARNs and use the `start-replication-task <arn>` API to trigger them.

You can achieve this using AWS services like EventBridge, Step Functions, and AWS Batch. However, I found Step Functions to be the most suitable approach for my use case.

### Using Step Functions for Orchestration

Here’s how you can start your tasks all at once without manual intervention:

1.  **Create State Machines in Step Functions:**

![Step Functions — create state machine](/images/posts/orchestrate-your-migration-the-smart-way-with-aws-dms-step-function/5d6371b4ad.png)
*Step Functions — create state machine*

**2\. Design the State Machine:**

![Design the state machine](/images/posts/orchestrate-your-migration-the-smart-way-with-aws-dms-step-function/71ec006a26.png)
*Design the state machine*

Use the following JSON code to perform these steps:

-   Describe the replication instance by providing your ARN.
-   Get the associated replication task ARNs.
-   Trigger these task ARNs iteratively.

```json
{
  "Comment": "Step Function to get DMS replication tasks ARNs for a given replication instance ARN and trigger each task",
  "StartAt": "DescribeReplicationTasks",
  "States": {
    "DescribeReplicationTasks": {
      "Type": "Task",
      "Resource": "arn:aws:states:::aws-sdk:databasemigration:describeReplicationTasks",
      "Parameters": {
        "Filters": [
          {
            "Name": "replication-instance-arn",
            "Values": [
              "<specify your arn here>"
            ]
          }
        ]
      },
      "ResultPath": "$.tasks",
      "Next": "ExtractTaskArns"
    },
    "ExtractTaskArns": {
      "Type": "Pass",
      "Parameters": {
        "TaskArns.$": "$.tasks.ReplicationTasks[*].ReplicationTaskArn"
      },
      "ResultPath": "$.taskArns",
      "Next": "RunReplicationTasks"
    },
    "RunReplicationTasks": {
      "Type": "Map",
      "ItemsPath": "$.taskArns.TaskArns",
      "Iterator": {
        "StartAt": "StartReplicationTask",
        "States": {
          "StartReplicationTask": {
            "Type": "Task",
            "Resource": "arn:aws:states:::aws-sdk:databasemigration:startReplicationTask",
            "Parameters": {
              "ReplicationTaskArn.$": "$",
              "StartReplicationTaskType": "reload-target"
            },
            "End": true
          }
        }
      },
      "End": true
    }
  }
}
```

This will help you trigger all associated tasks of that replication instance. You can also control the number of tasks executed concurrently by setting the concurrency level.

This blog helps you dynamically orchestrate your DMS tasks more efficiently, without manually specifying all task ARNs.

Let me know if you have any queries or feedback.

Cheers,

Harsha

#aws #dms #StepFunctions
