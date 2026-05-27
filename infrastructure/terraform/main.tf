terraform {
  required_version = ">= 1.7"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.100"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 2.47"
    }
  }
  backend "azurerm" {
    resource_group_name  = "cinegen-tfstate-rg"
    storage_account_name = "cinegentfstate"
    container_name       = "tfstate"
    key                  = "cinegen.terraform.tfstate"
  }
}

provider "azurerm" {
  features {
    resource_group { prevent_deletion_if_contains_resources = true }
    key_vault      { purge_soft_delete_on_destroy = false }
  }
}

# ===========================================================
# Resource Group
# ===========================================================
resource "azurerm_resource_group" "main" {
  name     = "cinegen-${var.environment}-rg"
  location = var.location
  tags     = local.common_tags
}

locals {
  common_tags = {
    Project     = "CineGen AI"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

# ===========================================================
# Azure Container Registry
# ===========================================================
resource "azurerm_container_registry" "acr" {
  name                = "cinegenacr${var.environment}"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Premium"
  admin_enabled       = false
  georeplications {
    location                  = "eastus"
    zone_redundancy_enabled   = true
    tags                      = local.common_tags
  }
  tags = local.common_tags
}

# ===========================================================
# AKS Cluster with GPU Node Pool
# ===========================================================
resource "azurerm_kubernetes_cluster" "aks" {
  name                = "cinegen-${var.environment}-aks"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  dns_prefix          = "cinegen${var.environment}"
  kubernetes_version  = "1.29"

  # System node pool
  default_node_pool {
    name                 = "system"
    node_count           = 2
    vm_size              = "Standard_D4s_v3"
    os_disk_size_gb      = 128
    enable_auto_scaling  = true
    min_count            = 2
    max_count            = 5
    vnet_subnet_id       = azurerm_subnet.aks.id
  }

  identity {
    type = "SystemAssigned"
  }

  network_profile {
    network_plugin = "azure"
    network_policy = "calico"
  }

  oms_agent {
    log_analytics_workspace_id = azurerm_log_analytics_workspace.main.id
  }

  tags = local.common_tags
}

# GPU Node Pool for AI workloads
resource "azurerm_kubernetes_cluster_node_pool" "gpu" {
  name                  = "gpunodepool"
  kubernetes_cluster_id = azurerm_kubernetes_cluster.aks.id
  vm_size               = "Standard_NC6s_v3"   # 1x V100 GPU
  node_count            = 1
  enable_auto_scaling   = true
  min_count             = 1
  max_count             = 4
  os_disk_size_gb       = 256
  vnet_subnet_id        = azurerm_subnet.aks.id

  node_taints = ["sku=gpu:NoSchedule"]
  node_labels = { agentpool = "gpunodepool" }

  tags = local.common_tags
}

# ACR role assignment for AKS
resource "azurerm_role_assignment" "aks_acr_pull" {
  principal_id                     = azurerm_kubernetes_cluster.aks.kubelet_identity[0].object_id
  role_definition_name             = "AcrPull"
  scope                            = azurerm_container_registry.acr.id
  skip_service_principal_aad_check = true
}

# ===========================================================
# Azure SQL Server
# ===========================================================
resource "azurerm_mssql_server" "sql" {
  name                         = "cinegen-${var.environment}-sql"
  resource_group_name          = azurerm_resource_group.main.name
  location                     = azurerm_resource_group.main.location
  version                      = "12.0"
  administrator_login          = var.sql_admin_username
  administrator_login_password = var.sql_admin_password

  azuread_administrator {
    login_username = "cinegen-admin"
    object_id      = var.aad_admin_object_id
  }

  tags = local.common_tags
}

resource "azurerm_mssql_database" "db" {
  name           = "CineGenAI"
  server_id      = azurerm_mssql_server.sql.id
  collation      = "SQL_Latin1_General_CP1_CI_AS"
  license_type   = "LicenseIncluded"
  max_size_gb    = 50
  sku_name       = "GP_S_Gen5_2"    # Serverless Gen5 2 vCores
  zone_redundant = var.environment == "production"
  tags           = local.common_tags
}

# ===========================================================
# Azure Storage (Blob + CDN)
# ===========================================================
resource "azurerm_storage_account" "media" {
  name                     = "cinegenmedia${var.environment}"
  resource_group_name      = azurerm_resource_group.main.name
  location                 = azurerm_resource_group.main.location
  account_tier             = "Standard"
  account_replication_type = var.environment == "production" ? "GRS" : "LRS"
  account_kind             = "StorageV2"
  min_tls_version          = "TLS1_2"
  blob_properties {
    delete_retention_policy { days = 30 }
  }
  tags = local.common_tags
}

resource "azurerm_storage_container" "media" {
  name                  = "cinegen-media"
  storage_account_name  = azurerm_storage_account.media.name
  container_access_type = "private"
}

resource "azurerm_cdn_profile" "cdn" {
  name                = "cinegen-${var.environment}-cdn"
  resource_group_name = azurerm_resource_group.main.name
  location            = "global"
  sku                 = "Standard_Microsoft"
  tags                = local.common_tags
}

resource "azurerm_cdn_endpoint" "media" {
  name                = "cinegen-${var.environment}-media"
  profile_name        = azurerm_cdn_profile.cdn.name
  resource_group_name = azurerm_resource_group.main.name
  location            = "global"
  origin {
    name      = "media-origin"
    host_name = azurerm_storage_account.media.primary_blob_host
  }
  tags = local.common_tags
}

# ===========================================================
# Azure Cache for Redis
# ===========================================================
resource "azurerm_redis_cache" "cache" {
  name                = "cinegen-${var.environment}-redis"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  capacity            = var.environment == "production" ? 2 : 1
  family              = "C"
  sku_name            = var.environment == "production" ? "Standard" : "Basic"
  enable_non_ssl_port = false
  minimum_tls_version = "1.2"
  tags                = local.common_tags
}

# ===========================================================
# Azure Key Vault
# ===========================================================
resource "azurerm_key_vault" "kv" {
  name                = "cinegen-${var.environment}-kv"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  tenant_id           = data.azurerm_client_config.current.tenant_id
  sku_name            = "standard"
  soft_delete_retention_days = 7
  purge_protection_enabled   = true
  tags = local.common_tags
}

data "azurerm_client_config" "current" {}

# ===========================================================
# Monitoring
# ===========================================================
resource "azurerm_log_analytics_workspace" "main" {
  name                = "cinegen-${var.environment}-logs"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "PerGB2018"
  retention_in_days   = 30
  tags                = local.common_tags
}

resource "azurerm_application_insights" "ai" {
  name                = "cinegen-${var.environment}-appinsights"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  workspace_id        = azurerm_log_analytics_workspace.main.id
  application_type    = "web"
  tags                = local.common_tags
}

# ===========================================================
# VNet & Subnets
# ===========================================================
resource "azurerm_virtual_network" "vnet" {
  name                = "cinegen-${var.environment}-vnet"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  address_space       = ["10.0.0.0/8"]
  tags                = local.common_tags
}

resource "azurerm_subnet" "aks" {
  name                 = "aks-subnet"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.vnet.name
  address_prefixes     = ["10.1.0.0/16"]
}
