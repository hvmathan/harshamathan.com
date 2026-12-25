---
title: "How to set Multi-Container Pods in Kubernetes"
description: "Welcome to the 11th blog in the Kubernetes series, in this blog — lets delve in to see how to create multiple containers in pod. This blog is created using the below tutorial.…"
date: "2024-08-11T17:41:01.000Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/how-to-set-multi-container-pods-in-kubernetes-278671a9c254"
canonicalUrl: "https://medium.com/@harshavignesh1/how-to-set-multi-container-pods-in-kubernetes-278671a9c254"
readingTime: 2
series: "#40DaysOfKubernetes"
seriesPart: 11
draft: false
imported: true
---
Welcome to the 11th blog in the Kubernetes series, in this blog — lets delve in to see how to create multiple containers in pod.

This blog is created using the below tutorial. Thanks to [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6) and CloudOps Community for sharing the below knowledge.

[https://youtu.be/yRiFq1ykBxc?si=ofMTGvrMjHX70H3O](https://youtu.be/yRiFq1ykBxc?si=ofMTGvrMjHX70H3O)

![Pods containing an app and other containers working in conjunction](/images/posts/how-to-set-multi-container-pods-in-kubernetes/9a4589048b.png)
*Pods containing an app and other containers working in conjunction*

As you can see from the above diagram, the POD has multiple containers and app associated with it, it is set in such a way the container starts first and subequently we can trigger the next container followed by the application. If the application goes down for some reason, the containers will also go down. This is precisely what we are going to see in this blog.

The below YAML was used for this demo

```
apiVersion: v1kind: Podmetadata:  name: myapp-pod  labels:    app.kubernetes.io/name: MyAppspec:  containers:  - name: myapp-container    image: busybox:1.28    env:    - name: FIRSTNAME      value: "Harsha"    command: ['sh', '-c', 'echo The app is running! && sleep 3600']  initContainers:  - name: init-myservice    image: busybox:1.28    command: ['sh', '-c']    args: ['until nslookup myservice.default.svc.cluster.local; do echo waiting for myservice; sleep 2; done']  - name: init-mydb    image: busybox:1.28    command: ['sh', '-c']    args: ['until nslookup mydb.default.svc.cluster.local; do echo waiting for mydb; sleep 2; done']
```

**Steps covered:**

1.  Create a pod
2.  We just had 1 initcontainer initially.
3.  create a deploy and expose it
4.  once the init container is exposed — we can see pod is up and running fine.
5.  Similar execution was performed by adding another container name 0 init-mydb and checked using the expose.

![k get svc — command output](/images/posts/how-to-set-multi-container-pods-in-kubernetes/d0d4e92c2b.png)
*k get svc — command output*

![myservice and mydb are created](/images/posts/how-to-set-multi-container-pods-in-kubernetes/172afc54d3.png)
*myservice and mydb are created*

Below are the commands, that were executed to check the functionality.

1637 clear  
1638 k get po  
1639 k get po  
1640 k describe po myapp  
1641 k delete po myapp  
1642 k apply -f pod.yaml  
1643 k get po  
1644 k create deploy mydb — image redis — port 80  
1645 k expose deploy mydb — name mydb — port 80  
1646 k get svc  
1647 k get po  
1648 k get po -w

Thus, this covers how to set up mutiple containers in a pod, pretty short and staright forward process — please comment if you have any questions.

Thank you,

Harsha
