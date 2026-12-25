---
title: "DaemonSet in Kubernetes"
description: "Welcome to the 12th blog in 40DaysofKuberenets. In this short blog, lets learn what is Daemonset and its practical usage in Kubernetes. Many thanks to Piyush…"
date: "2024-08-18T17:41:37.000Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/daemonset-in-kubernetes-746fe24f1f8e"
canonicalUrl: "https://medium.com/@harshavignesh1/daemonset-in-kubernetes-746fe24f1f8e"
readingTime: 4
series: "#40DaysOfKubernetes"
seriesPart: 12
draft: false
imported: true
---
Welcome to the 12th blog in #40DaysofKuberenets. In this short blog, lets learn what is Daemonset and its practical usage in Kubernetes. Many thanks to [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6) to offering his help in sharing knowledge around Kubernetes

<a href="https://medium.com/media/c0007f438747929214c65bec445e0977/href">https://medium.com/media/c0007f438747929214c65bec445e0977/href</a>

A **DaemonSet** in Kubernetes is a type of controller that ensures that a specific Pod runs on every node (or a subset of nodes) in a Kubernetes cluster. Unlike a Deployment or ReplicaSet, which manages a set of identical Pods that are distributed across the cluster, a DaemonSet guarantees that a copy of a Pod is running on all or specific nodes.

### Practical Use Cases for DaemonSets:

**Node Monitoring**:

-   Deploy monitoring agents (e.g., Prometheus Node Exporter, Datadog Agent) on each node to collect metrics and logs. These agents need to run on every node to ensure comprehensive monitoring.

**Log Collection**:

-   Use DaemonSets to deploy log collection agents (e.g., Fluentd, Filebeat) on each node. These agents collect logs from applications running on the nodes and send them to a centralized logging service like Elasticsearch or Splunk.

**Network Management**:

-   Implement network-related tools such as network proxies, firewalls, or custom networking plugins (e.g., Calico, Weave Net) that need to run on every node to manage the network interfaces.

**Storage Management**:

-   Deploy storage management tools like Ceph or GlusterFS, which might require a daemon on each node to manage storage volumes.

**Security Agents**:

-   Deploy security tools like antivirus or intrusion detection systems that monitor the security of each node.

**Custom Node Services**:

-   Any service that requires a presence on every node, such as a custom service that needs to perform node-specific tasks, like syncing data between nodes or managing node-level configurations.

Please visit my 8th blog in this series [here](https://medium.com/@harshavignesh1/replication-controller-and-replication-set-in-kubernetes-deployment-97c834bd5028), where we have created replicaset and how in theory it works.

The command k get ds -A is using the alias k for kubectl to get information about all DaemonSets across all namespaces.

![](/images/posts/daemonset-in-kubernetes/5266f24cdd.png)

Create the Deamon Set using the below YAML

```
apiVersion: apps/v1kind: DaemonSetmetadata:  name: nginx-ds  labels:    env: demospec:  selector:    matchLabels:      env: demo  template:    metadata:      labels:        env: demo    spec:      containers:      - name: nginx        image: nginx:latest        ports:        - containerPort: 80
```

```
(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day12 % kubectl apply -f ds.yamldaemonset.apps/nginx-ds created(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day12 % 
```

### Verify the DaemonSet & Describe the DaemonSet

To get detailed information about the DaemonSet, including its status and any events related to it, use:

After applying the YAML file, you can check the status of the DaemonSet with:

```
base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day12 % kubectl get daemonsetsNAME       DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGEnginx-ds   1         1         1       1            1           <none>          90s(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day12 % kubectl get daemonsetsNAME       DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGEnginx-ds   1         1         1       1            1           <none>          109s(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day12 % kubectl get pods -o wideNAME                            READY   STATUS             RESTARTS      AGE    IP            NODE                              NOMINATED NODE   READINESS GATESnginx                           1/1     Running            3 (25m ago)   47d    10.244.0.7    kind-cka-cluster1-control-plane   <none>           <none>nginx-579748ff55-2r9q9          1/1     Running            2 (25m ago)   36d    10.244.0.2    kind-cka-cluster1-control-plane   <none>           <none>nginx-579748ff55-4h9r7          1/1     Running            2 (25m ago)   36d    10.244.0.4    kind-cka-cluster1-control-plane   <none>           <none>nginx-579748ff55-9dtkm          1/1     Running            2 (25m ago)   36d    10.244.0.14   kind-cka-cluster1-control-plane   <none>           <none>nginx-579748ff55-gs9ff          1/1     Running            2 (25m ago)   36d    10.244.0.8    kind-cka-cluster1-control-plane   <none>           <none>nginx-579748ff55-zrgmz          1/1     Running            2 (25m ago)   36d    10.244.0.10   kind-cka-cluster1-control-plane   <none>           <none>nginx-deploy-759cd5f4c4-97pck   1/1     Running            2 (25m ago)   36d    10.244.0.5    kind-cka-cluster1-control-plane   <none>           <none>nginx-deploy-759cd5f4c4-9nqs9   1/1     Running            2 (25m ago)   36d    10.244.0.15   kind-cka-cluster1-control-plane   <none>           <none>nginx-deploy-759cd5f4c4-vkksw   1/1     Running            2 (25m ago)   36d    10.244.0.11   kind-cka-cluster1-control-plane   <none>           <none>nginx-ds-bwpjk                  1/1     Running            0             116s   10.244.0.17   kind-cka-cluster1-control-plane   <none>           <none>nginx-pod                       1/1     Running            3 (25m ago)   47d    10.244.0.3    kind-cka-cluster1-control-plane   <none>           <none>redis                           0/1     ImagePullBackOff   0             47d    10.244.0.16   kind-cka-cluster1-control-plane   <none>           <none>redis-pod                       1/1     Running            3 (25m ago)   47d    10.244.0.12   kind-cka-cluster1-control-plane   <none>           <none>(base) harshavigneshmathan@Harshavigneshs-MacBook-Air Day12 % kubectl describe daemonset nginx-dsName:           nginx-dsSelector:       env=demoNode-Selector:  <none>Labels:         env=demoAnnotations:    deprecated.daemonset.template.generation: 1Desired Number of Nodes Scheduled: 1Current Number of Nodes Scheduled: 1Number of Nodes Scheduled with Up-to-date Pods: 1Number of Nodes Scheduled with Available Pods: 1Number of Nodes Misscheduled: 0Pods Status:  1 Running / 0 Waiting / 0 Succeeded / 0 FailedPod Template:  Labels:  env=demo  Containers:   nginx:    Image:         nginx:latest    Port:          80/TCP    Host Port:     0/TCP    Environment:   <none>    Mounts:        <none>  Volumes:         <none>  Node-Selectors:  <none>  Tolerations:     <none>Events:  Type    Reason            Age   From                  Message  ----    ------            ----  ----                  -------  Normal  SuccessfulCreate  2m8s  daemonset-controller  Created pod: nginx-ds-bwpjk
```

### Task -2 :

Undertand the cron syntax and create a cronjob object in kubernetes that prints “40daysofkubernetes” after every 5 minutes and use busybox image

### Cron Syntax

The cron syntax consists of five fields separated by spaces:

1.  **Minute**: 0-59
2.  **Hour**: 0-23
3.  **Day of Month**: 1-31
4.  **Month**: 1-12 or names (e.g., jan, feb)
5.  **Day of Week**: 0-7 (where both 0 and 7 represent Sunday) or names (e.g., sun, mon)

For a job to run every 5 minutes, the cron expression would be:

```
*/5 * * * *
```

### Kubernetes CronJob YAML

Here’s a YAML configuration for a CronJob that prints "40daysofkubernetes" every 5 minutes using the busybox image:

```
apiVersion: batch/v1kind: CronJobmetadata:  name: print-messagespec:  schedule: "*/5 * * * *"  # Cron schedule expression for every 5 minutes  jobTemplate:    spec:      template:        spec:          containers:          - name: busybox            image: busybox            command:            - /bin/sh            - -c            - echo "40daysofkubernetes"          restartPolicy: OnFailure
```

![Creation of Cron](/images/posts/daemonset-in-kubernetes/36251de434.png)
*Creation of Cron*

### Checking the CronJob

To see the created CronJob and its history:

```
kubectl get cronjobskubectl get jobs --watchkubectl get pods --watch
```

This will allow you to monitor the CronJob and the jobs it creates, as well as the pods running the jobs.

This ends the usage of DeamonSet and Cron, how to use it in Kubernetes.

#40DaysofKubernetes #DeamonSet #Cron
