variable "environment" {
  description = "Deployment environment: development | staging | production"
  type        = string
  default     = "production"
  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be development, staging, or production."
  }
}

variable "location" {
  description = "Azure region"
  type        = string
  default     = "centralindia"   # Best latency for Indian language support
}

variable "sql_admin_username" {
  description = "SQL Server administrator username"
  type        = string
  sensitive   = true
}

variable "sql_admin_password" {
  description = "SQL Server administrator password (min 8 chars, complex)"
  type        = string
  sensitive   = true
}

variable "aad_admin_object_id" {
  description = "Azure AD object ID for SQL server AAD admin"
  type        = string
}
