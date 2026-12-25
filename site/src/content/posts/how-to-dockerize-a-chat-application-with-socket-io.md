---
title: "How to Dockerize a Chat Application with Socket.IO"
description: "In the previous blog, we explored the architecture of Docker. Now, let’s learn how to Dockerize a simple chat application using Socket.IO."
date: "2024-06-21T07:40:41.677Z"
tags: []
source: "medium"
originalUrl: "https://medium.com/@harshavignesh1/how-to-dockerize-a-chat-application-with-socket-io-aad7af21ba65"
canonicalUrl: "https://medium.com/@harshavignesh1/how-to-dockerize-a-chat-application-with-socket-io-aad7af21ba65"
readingTime: 2
series: "#40DaysOfKubernetes"
seriesPart: 2
draft: false
imported: true
---
In the previous blog, we explored the architecture of Docker. Now, let’s learn how to Dockerize a simple chat application using Socket.IO.

I cloned this application from GitHub using the link below. Feel free to experiment with other applications too.

[**GitHub - socketio/chat-example: Basic chat example with Socket.IO**  
_Basic chat example with Socket.IO. Contribute to socketio/chat-example development by creating an account on GitHub._github.com](https://github.com/socketio/chat-example "https://github.com/socketio/chat-example")[](https://github.com/socketio/chat-example)

Steps in sequential order if you’re performing for the first time.

1.  Install Docker Desktop
2.  Signup to DockerHub. Please note that there is a significant difference between Docker desktop and dockerhub, It took a while for me — hence wanted to it to put it here.

**Docker Desktop** is a local development environment that enables developers to build, ship, and run Docker containers on their personal computers. It provides a seamless Docker experience on Windows and macOS.

**Docker Hub** is a cloud-based repository service. It acts as a centralized platform for finding, sharing, and storing Docker images. It is essentially the Docker registry where you can publish, retrieve, and manage container images.

3\. Clone the repo.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/e6fc73ba52.png)

4\. To start Dockerizing, revisit the architecture explained in the previous blog. The first step is to create a Dockerfile. Here’s a breakdown of the Dockerfile content:

![Contents in Dockerfile](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/59dce3f2d8.png)
*Contents in Dockerfile*

i. Import a node image and tag as alpine ( lightweight and hence this is being used)

ii. Workdirectory is where you keep all items inside your container.

iii. COPY to copy everything from current(local) to remote(dockerhub)

iv. Once copied, next is to run the same. yarn is the packet manager

v. Once the dependencies are installed, we execute the index.js file for the files to be rendered.

vi. Lastly, exposing this to the port, here in this case it is 3000.

Now to Build and Push the image :

> docker build -t day02-task .

day02-task is the image name and the period(.) following it to copy everything from the current dir.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/ea749eacba.png)

You can validate the same from Docker Desktop..

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/b6a27b1511.png)

Now the image from local repo has to be pushed to the remote repo(Dockerhub)

Create a new repository in Docker Hub.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/59db544847.png)

Once the repo is created, we have to tag the image as below.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/0ba6f23043.png)

In our case, its the below.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/da5cfaa161.png)

We are now ready to Push the image from local to remote.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/d4ad441191.png)

Now, we have to pull the image to the respective environment.

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/0f2f08b291.png)

if there are any changes, it downloads only the deltas (only the changes and not the entire layer).

Next the final step — Docker Run.

docker run -dp 3000:3000

\-d : detach mode

-   p : port 3000 external to 3000 internal

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/8ddb377112.png)

docker ps to see if container is running

![](/images/posts/how-to-dockerize-a-chat-application-with-socket-io/50a1bf2ff0.png)

Finally check the URL and validate the same.

Special thanks to Piyush Sachdeva([Piyush Sachdeva](https://medium.com/u/8cfc26ed02a6)) for sharing his knowledge about Docker. This blog was created using the following video as a reference.

[Watch on YouTube](https://www.youtube.com/watch?v=nfRsPiRGx74)

#Docker #40daysofkubernetes
