---
title: "Installing Kubernetes — Clusters, Nodes and what-nots :)"
description: "As we encounter major cloud providers integrating Kubernetes into their systems, it’s prudent to understand what happens in the background…"
date: "2024-06-26T18:14:44.565Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/installing-kubernetes-clusters-nodes-and-what-nots-5b598cd6e2f4"
canonicalUrl: "https://medium.com/@harshavignesh1/installing-kubernetes-clusters-nodes-and-what-nots-5b598cd6e2f4"
readingTime: 3
series: "#40DaysOfKubernetes"
seriesPart: 6
draft: false
imported: true
---
As we encounter major cloud providers integrating Kubernetes into their systems, it’s prudent to understand what happens in the background for better comprehension. Hence, in this 6th blog of #40DaysofKubernetes by [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6) we are going to install and play around with Kubernetes.

### Creation of a Cluster

**KIND** — A tool used for running local Kubernetes Clusters using Docker container nodes. As a pre-requisite ensure that Docker is installed in your machine already.

Let’s install KIND using package manger.

`brew install kind`

### Create Cluster :

Choose the image name from this link. [https://github.com/kubernetes-sigs/kind/releases](https://github.com/kubernetes-sigs/kind/releases) as we are keen to use image 1.29.4

`kind create cluster --image kindest/node:v1.29.4@sha256:3abb816a5b1061fb15c6e9e60856ec40d56b7b52bcea5f5f1350bc6e2320b6f8 --name cka-cluster1`

The above command creates a cluster by:

1.  Ensuring the node image is correct.
2.  Preparing the nodes, which can be used as control plane or worker nodes as discussed in the previous blog.
3.  Installing CNI and StorageClass.

![Creating a cluster](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/e9641c23d5.png)
*Creating a cluster*

From the output : `kubectl cluster-info — context kind-cka-cluster1` is used to share the details of the cluster, this is in analogy of how we use git branch

### Kubectl CLI Utility

One of the main utilities to be installed on your machine is `kubectl`. I installed the utility for my Mac from [this link](https://kubernetes.io/docs/tasks/tools/install-kubectl-macos/#install-kubectl-on-macos). Follow the steps, and after installation, you get the confirmation output for `kubectl`.

### Interaction with Cluster

From here on, `kubectl` is the command we will be using for any interaction with the cluster. Let's create another cluster to isolate worker and control nodes in separate virtual machines.

### Creating a Multi-Node Cluster

The below link helps us create a multi-node cluster. Create a config file and add the details into the YAML file.

![kubectl cli installation confirmation](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/9c1f9b5166.png)
*kubectl cli installation confirmation*

### Interaction with Cluster

Hereon, kubectl is the command that we will be using for any interaction with cluster.

Lets create another cluster so that we can place a seperate cluster for worker and contorl nodes isloated in each virtual machines

The below links helps us on how to create a multi-node cluster

Create a config file and add the details into the yaml file.

We use the similar command what we used to create a cluster earlier but with a additional parameter of `--config` as shown below

`kind create cluster — image kindest/node:v1.29.4@sha256:3abb816a5b1061fb15c6e9e60856ec40d56b7b52bcea5f5f1350bc6e2320b6f8 — name cka-cluster2 — config config.yaml`

![](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/0f29842dd6.png)

We can validate the same. As you can see, we defined 1 control plane and 2 worker nodes. All 3 are up and running.

![](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/30f1dc8ef3.png)

### Lets set-context :

So far, we have in total 2 cluster and 4 nodes\[ 1 created with cluster1 and 3 with cluster 2\] and we set-context which cluster we are wokring upon. Set-context helps in resolving this.

The below link has the relevant commands : [https://kubernetes.io/docs/reference/kubectl/quick-reference/](https://kubernetes.io/docs/reference/kubectl/quick-reference/)

`kubectl config get-contexts` shows the list of available clusters as below

![get-contexts](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/29285adfe3.png)
*get-contexts*

Note `*` under CURRENT which means that is being used

To navigate to another cluster use the below command

`kubectl config use-context kind-cka-cluster1`

![Switching between clusters](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/0572805a58.png)
*Switching between clusters*

This is very much similar to basic GIT commands like `git branch`, `git checkout`…

**To delete a cluster :**

Use the below command if you want to delete a particular cluster

`kubectl config delete-context kind-cka-cluster1`

What if there is request to create a cluster with a pre-defined nodes and clusters — just amend the config file as below

![Declare the no. of control and worker planes](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/ad003e9286.png)
*Declare the no. of control and worker planes*

use `docket ps` to verify that all nodes are running as containers.

![Verification of nodes running as containers](/images/posts/installing-kubernetes-clusters-nodes-and-what-nots/fc890b71d0.png)
*Verification of nodes running as containers*

This concludes the blog and provides a sumarry of creating clusters, defining the no. of control & worker nodes besides navigating each clusters. This blog is created using the below link as reference.

[https://youtu.be/RORhczcOrWs?si=fNYI0h7vv2RRQv4C](https://youtu.be/RORhczcOrWs?si=fNYI0h7vv2RRQv4C)
