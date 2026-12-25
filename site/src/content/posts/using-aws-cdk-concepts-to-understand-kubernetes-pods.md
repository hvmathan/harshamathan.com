---
title: "Using AWS CDK Concepts to Understand Kubernetes Pods"
description: "Part 7 of #40DaysOfKubernetes: if you know how AWS CDK defines infrastructure as code, you already know how to think about creating Kubernetes Pods."
date: "2024-07-02T16:14:42.160Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/using-aws-cdk-concepts-to-understand-kubernetes-pods-ced0101f4aaa"
canonicalUrl: "https://medium.com/@harshavignesh1/using-aws-cdk-concepts-to-understand-kubernetes-pods-ced0101f4aaa"
readingTime: 4
series: "#40DaysOfKubernetes"
seriesPart: 7
draft: false
imported: true
---
### Introduction

A best practice in the industry is to use the Infrastructure as a Service (IaaS) methodology during deployments. This means developers or operations personnel do not have direct access to deploy in production. Instead, tools like AWS CDK (Cloud Development Kit) are used to manage infrastructure as code. This approach minimizes errors and ensures compliance with deployment standards.

### AWS CDK Overview

AWS CDK is a framework for defining cloud infrastructure in code and provisioning it through AWS CloudFormation. It supports several programming languages, including TypeScript and Python, making infrastructure management more accessible to developers.

### Creating S3 Buckets with AWS CDK

In AWS, creating an S3 bucket can be done through the console, but best practices recommend using AWS CDK to manage this process programmatically.

![Sample workflow to deploy components into aws using IaaS](/images/posts/using-aws-cdk-concepts-to-understand-kubernetes-pods/04a58e3b24.png)
*Sample workflow to deploy components into aws using IaaS*

Here we discuss how we can create Pods in a similar fashion, their types, and methodologies. Welcome to the **7th blog** in #40DaysofKubernetes, where we deep dive into creating Pods.

Pods are created in worker nodes. It is where the containers reside. Here we assume an `nginx` pod — please remember **the main objective of Kubernetes is to run your workload on a container or on the pod.**

Now, there are two ways of achieving it and here I would like to introduce how you can realte with Amazon CDK.

Say for example, you want to create a bucket in S3. You can do it in many ways, mostly people prefer to create in using Console — however the best practice is to leverage the usage of CDK in AWS which would come under IaaS — in simple terms — you code to get your bucket created using Cloud Formation or any CDK inherited language(Typescript, Python). This approach is preferred by management widely as the chances of landing into error is very minimal. Besdies we can also have code review to ensure that we are aligning with the standards of deployment.

We follow the similar approach in creating PODS as well, there are two ways of doing it.

1.  Imperative
2.  Declarative

`Imperative` is similar to aws cli — you issues the commands. eg, `kubectl run nginx`

For using `Declarative` — you have to create a config file and have the set of instructions in it. You can use YAML(Yet Another Markup Language) which is nothing but a set of instructions that are written in Key Value pair. This is very easy to interpret. The other approach is to create the config file using JSON, however YAML is something that is widely used.

Lets performs few tasks in this aspect :

-   Create a pod using the imperative command and use nginx as the image

![Creating a pod imperatively](/images/posts/using-aws-cdk-concepts-to-understand-kubernetes-pods/97b09116b6.png)
*Creating a pod imperatively*

-   Create the YAML from the nginx pod created in task 1

### Converting Imperative to Declarative

You can generate a YAML configuration from an existing imperative command using the `--dry-run=client` and `-o yaml` options:

`kubectl run nginx — image=nginx — dry-run=client -o yaml`

\-o specifies to share the **O**utput in YAML format

-   This will show the output in YAML format.

```scss
(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day07 % kubectl run nginx --image=nginx --dry-run=client -o yaml
apiVersion: v1
kind: Pod
metadata:
  creationTimestamp: null
  labels:
    run: nginx
  name: nginx
spec:
  containers:
  - image: nginx
    name: nginx
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day07 % 
```

Now you can make any changes in the above YAML as required.

I have created a new file by redirecting the above output.

We can now make changes depending on the requirement.

-   Use that YAML to create a new pod with the name nginx-new.

To edit, just use vi editor on the .yaml file. Update the file and run as below

```sql
(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day07 % kubectl apply -f pod-new.yaml

pod/nginx created
(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day07 % kubectl get pods
NAME        READY   STATUS    RESTARTS   AGE
nginx       1/1     Running   0          7s
nginx-pod   1/1     Running   0          147m
(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day07 % 
```

As you could see above, a new pod is now created.

-   Apply the below YAML and fix the errors, including all the commands that you run during the troubleshooting and the error message

```yaml
apiVersion: v1
kind: Pod
metadata:
  labels:
    app: test
  name: redis
spec:
  containers:
  - image: rediss
    name: redis
```

Upon running the above yaml file, we are bound to get error — lets debug it.

![Error for redis pod](/images/posts/using-aws-cdk-concepts-to-understand-kubernetes-pods/dc626c1507.png)
*Error for redis pod*

The below are the errors with the YAML file.

-   The `labels` section should use key-value pairs, not a list.
-   The `containers` section should specify the `name` before the `image`.

Once the YAML is updated correctly, we can see the pod running now..

![Fixing the YAML file](/images/posts/using-aws-cdk-concepts-to-understand-kubernetes-pods/4216d79d82.png)
*Fixing the YAML file*

By understanding the analogy between AWS CDK and Kubernetes Pods, you can leverage best practices from both ecosystems to manage your infrastructure efficiently. Whether you’re deploying S3 buckets in AWS or Pods in Kubernetes, using declarative methods ensures consistency, reduces errors, and simplifies management.

Hope you enjoyed reading the blog, this was created in referring to the video series by [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6), you can find information in this video.

[Watch on YouTube](https://www.youtube.com/watch?v=_f9ql2Y5Xcc)

#40DaysofKubernetes #Pods #cdk
