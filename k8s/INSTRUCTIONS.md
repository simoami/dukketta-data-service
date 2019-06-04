
## Create ConfigMap for service data

```
kubectl apply -f configmap.yaml
```

To verify:
```
kubectl get configmaps service-config -o yaml
```

Create a static IP:

```
gcloud compute addresses create dukketta-app-static-ip --global
```

Then add the ingress:
```
kubectl apply -f ingress.yaml
```

Generate a Google Cloud managed SSL of type (DV only - Domain Validation)
ref: https://blog.collaborizm.com/how-to-use-google-managed-ssl-certificates-on-gke-7a56fc514ef8

```
gcloud beta compute ssl-certificates create app-dev-dukketta-com --domains app.dev.dukketta.com
```

List existing url-maps
```
gcloud compute url-maps list
```

Get value under NAME column, use in command below as --url-map value
```
gcloud compute target-https-proxies create app-dev-https-target --url-map=k8s-um-default-dukketta-ingress--ceec01d050f304eb --ssl-certificates=app-dev-dukketta-com
```

Create a global static address
```
gcloud compute addresses create static-https-ip --global --ip-version IPV4
```

Set up a forwarding rule
```
gcloud compute forwarding-rules create https-global-forwarding-rule --global --ip-protocol=TCP --ports=443 --target-https-proxy=app-dev-https-target --address 34.95.86.133
```

Add annotation to service:
```
apiVersion: v1
kind: Service
metadata:
  name: dukketta-ui
  # Add this annotation
  annotations:
    ingress.kubernetes.io/target-proxy: app-dev-https-target

```
