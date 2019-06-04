# Set up MongoDB on Kubernetes

ref: https://medium.com/devopslinks/scaling-mongodb-on-kubernetes-32e446c16b82

## Deploying the MongoDB cluster

```
kubectl apply -f configure-node.yaml
kubectl apply -f mongo.yaml
```

You can view the components by

```
kubectl -n mongo get all
```
To verify the DNS resolution. We launch an interactive shell within our cluster

```
kubectl run my-shell --rm -i --tty --image ubuntu -- bash
root@my-shell-68974bb7f7-cs4l9:/# dig mongo.mongo +search +noall +answer
; <<>> DiG 9.11.3-1ubuntu1.1-Ubuntu <<>> mongo.mongo +search +noall +answer
;; global options: +cmd
mongo.mongo.svc.cluster.local. 30 IN A 10.56.7.10
```

Running a nslookup over these ips, from inside the cluster will expose the dns names

```
nslookup 10.56.6.17
17.6.56.10.in-addr.arpa name = mongo-0.mongo.mongo.svc.cluster.local.
```

When the app is deployed in the same K8’s cluster, then we access the nodes by


```
Node-0: mongo-0.mongo.mongo.svc.cluster.local:27017 
```

To scale the Stateful Set for mongo Pods and check if the new mongo containers get added to the ReplicaSet or not.

```
kubectl -n mongo scale statefulsets mongo --replicas=4
statefulset "mongo" scaled

kubectl -n mongo get pods -o wide
```

It can be seen that all four pods are deployed to different GKE nodes and thus the Pod-Anti Affinity policies are working correctly.

The scaling action will also automatically provision a persistent volume, which will act as the data directory for the new pod.
```
kubectl -n mongo get pvc
```


To create Dukketta db and user, fist access the mongo shell in the pod

```
# Create the admin user (this will automatically disable the localhost exception)
echo "Creating user: 'dukketta-admin'"
kubectl exec mongod-0 -c mongod-container -- mongo --eval 'db.getSiblingDB("admin").createUser({user:"dukketta-admin",pwd:"'"${1}"'",roles:[{role:"root",db:"admin"}]});'
echo

```
```
kubectl -n mongo exec -it mongo-0 -c mongo -- bash
$ mongo
```

```
db.getSiblingDB("dukketta").createUser({
      user : "dukketta-user",
      pwd  : "***REMOVED***",
      roles: [ { role: "readWrite", db: "dukketta" } ]
 });
```
