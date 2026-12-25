---
title: "What is Pagination & how can you leverage it in AWS Step Function"
description: "This is an extension of thishttps://docs.google.com/forms/d/e/1FAIpQLSeAEaj-l6dfvJ-yFEf3ckh7fDmuoqxENaM-Ydzdvqk-bQvHmg/viewform?usp=sflink blog, here I would like to share what…"
date: "2024-08-17T09:42:14.000Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/what-is-pagination-how-can-you-leverage-it-in-aws-step-function-f8b18e4db274"
canonicalUrl: "https://medium.com/@harshavignesh1/what-is-pagination-how-can-you-leverage-it-in-aws-step-function-f8b18e4db274"
readingTime: 3
draft: false
imported: true
---
![](/images/posts/what-is-pagination-and-how-can-you-leverage-it-in-aws-step-function/9866e22886.jpeg)

This is an extension of [this](https://docs.google.com/forms/d/e/1FAIpQLSeAEaj-l6dfvJ-yFEf3ckh7fDmuoqxENaM-Ydzdvqk-bQvHmg/viewform?usp=sf_link) blog, here I would like to share what is Pagination — why this concept is very important in every development lifecycle and its use cases esp. in AWS step fns.

Pagination is a common concept in programming, especially in contexts where large sets of data need to be displayed or processed in manageable chunks. Pagination involves dividing a large dataset into smaller parts, or “pages,” and allowing users or systems to navigate through these pages sequentially or directly access a specific page.

### Common Use Cases for Pagination:

-   **Web Applications:** When displaying lists of items like products, search results, or blog posts, pagination allows users to view a subset of items at a time instead of loading the entire list, which could be overwhelming and slow down the page.
-   **APIs:** When retrieving data from a server, APIs often return data in paginated form to limit the amount of data sent in a single response, reducing load on both the server and the client.
-   **Databases:** When querying large datasets, pagination can help manage memory and performance by fetching data in smaller, more efficient chunks.

### Example Implementations:

-   **Offset-Based Pagination:** A common technique where you specify an offset (the starting point) and a limit (the number of items to return) in your query. For example, LIMIT 10 OFFSET 20 in SQL returns 10 items starting from the 21st item.
-   **Cursor-Based Pagination:** Instead of using offsets, a cursor (a unique identifier for each item) is used to fetch the next set of items, which is more efficient for large datasets.
-   **Page Numbering:** Another simple method where users or systems request specific pages by number, like “Page 1” or “Page 2.”

In the case of Step Function — assume a scenario where you want to gather information for more than 100+ API calls. If you want to retrieve all these in one single shot, almost alwasy you will land in memory issues resulting in your Orchestration to fail. In order to overcome this limitation we use Pagination.

Once Pagination is enabled, we set how many API responses we can get for a single call (Min — 20 calls) and fetch the details you want for your process.

Say for example you are making an API call from Step fn to get all the replication tasks that are running under a specific replication instance that is running in DMS. You fire the below API call.

```
"DescribeReplicationTasksNextPage": {      "Type": "Task",      "Resource": "arn:aws:states:::aws-sdk:databasemigration:describeReplicationTasks",      "Parameters": {        "Filters": [          {            "Name": "replication-instance-arn",            "Values": [              "arn:aws:dms:us-east-1:123445677:rep:abcdefghijklmn"            ]          }        ]      }
```

the response would be verbose with all artifacts related each and every task under that replication instance.

![Traditional way of calling APIs beyond limit resulting in error](/images/posts/what-is-pagination-and-how-can-you-leverage-it-in-aws-step-function/3392453232.png)
*Traditional way of calling APIs beyond limit resulting in error*

However, if you’re only interested in retrieving the replication task ARNs, the rest of the information in the response is irrelevant. Currently, there isn’t an option to fetch only the ARNs directly. As a result, we have to filter out the ARNs after receiving the entire response, which can lead to memory issues. To avoid this, we need to ensure that the requests are made in smaller chunks rather than all at once.

```
"DescribeReplicationTasksNextPage": {      "Type": "Task",      "Resource": "arn:aws:states:::aws-sdk:databasemigration:describeReplicationTasks",      "Parameters": {        "Filters": [          {            "Name": "replication-instance-arn",            "Values": [              "arn:aws:dms:us-east-1:123455667788:rep:abcdefghijklmn"            ]          }        ],        "MaxRecords": 20,        "Marker.$": "$.Marker"      },      "ResultPath": "$.tasks",      "Next": "CheckIfMarkerExists"
```

Below is the summarization of the everything we disuccessed so far..

![Step Fn with Pagination](/images/posts/what-is-pagination-and-how-can-you-leverage-it-in-aws-step-function/0bc83f00da.png)
*Step Fn with Pagination*

Amazon Web Services is the go-to solution for this type of migration or replication, and I hope the above article helps you make the most of AWS and its capabilities. If you encounter any challenges, feel free to reach out — I’m happy to assist!

Reference :

[DescribeReplicationTasks](https://docs.aws.amazon.com/dms/latest/APIReference/API_DescribeReplicationTasks.html)

[https://github.com/iann0036/aws-pagination-rules/blob/master/README.md](https://github.com/iann0036/aws-pagination-rules/blob/master/README.md)

#AWSalltheway #aws #stepfunctions #DMS
