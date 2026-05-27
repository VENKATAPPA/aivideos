output "aks_cluster_name" {
  description = "AKS cluster name"
  value       = azurerm_kubernetes_cluster.aks.name
}

output "acr_login_server" {
  description = "Container Registry login server URL"
  value       = azurerm_container_registry.acr.login_server
}

output "sql_server_fqdn" {
  description = "SQL Server fully qualified domain name"
  value       = azurerm_mssql_server.sql.fully_qualified_domain_name
}

output "redis_hostname" {
  description = "Redis cache hostname"
  value       = azurerm_redis_cache.cache.hostname
}

output "blob_storage_account" {
  description = "Media storage account name"
  value       = azurerm_storage_account.media.name
}

output "cdn_endpoint_url" {
  description = "CDN endpoint URL for media delivery"
  value       = "https://${azurerm_cdn_endpoint.media.host_name}"
}

output "app_insights_connection_string" {
  description = "Application Insights connection string"
  value       = azurerm_application_insights.ai.connection_string
  sensitive   = true
}

output "key_vault_uri" {
  description = "Key Vault URI"
  value       = azurerm_key_vault.kv.vault_uri
}
