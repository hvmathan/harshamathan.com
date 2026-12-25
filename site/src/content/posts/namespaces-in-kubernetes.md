---
title: "Namespaces in Kubernetes"
description: "Welcome to the 10th blog in #40DaysofKubernetes series, this blog is written with reference to the embedded video by Piyush Sachdeva. In…"
date: "2024-07-21T18:16:51.025Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/namespaces-in-kubernetes-9d28d37338f3"
canonicalUrl: "https://medium.com/@harshavignesh1/namespaces-in-kubernetes-9d28d37338f3"
readingTime: 5
series: "#40DaysOfKubernetes"
seriesPart: 10
draft: false
imported: true
---
Welcome to the 10th blog in #40DaysofKubernetes series, this blog is written with reference to the embedded video by [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6). In this blog — we discuss about Namespaces, why we use it and how we use it.

[Watch on YouTube](https://www.youtube.com/watch?v=yVLXIydlU_0)

Namespaces in Kubernetes are a way to divide cluster resources between multiple users or teams. They provide a mechanism for isolating resources such as pods, services, and deployments within a single Kubernetes cluster. Here’s an overview of how namespaces work and how they can be used:

### Why Use Namespaces?

1.  **Resource Isolation**: Namespaces allow you to segregate resources for different applications or environments (e.g., development, testing, production) within the same cluster.
2.  **Access Control**: You can set different access controls for different namespaces, ensuring that users and services have appropriate permissions.
3.  **Resource Quotas**: Namespaces can be used to apply resource quotas, limiting the amount of resources that can be consumed by a specific namespace.
4.  **Organizational Purposes**: They help organize resources and make it easier to manage and navigate large clusters.

### Key Features of Namespaces

-   **Isolation**: Resources in one namespace are logically isolated from those in another namespace.
-   **Scoping**: Namespaces scope names of resources such as pods, services, and deployments. A resource name must be unique within a namespace but can be duplicated across different namespaces.
-   **Default Namespace**: If you don’t specify a namespace when creating a resource, it will be placed in the `default` namespace.
-   **Predefined Namespaces**: Kubernetes comes with several predefined namespaces like `default`, `kube-system`, `kube-public`, and `kube-node-lease`.

Below is the command to check if there are any namespaces running.

Here I have set alias for k = kubectl

```csharp
k get ns
```

In order to check the services running in detail, please run the below command, here kube-system is one of the default namespace.

```sql
k get all --namespace=kube-system
```

**Creating a NameSpace**

A namespace can be created in both imperative and declarative way.

```scss
(base) harshavigneshmathan@HarshavneshsAir ~ % k create ns demo
namespace/demo created
```

Now, lets create a pod with a specific namespace

```sql
(base) harshavigneshmathan@HarshavneshsAir ~ % k create deploy nginx-demo --image=nginx -n demo
deployment.apps/nginx-demo created
```

Follow the above steps to create a namespace in default namespace.

```sql
base) harshavigneshmathan@HarshavneshsAir ~ % k create deploy nginx-test --image=nginx
deployment.apps/nginx-test created
```

Next step is to list the pods, and iteratively check inside the pod using the below commands.

To get pods running on a specific namespace

```csharp
k get pods -n=demo
```

Below is the command to get the pods running on the default namespace.

```csharp
k get pods
```

![The pod that we created is up and running](/images/posts/namespaces-in-kubernetes/f6fa637992.png)
*The pod that we created is up and running*

```sql
k exec -it nginx-demo-745b695d7d-th4n7 -n demo -- sh
```

```sql
k exec -it nginx-test-574bc578fc-znh2v -- sh
```

Upon performing a `curl` on the IP running on another namespace — we are able to get the response successfully.

![Successful curl execution to an IP in another namespace](/images/posts/namespaces-in-kubernetes/f631cb7e45.png)
*Successful curl execution to an IP in another namespace*

Lets scale the Pods.

```bash
(base) harshavigneshmathan@HarshavneshsAir ~ % k scale --replicas=3 deploy/nginx-demo -n=demo
deployment.apps/nginx-demo scaled
```

Same command in another namespace

```bash
harshavigneshmathan@HarshavneshsAir ~ % k scale --replicas=3 deploy/nginx-test

deployment.apps/nginx-test scaled
```

Expose a service using the below command in both namespaces

```bash
harshavigneshmathan@HarshavneshsAir ~ % k expose deploy/nginx-demo --name=svc-demo --port 80 -n=demo 
service/svc-demo exposed
```

```bash
harshavigneshmathan@HarshavneshsAir ~ % k expose deploy/nginx-test --name=svc-test --port 80
service/svc-test exposed
```

In the below screenshot, we observe that we are unable to curl on to the hostname from one pod to another pod in a different namespace however we are able to connect via their corresponding IP’s

![Unable to curl on services from one namespace to another](/images/posts/namespaces-in-kubernetes/9bbe35f03a.png)
*Unable to curl on services from one namespace to another*

By navigating to `/etc/resolv.conf` you would be able to see the service name as below.

The `/etc/resolv.conf` file on a Unix-like system (such as Linux) is used to configure DNS (Domain Name System) resolver settings. It specifies how the system should resolve domain names into IP addresses. This file is read by the system's resolver library whenever it needs to perform a DNS lookup.

![](/images/posts/namespaces-in-kubernetes/a9d72c0797.png)

So the bottom line is that if you want to access the services in this namespace you are supposed to use this FQDN(Fully Qualified Domain Name)

Now you can perform the curl to test if you are able to handshake with service with another namespace using the below comman

`namespace.<FQDN>`

```xml
curl svc-demo.demo.svc.cluster.local

<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>

<p>For online documentation and support please refer to
<a href="http://nginx.org/">nginx.org</a>.<br/>
Commercial support is available at
<a href="http://nginx.com/">nginx.com</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
# 
```

The below diagram depicts, what we have done so far.

![High level architecture what was performed in this blog](/images/posts/namespaces-in-kubernetes/8d144abb62.png)
*High level architecture what was performed in this blog*

### Task details

-   Create two namespaces and name them ns1 and ns2
-   Create a deployment with a single replica in each of these namespaces with the image as nginx and name as deploy-ns1 and deploy-ns2, respectively
-   Get the IP address of each of the pods (Remember the kubectl command for that?)
-   Exec into the pod of deploy-ns1 and try to curl the IP address of the pod running on deploy-ns2
-   Your pod-to-pod connection should work, and you should be able to get a successful response back.
-   Now scale both of your deployments from 1 to 3 replicas.
-   Create two services to expose both of your deployments and name them svc-ns1 and svc-ns2
-   exec into each pod and try to curl the IP address of the service running on the other namespace.
-   This curl should work.
-   Now try curling the service name instead of IP. You will notice that you are getting an error and cannot resolve the host.
-   Now use the FQDN of the service and try to curl again, this should work.
-   In the end, delete both the namespaces, which should delete the services and deployments underneath them.

**Solution to tasks :**

![1. Namespace ns1 and ns2 created](/images/posts/namespaces-in-kubernetes/2e46a3e458.png)
*1. Namespace ns1 and ns2 created*

![2. Deployment created in respective namespaces](/images/posts/namespaces-in-kubernetes/77b70cb2c0.png)
*2. Deployment created in respective namespaces*

![3. Obtaining IP’s from each po in respecitve Namespaces](/images/posts/namespaces-in-kubernetes/6ee6784929.png)
*3. Obtaining IP’s from each po in respecitve Namespaces*

![4. performing an exec and curl on the other IP](/images/posts/namespaces-in-kubernetes/13780036d9.png)
*4. performing an exec and curl on the other IP*

![5. Pod to Pod connection connecting without any issue](/images/posts/namespaces-in-kubernetes/d9676a6c78.png)
*5. Pod to Pod connection connecting without any issue*

![6. Scaling the deployments to 3 using replicas](/images/posts/namespaces-in-kubernetes/e27e43dc75.png)
*6. Scaling the deployments to 3 using replicas*

![7. Creating 2 services and exposing the deployments](/images/posts/namespaces-in-kubernetes/e364da64f4.png)
*7. Creating 2 services and exposing the deployments*

![8. Performing a curl into the IP address of the service running on the other namespace](/images/posts/namespaces-in-kubernetes/cdfe48ff0f.png)
*8. Performing a curl into the IP address of the service running on the other namespace*

![9. Performing curl on servcies on other namespace using FQDN](/images/posts/namespaces-in-kubernetes/7a80f639d5.png)
*9. Performing curl on servcies on other namespace using FQDN*

![10. Deleting the namespaces which will delete the associated components as well](/images/posts/namespaces-in-kubernetes/a1d946e6e9.png)
*10. Deleting the namespaces which will delete the associated components as well*

Thus, this brings to the end of Namespaces in Kubernetes. Hope the solution provided was helpful. If you have any queries, please feel to comment — I will do my best to provide any assistance in this regard.

Many Thanks,

Harsha

#40DaysofKubernetes #Namespaces #Pods
