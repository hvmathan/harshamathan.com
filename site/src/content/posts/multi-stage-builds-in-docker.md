---
title: "Multi-Stage Builds in Docker"
description: "Part 3 of #40DaysOfKubernetes: why multi-stage builds are a Docker best practice, and how they keep production images small."
date: "2024-06-23T08:03:20.292Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/multi-stage-builds-in-docker-5c4dd11dd055"
canonicalUrl: "https://medium.com/@harshavignesh1/multi-stage-builds-in-docker-5c4dd11dd055"
readingTime: 2
series: "#40DaysOfKubernetes"
seriesPart: 3
draft: false
imported: true
---
Day 03 of #40daysofkubernetes by [Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6)

In this blog, let’s learn how to perform multi-stage builds in Docker.

### Why use multi-stage builds?

This is a best practice in Docker to reduce image size and ensure only necessary artifacts are included in the production image.

```bash
git clone https://github.com/piyushsachdeva/todoapp-docker.git
```

Create the Docker file as below

The objective is to include only the build artifacts, excluding unnecessary files like node\_modules.”

```vbnet
FROM node:18-alpine AS installer #Installer is the name of the stage
```

```bash
WORKDIR /app
```

```perl
COPY package*.json ./ #Copy the contents from package*.json to /app dir
```

```less
RUN npm install #to install the dependencies
COPY . . #Copy node-modules and everything to a layer, not a container
RUN npm run build
```

```vbnet
FROM nginx:latest AS deployer # this is an extra step as part of multi stage build, which creates another image and lets call it as deployer
```

```bash
COPY — from=installer /app/build /usr/share/nginx/html #Copy only the files from build directory in the installer stage to the latest stage.
```

### **Advantages of multi-stage builds:**

Helps increasing the performance

Helps with Security

Faster, provides isolation

copies only the files that are required to serve the application

Now to build and push the image

To build :

```typescript
docker build -t multi-stage .
```

![Docker build](/images/posts/multi-stage-builds-in-docker/81fa73478e.png)
*Docker build*

> Perform docker images to see the list of available images in your local machine

Lets clean up unwanted images

![](/images/posts/multi-stage-builds-in-docker/defdc0946c.png)

```bash
docker image rm harshamathan/testrepo
```

To see the running containers

```typescript
docker ps
```

To stop a container use docker stop as shown below

![](/images/posts/multi-stage-builds-in-docker/955e430b17.png)

To run the docker image that you’ve built now.

```yaml
docker run -it -dp 3000:3000 multi-stage
```

To check the logs of the Container perform docker logs <Container-id>

The other way it to use exec to get inside the container.

```bash
docker exec -it 088a7c7ea8f8 sh
```

Now to see the list of files that are copied navigate as below..

> \-rw-r — r — 1 root root 497 May 28 13:22 50x.html

> \-rw-r — r — 1 root root 5347 Jun 23 07:28 logo192.png

> \-rw-r — r — 1 root root 3870 Jun 23 07:28 favicon.ico

> \-rw-r — r — 1 root root 67 Jun 23 07:28 robots.txt

> \-rw-r — r — 1 root root 492 Jun 23 07:28 manifest.json

> \-rw-r — r — 1 root root 9664 Jun 23 07:28 logo512.png

> \-rw-r — r — 1 root root 644 Jun 23 07:28 index.html

> drwxr-xr-x 4 root root 4096 Jun 23 07:28 static

> \-rw-r — r — 1 root root 517 Jun 23 07:28 asset-manifest.json

> #

> #

> \# pwd

> /usr/share/nginx/html

> #

The next command we can see is

```typescript
docker inspect
```

We can see a lot of metadata details using the above command, basically used to troubleshoot if we land into any issue.

Thus, this is all above docker multi-stage build, you can find the above steps in my github repo as well — [https://github.com/hvmathan/Kubernetes/tree/main/Resources/Day03](https://github.com/hvmathan/Kubernetes/tree/main/Resources/Day03)

Cheers!

Harsha
