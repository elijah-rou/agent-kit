# S3 and compatible object stores

Match the operation to the provider, endpoint, region, bucket, exact key and version. Compare a healthy request from the same identity. Keep signed URLs, credentials, sensitive keys and object bodies out of reports.

- **Denied or missing.** Locate the response at the client, proxy or store. Check the service error, request ID, signing scope, expiry, clock and required permissions, including decryption when applicable. On Amazon S3, a [HEAD on a missing key](https://docs.aws.amazon.com/AmazonS3/latest/API/API_HeadObject.html) can return 403 when the caller lacks bucket listing permission. The status alone cannot establish existence.
- **Upload incomplete.** Distinguish part receipts from successful [multipart completion](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html). After a timeout, reconcile the upload and published version before retrying. Compare lengths and checksums with the same algorithm and scope. An ETag need not be a whole-object hash.
- **Stale or missing version.** Follow the acknowledged write to the exact read destination. Check delete markers, lifecycle actions, caches and replica progress. Amazon S3 has [strong consistency](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html#ConsistencyModel) in the source bucket and [asynchronous replication](https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication.html) between buckets. Verify the actual provider's guarantees.
- **Slow transfers.** Separate time to first byte from transfer time and retries. Compare object sizes, concurrency, throttling and the path through any gateway.

Prefer existing request records and narrow metadata over listings, downloads, test writes or multipart cleanup.
