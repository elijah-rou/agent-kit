# AWS and Google Cloud

Trace one failed operation from the workload identity to the resource owner, region, zone and endpoint. Compare a successful call to the same service. A working operator console can use different credentials and a different path.

- **AWS.** Match the account and assumed role session to the action and resource ARN. Check identity and resource policies, organization restrictions and any [VPC endpoint policy](https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-access.html) on the actual route. [CloudTrail Event history](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html) covers regional management events. Establish data event coverage before inferring that a call never arrived.
- **GCP.** Match the effective principal, including impersonation, to the denied permission and full resource name. Separate the consuming project from the project owning the resource. A [Shared VPC](https://cloud.google.com/vpc/docs/shared-vpc) subnet belongs to the host project. Confirm which [audit logs](https://cloud.google.com/logging/docs/audit) were enabled and visible.
- **Provisioning or serving?** Use request and operation IDs to separate acceptance, completion and serving traffic. Compare affected zones, backend health and service events. For throttling or capacity errors, check the exact quota dimension, usage and retry rate. Available regional quota alone cannot establish zonal capacity.

Identify which resource and operation failed before suggesting a change. Stay within the authorized accounts and projects. Avoid permission changes and provisioning retries as probes.
