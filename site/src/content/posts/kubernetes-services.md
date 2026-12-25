---
title: "Kubernetes Services"
description: "In this interesting segment on Kubernetes Services, we’ll explore how to access pods both internally and externally and how to ensure that…"
date: "2024-07-20T10:12:23.733Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/kubernetes-services-abbbfc03d447"
canonicalUrl: "https://medium.com/@harshavignesh1/kubernetes-services-abbbfc03d447"
readingTime: 7
series: "#40DaysOfKubernetes"
seriesPart: 9
draft: false
imported: true
---
In this interesting segment on Kubernetes Services, we’ll explore how to access pods both internally and externally and how to ensure that pods are accessed by users using a single IP address. This blog answers these questions in detail. Welcome to the 9th blog in the #40DaysofKubernetes series by [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6)u. The insights in this blog are drawn from the video linked below. I hope you find it helpful. Please comment if you have any queries — I am more than happy to assist!

[Watch on YouTube](https://www.youtube.com/watch?v=tHAQWLKMTB0)

**The services we will be covering are :**

1.  ClusterIP
2.  NodePort
3.  ExternalName
4.  LoadBalancer

Let’s assume you have an architecture with a frontend application that interacts with a backend, which in turn interacts with an external data source. How can you ensure seamless interaction among these components? Services help with this.

**Interaction Between Frontend & Backend — Traditional Way**

In this blog, we will see how to build architectures with services similar to the examples below.

![Interaction between frontend & backend —Traditional way](/images/posts/kubernetes-services/e9a145edb3.png)
*Interaction between frontend & backend —Traditional way*

**Services Across Each Layer**

![Services across each layer](/images/posts/kubernetes-services/6d106b4bd0.png)
*Services across each layer*

**NodePort:**

This service is used to ensure that the application is exposed to one Port, hence it is called as NodePort. The range for NodePort is 30001 to 32767

Target Port is the port on which the application Port is listening on. This is not exposed externally, only the NodePort is exposed externally. In short, only the external user will be using the NodePort. Rest, all within the clusters and Pods will be listening internally using the specified port.

![NodePort](/images/posts/kubernetes-services/7bfc81f670.png)
*NodePort*

To create a NodePort service, run the following command:

```lua
kubectl create -f nodeport.yaml
```

```yaml
apiVersion: v1
kind: Service
metadata:
  name: nodeport-svc
  labels:
    env: demo
spec:
  type: NodePort
  ports:
  - nodePort: 30001
    port: 80
    targetPort: 80
  selector:
    env: demo
```

```csharp
kubectl get svc
```

![](/images/posts/kubernetes-services/5414a18f0a.png)

Let’s now create a cluster, develop a yaml file and use the below command

```lua
kind create cluster --config=kind.yaml  --name cka-cluster3
```

![Creating a cluster](/images/posts/kubernetes-services/352c2948ef.png)
*Creating a cluster*

**Creating a Cluster** To recap, a kind cluster is created. Since kind clusters don’t expose NodePort externally, we adjusted by creating a kind cluster that includes the port details through which you can access the application locally. We created a deployment and service and validated it as shown.

![](/images/posts/kubernetes-services/d72dcb7bb8.png)

**ClusterIP:**

Use ClusterIP when you need a static IP for communication between backend and frontend or vice-versa. This is achieved by setting the service type to ClusterIP.

![ClusterIP architecture](/images/posts/kubernetes-services/ce24f65254.png)
*ClusterIP architecture*

**LoadBalancer** :

As we know when a new pod spins up, the IP keeps changing as the IP is static whereas we want the IP to be peristent. We saw how services come to get this issue resolved. In order to user to interact with the pods which keeps chaging as and when we spin up, we get into a spituation where we cannot share the IP to the users, to overcome this — we use LoadBalancer.

![Load Balancer architecture](/images/posts/kubernetes-services/d0f49f1072.png)
*Load Balancer architecture*

The laodbalancer helps in distributing the traffic to differnt pods. We can use external loadbalancer if we have to from aws, azure or gcp.

the Yaml needs modification as below from the previous yaml we created for ClusterIP

```yaml
spec:
  type: LoadBalancer
```

We can notice that the IP is in pending status for svc loadbalancer.

![IP in pending state from LoadBalancer.](/images/posts/kubernetes-services/7f65bc9f42.png)
*IP in pending state from LoadBalancer.*

That’s a wrap on the services we use in Kubernetes. Below are solution to the tasks as part of the services.

1.  Create a Service named `myapp` of type `ClusterIP` that exposes port 80 and maps to the target port 80.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: myapp
  labels:
    env: demo
spec:
  type: ClusterIP
  ports:
  - port: 80
    targetPort: 80
  selector:
    env: demo
```

![myapp on ClusterIP up and running](/images/posts/kubernetes-services/7301f9c804.png)
*myapp on ClusterIP up and running*

2\. Create a Deployment named `myapp` that creates 1 replica running the image `nginx:1.23.4-alpine`. Expose the container port 80.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: myapp
spec:
  replicas: 1
  selector:
    matchLabels:
      app: myapp
  template:
    metadata:
      labels:
        app: myapp
    spec:
      containers:
      - name: nginx
        image: nginx:1.23.4-alpine
        ports:
        - containerPort: 80
```

![2. Deployment created exposing the container to port 80](/images/posts/kubernetes-services/c888572b0b.png)
*2. Deployment created exposing the container to port 80*

3\. Scale the Deployment to 2 replicas.

```shell
kubectl scale deployment myapp --replicas=2
```

4\. Create a temporary Pod using the image `busybox` and run a `wget` command against the IP of the service.

Get the IP address of the service:

```sql
(base) harshavigneshmathan@HarshavneshsAir Day09 % kubectl get svc

NAME           TYPE           CLUSTER-IP      EXTERNAL-IP   PORT(S)        AGE
cluster-svc    ClusterIP      10.96.120.242   <none>        80/TCP         51m
kubernetes     ClusterIP      10.96.0.1       <none>        443/TCP        123m
lb-svc         LoadBalancer   10.96.30.17     <pending>     80:32316/TCP   33m
myapp          ClusterIP      10.96.14.207    <none>        80/TCP         10m
nodeport-svc   NodePort       10.96.202.108   <none>        80:30001/TCP   116m
```

```bash
kubectl run temp-busybox --rm -it --image=busybox -- /bin/sh -c "wget -O- http://10.96.14.207"
```

5\. Run a `wget` command against the service outside the cluster.

To run a `wget` command against the service from outside the Kubernetes cluster, you need to expose the service externally. This can be done by creating a Service of type `LoadBalancer` or `NodePort`.

For LB, perform the below.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: myapp-service
spec:
  selector:
    app: myapp
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
  type: LoadBalancer
```

```sql
base) harshavigneshmathan@HarshavneshsAir Day09 % k get svc myapp-service
NAME            TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
myapp-service   LoadBalancer   10.96.13.141   <pending>     80:31542/TCP   29s
(base) harshavigneshmathan@HarshavneshsAir Day09 % 
```

As we dont have any external LB for now, we will go with NodePort.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: myapp-service
spec:
  selector:
    app: myapp
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
      nodePort: 30007
  type: NodePort
```

```sql
kubectl get nodes -o wide

NAME                         STATUS   ROLES           AGE    VERSION   INTERNAL-IP   EXTERNAL-IP   OS-IMAGE                         KERNEL-VERSION    CONTAINER-RUNTIME
cka-cluster3-control-plane   Ready    control-plane   138m   v1.30.0   172.18.0.4    <none>        Debian GNU/Linux 12 (bookworm)   6.6.31-linuxkit   containerd://1.7.15
cka-cluster3-worker          Ready    <none>          138m   v1.30.0   172.18.0.5    <none>        Debian GNU/Linux 12 (bookworm)   6.6.31-linuxkit   containerd://1.7.15
cka-cluster3-worker2         Ready    <none>          138m   v1.30.0   172.18.0.3    <none>        Debian GNU/Linux 12 (bookworm)   6.6.31-linuxkit   containerd://1.7.15
```

As I am running on Mac, I am using curl instead of wget.

6\. Change the service type so the Pods can be reached outside the cluster.

```swift
kubectl patch svc myapp-service -p '{"spec": {"type": "LoadBalancer"}}'

service/myapp-service patched
(base) harshavigneshmathan@HarshavneshsAir Kubernetes-1 % kubectl get svc myapp-service

NAME            TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
myapp-service   LoadBalancer   10.96.13.141   <pending>     80:30007/TCP   22m
```

7\. Run a `wget` command against the service outside the cluster.

```sql
(base) harshavigneshmathan@HarshavneshsAir Kubernetes-1 % kubectl get svc myapp-service

NAME            TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
myapp-service   LoadBalancer   10.96.13.141   <pending>     80:30007/TCP   23m
```

8\. Discuss: Can you expose the Pods as a service without a deployment?

Yes, you can expose Pods directly as a service without using a Deployment, though it’s less common and not typically recommended for most production environments. Here’s a brief overview of the concept:

**1\. Creating a Service Directly for Pods:**

You can create a Kubernetes Service that targets specific Pods by using label selectors. This can be done by defining a Service YAML configuration that selects Pods based on their labels.

Example YAML for Service:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: myapp-service
spec:
  selector:
    app: myapp
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
  type: ClusterIP
```

Example YAML for Pod:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: myapp-pod
  labels:
    app: myapp
spec:
  containers:
    - name: myapp
      image: nginx:1.23.4-alpine
      ports:
        - containerPort: 80
```

In this setup, the Service will route traffic to the Pod with the label `app: myapp`. However, this approach has limitations:

-   **Manual Pod Management:** You need to manually manage the lifecycle and scaling of Pods, which is cumbersome compared to using Deployments.
-   **No Rolling Updates:** You can’t benefit from rolling updates or rollbacks, which are features provided by Deployments.
-   **Lack of High Availability:** There is no built-in mechanism for high availability or automated recovery in case of Pod failure.

**2\. When to Use:**

-   **Testing or Prototyping:** For simple scenarios, quick tests, or prototyping.
-   **Single-Pod Services:** If you have a use case where a single Pod is sufficient and doesn’t require the advanced features of Deployments.

9.Discuss: Under what condition would you use the service types `LoadBalancer,` `node port,` `clusterIP,` and `external`?

**1\.** `**ClusterIP**`**:**

**Description:** This is the default type. The Service is only accessible within the Kubernetes cluster.

**Use Case:**

-   **Internal Communication:** Services that should only be accessed by other services or Pods within the cluster.
-   **Backend Services:** Databases or internal APIs that should not be exposed to the outside world.

**2\.** `**NodePort**`**:**

**Description:** Exposes the Service on each Node’s IP at a static port (the NodePort). This port will be forwarded to the Service.

**Use Case:**

-   **External Access for Development:** Useful for development or debugging when you need to access services from outside the cluster but don’t have a LoadBalancer.
-   **Simple Access without Cloud Provider Integration:** When you don’t have a cloud provider that supports LoadBalancer services.

**3\.** `**LoadBalancer**`**:**

**Description:** Creates an external load balancer (if supported by the cloud provider) and assigns a fixed external IP address to the Service.

**Use Case:**

-   **Production Applications:** Suitable for production environments where you need a stable, external IP address for your services.
-   **Public-Facing Services:** Applications that require external access, such as web applications or APIs.

**4\.** `**ExternalName**`**:**

**Description:** Maps a Service to a DNS name (external to the cluster) by returning a CNAME record. This Service type does not create a proxy or load balancer.

**Use Case:**

-   **External Resources:** When you need to access services or resources outside of the Kubernetes cluster, such as an external database or API, using a DNS name.

**Summary:**

-   **ClusterIP** is best for internal-only communication.
-   **NodePort** is useful for development and simple external access without cloud integration.
-   **LoadBalancer** is ideal for production services needing external access and a stable IP.
-   **ExternalName** is used for integrating with external DNS names.

This brings the end of the detailed analyis on Services in Kubernetes.

Thanks for your time!

#40daysofKubernetes #Pods #Services.
