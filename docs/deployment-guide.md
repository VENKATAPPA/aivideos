# CineGen AI — Deployment Guide

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Azure CLI | 2.58+ | `winget install Microsoft.AzureCLI` |
| Terraform | 1.7+ | `winget install HashiCorp.Terraform` |
| kubectl | 1.29+ | `az aks install-cli` |
| Docker | 24+ | Docker Desktop |
| .NET SDK | 8.0 | `winget install Microsoft.DotNet.SDK.8` |
| Node.js | 20 LTS | `winget install OpenJS.NodeJS.LTS` |
| Python | 3.11 | `winget install Python.Python.3.11` |
| Helm | 3.14+ | `winget install Helm.Helm` |

---

## Phase 1: Azure Infrastructure (Terraform)

```bash
# 1. Login to Azure
az login
az account set --subscription YOUR_SUBSCRIPTION_ID

# 2. Create Terraform state storage
az group create -n cinegen-tfstate-rg -l centralindia
az storage account create -n cinegentfstate -g cinegen-tfstate-rg -l centralindia --sku Standard_LRS
az storage container create -n tfstate --account-name cinegentfstate

# 3. Initialize Terraform
cd infrastructure/terraform
terraform init

# 4. Plan infrastructure
terraform plan \
  -var="environment=production" \
  -var="sql_admin_username=cinegen_sqladmin" \
  -var="sql_admin_password='CineGenSQL@2025!'" \
  -var="aad_admin_object_id=$(az ad signed-in-user show --query id -o tsv)"

# 5. Apply (creates AKS, SQL, Redis, Blob, CDN, etc.)
terraform apply -auto-approve [plan-file]

# 6. Save outputs
terraform output -json > terraform-outputs.json
```

---

## Phase 2: Container Registry & Image Build

```bash
# 1. Login to ACR
ACR_NAME=$(terraform output -raw acr_login_server | cut -d'.' -f1)
az acr login --name $ACR_NAME

# 2. Build and push backend
docker build -f docker/Dockerfile.backend \
  -t $ACR_NAME.azurecr.io/cinegen-backend:latest ./backend
docker push $ACR_NAME.azurecr.io/cinegen-backend:latest

# 3. Build and push frontend
docker build -f docker/Dockerfile.frontend \
  --build-arg NEXT_PUBLIC_API_URL=https://api.cinegen.ai/api \
  -t $ACR_NAME.azurecr.io/cinegen-frontend:latest ./frontend
docker push $ACR_NAME.azurecr.io/cinegen-frontend:latest

# 4. Build and push AI services
for svc in screenplay storyboard character voice video trailer; do
  docker build -f docker/Dockerfile.ai \
    -t $ACR_NAME.azurecr.io/ai-$svc:latest ./ai-services/$svc
  docker push $ACR_NAME.azurecr.io/ai-$svc:latest
done
```

---

## Phase 3: Kubernetes Deployment

```bash
# 1. Get AKS credentials
AKS_NAME=$(terraform output -raw aks_cluster_name)
AKS_RG=cinegen-production-rg
az aks get-credentials --resource-group $AKS_RG --name $AKS_NAME

# 2. Install NGINX Ingress Controller
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx --create-namespace \
  --set controller.service.annotations."service\.beta\.kubernetes\.io/azure-load-balancer-health-probe-request-path"=/healthz

# 3. Install cert-manager
helm repo add jetstack https://charts.jetstack.io
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager --create-namespace \
  --set installCRDs=true

# 4. Create namespace and secrets
kubectl apply -f kubernetes/manifests/namespace.yaml

SQL_CONN=$(terraform output -raw sql_server_fqdn)
kubectl create secret generic cinegen-secrets \
  --from-literal=sql-connection-string="Server=$SQL_CONN;Database=CineGenAI;User Id=cinegen_sqladmin;Password=CineGenSQL@2025!;TrustServerCertificate=True;" \
  --from-literal=jwt-secret-key="$(openssl rand -base64 32)" \
  --from-literal=redis-connection-string="$(terraform output -raw redis_hostname):6380,password=REDIS_KEY,ssl=True" \
  -n cinegen-ai

BLOB_CONN="DefaultEndpointsProtocol=https;AccountName=$(terraform output -raw blob_storage_account);AccountKey=STORAGE_KEY;EndpointSuffix=core.windows.net"
kubectl create secret generic cinegen-ai-secrets \
  --from-literal=AZURE_BLOB_CONNECTION_STRING="$BLOB_CONN" \
  --from-literal=API_KEY="$(openssl rand -hex 32)" \
  -n cinegen-ai

# 5. Deploy all manifests
kubectl apply -f kubernetes/manifests/
kubectl rollout status deployment/cinegen-backend  -n cinegen-ai --timeout=300s
kubectl rollout status deployment/cinegen-frontend -n cinegen-ai --timeout=300s

# 6. Initialize database
kubectl exec -it deployment/cinegen-backend -n cinegen-ai -- \
  dotnet CineGenAI.API.dll --migrate
```

---

## Phase 4: DNS & SSL

```bash
# 1. Get ingress external IP
INGRESS_IP=$(kubectl get svc ingress-nginx-controller -n ingress-nginx -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
echo "Point these DNS A records to: $INGRESS_IP"
echo "  cinegen.ai"
echo "  app.cinegen.ai"
echo "  api.cinegen.ai"

# 2. Create ClusterIssuer for Let's Encrypt
cat <<EOF | kubectl apply -f -
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: admin@cinegen.ai
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
      - http01:
          ingress:
            class: nginx
EOF
```

---

## Monitoring Setup

```bash
# Application Insights connection string (from Terraform output)
AI_CONN=$(terraform output -raw app_insights_connection_string)

# Update backend secret
kubectl patch secret cinegen-secrets -n cinegen-ai \
  -p "{\"stringData\": {\"app-insights-connection\": \"$AI_CONN\"}}"

# View pod logs
kubectl logs -f deployment/cinegen-backend -n cinegen-ai
kubectl logs -f deployment/ai-screenplay   -n cinegen-ai

# Check HPA status
kubectl get hpa -n cinegen-ai

# GPU node utilization
kubectl top nodes
```

---

## Rollback Procedure

```bash
# Rollback backend to previous revision
kubectl rollout undo deployment/cinegen-backend -n cinegen-ai

# Rollback to specific revision
kubectl rollout history deployment/cinegen-backend -n cinegen-ai
kubectl rollout undo deployment/cinegen-backend --to-revision=3 -n cinegen-ai

# Emergency: scale down AI services (save GPU cost)
kubectl scale deployment/ai-video ai-storyboard --replicas=0 -n cinegen-ai
```
