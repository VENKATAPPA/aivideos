using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Azure.Storage.Sas;
using CineGenAI.Core.Interfaces;
using Microsoft.Extensions.Configuration;

namespace CineGenAI.Infrastructure.Services;

public class AzureBlobStorageService : IStorageService
{
    private readonly BlobServiceClient    _client;
    private readonly BlobContainerClient  _container;
    private readonly string               _cdnBase;

    public AzureBlobStorageService(IConfiguration config)
    {
        _client    = new BlobServiceClient(config["Azure:BlobStorage:ConnectionString"]);
        _container = _client.GetBlobContainerClient(config["Azure:BlobStorage:ContainerName"]);
        _cdnBase   = config["Azure:CdnBaseUrl"] ?? string.Empty;
    }

    public async Task<string> UploadAsync(Stream stream, string fileName, string contentType, string? folder = null)
    {
        await _container.CreateIfNotExistsAsync(PublicAccessType.None);
        var blobName = folder is not null ? $"{folder}/{fileName}" : fileName;
        var blobClient = _container.GetBlobClient(blobName);

        await blobClient.UploadAsync(stream, new BlobHttpHeaders { ContentType = contentType }, overwrite: true);

        return string.IsNullOrEmpty(_cdnBase)
            ? blobClient.Uri.ToString()
            : $"{_cdnBase.TrimEnd('/')}/{blobName}";
    }

    public async Task<string> GetSignedUrlAsync(string blobPath, TimeSpan expiry)
    {
        var blobClient = _container.GetBlobClient(blobPath);
        if (!blobClient.CanGenerateSasUri)
            return blobClient.Uri.ToString();

        var sasBuilder = new BlobSasBuilder
        {
            BlobContainerName = _container.Name,
            BlobName          = blobPath,
            Resource          = "b",
            ExpiresOn         = DateTimeOffset.UtcNow.Add(expiry)
        };
        sasBuilder.SetPermissions(BlobSasPermissions.Read);
        return blobClient.GenerateSasUri(sasBuilder).ToString();
    }

    public async Task DeleteAsync(string blobPath)
    {
        var blobClient = _container.GetBlobClient(blobPath);
        await blobClient.DeleteIfExistsAsync();
    }
}
