---
title: "A Request to AWS: Streamlining DMS for Multi-Database Migrations"
description: "As you might have gathered from my recent posts, I’ve been diving deeper into database migrations from legacy systems to Snowflake using AWS’s Database Migration Service DMS.…"
date: "2024-11-10T06:45:23.000Z"
tags: ["aws-dms","aws","aws-dms-to-s3"]
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/a-request-to-aws-streamlining-dms-for-multi-database-migrations-775509f11a26"
canonicalUrl: "https://medium.com/@harshavignesh1/a-request-to-aws-streamlining-dms-for-multi-database-migrations-775509f11a26"
readingTime: 2
draft: false
imported: true
---
![](/images/posts/a-request-to-aws-streamlining-dms-for-multi-database-migrations/1f645945cb.jpeg)

As you might have gathered from my recent posts, I’ve been diving deeper into database migrations from legacy systems to Snowflake using AWS’s Database Migration Service (DMS). While DMS is a powerful tool that can handle both full load and Change Data Capture (CDC) tasks with ease, there’s certainly room for improvement — especially for companies like ours migrating extensive, multi-database environments.

Recently, I successfully migrated a single database to Snowflake using DMS. However, when scaling up to replicate all tables from 100 databases, a limitation became apparent. I have 100 databases hosted on the same SQL Server cluster, and I need to replicate tables from each of them. My initial plan was to set up a single source endpoint and create multiple tasks — one for each database — to manage these replications in an organized manner.

![](/images/posts/a-request-to-aws-streamlining-dms-for-multi-database-migrations/24ed5e712b.jpeg)

However, I soon realized that DMS doesn’t support this kind of streamlined setup. Instead of a single endpoint, I’m required to create individual endpoints for each of the 100 databases, even though they share the same SQL Server cluster. This approach not only increases operational complexity but also introduces several challenges:

### The Disadvantages of the Current Setup

1.  **Cluttered Environment**: Managing 100 endpoints is not only challenging but also unnecessary, as one endpoint should ideally suffice for a single cluster.
2.  **Significant Code Overhaul**: Our DevOps pipeline requires substantial modifications to accommodate these endpoints, which increases the development effort and code complexity.
3.  **Extended Pipeline Execution Time**: With each database having its own endpoint, the execution time for our pipeline tasks has grown, adding delays to our migration process.

These limitations could be mitigated with a more flexible DMS design that allows a single endpoint to cover multiple databases on the same cluster. By adopting this approach, AWS could enable faster, simpler migrations, enhancing DMS’s effectiveness for large-scale, multi-database migrations.

I’m hopeful that AWS will consider incorporating these changes, which would not only streamline migrations but also make life easier for teams embarking on similar projects.

Any thoughts, questions, or experiences to share? Please feel free to leave a comment or connect with me on [LinkedIn](http://www.linkedin.com/in/hvmathan). Let’s work together to drive meaningful improvements for the DMS tool we rely on. [Amazon Web Services AWS](https://medium.com/u/cc6b8dbfdde3)

#Migrations #DMS #AWS
