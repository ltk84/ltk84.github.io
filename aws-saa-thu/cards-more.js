/* Cards written for this page to fill gaps in the Anki deck of cards.js.
   They are original: each one is a new situation around a public AWS fact.
   Same fields as cards.js, plus src: the AWS page the key fact was checked
   against (2026-12-27). Ids must never change, the study history uses them. */
window.SAA_CARDS = window.SAA_CARDS.concat([

/* ---------- 1 Storage ---------- */
{id:'m-ontap-block',t:1,
f:'Scenario: a Windows application needs a low-latency disk that it can format itself (block storage), and the storage must stay available if an AZ fails. Which managed service?',
b:'<b>FSx for NetApp ONTAP, Multi-AZ, over iSCSI</b><br>• Clue: "block storage" plus "Multi-AZ". An EBS volume lives in one AZ<br>• ONTAP offers iSCSI disks (LUNs) that Windows mounts like a local drive<br>• Trap: FSx for Windows File Server is Multi-AZ too, but it only gives SMB file shares, not block storage',
src:'https://docs.aws.amazon.com/fsx/latest/ONTAPGuide/supported-fsx-clients.html'},
{id:'m-smb-full-move',t:1,
f:'Scenario: a company is closing its data center. An IIS website and the SMB share it reads must both run in AWS, managed and able to survive an AZ failure. Where does the share go?',
b:'<b>FSx for Windows File Server, Multi-AZ</b><br>• Clue: the data center closes, so nothing stays on premises<br>• Native SMB, NTFS permissions and Active Directory; DataSync can copy the files over<br>• Trap: Storage Gateway is for applications that stay on premises and need storage backed by AWS',
src:'https://docs.aws.amazon.com/wellarchitected/latest/microsoft-workloads-lens/scenario-4-windows-server-and-file-services-migration.html'},
{id:'m-own-master-key',t:1,
f:'Scenario: a law firm stores case files in S3. Neither the readable files nor the master key may ever be inside AWS. Which encryption?',
b:'<b>Client-side encryption with your own master key</b><br>• Files are encrypted before upload, so S3 only ever holds ciphertext<br>• Trap: client-side encryption with a KMS key hides the files from S3, but that master key lives in AWS KMS<br>• SSE-C fails too: you send S3 both the file and the key',
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingClientSideEncryption.html'},
{id:'m-archive-not-ia',t:1,
f:'Scenario: monthly backups in S3 are kept only for audits. After 60 days they must be archived at low cost, and a restore may take a few hours. S3 One Zone-IA or S3 Glacier Flexible Retrieval?',
b:'<b>S3 Glacier Flexible Retrieval</b>, through a Lifecycle rule<br>• Clue: "archived" and "may take a few hours"<br>• Trap: the Infrequent Access classes are for data that is read rarely but needed at once. They cost more per GB to store, and One Zone-IA keeps the data in a single AZ',
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/glacier-storage-classes.html'},

/* ---------- 2 IAM, Organizations ---------- */
{id:'m-ct-drift',t:2,
f:'Scenario: a platform team governs its accounts with AWS Control Tower. It wants an alert when someone moves an account to another OU or edits a managed SCP directly in AWS Organizations, with no custom code. What does it use?',
b:'<b>AWS Control Tower drift notifications</b><br>• Control Tower notices that the organization no longer matches its setup and reports it (through SNS, or EventBridge from landing zone 4.0)<br>• Trap: AWS Config rules judge the settings of resources such as buckets or security groups, not the structure of OUs and accounts',
src:'https://docs.aws.amazon.com/controltower/latest/userguide/governance-drift.html'},
{id:'m-ad-console',t:2,
f:'Scenario: engineers already have logins and groups in an on-premises Microsoft AD. They must open the AWS Management Console with those logins, each group with its own permissions, and no second directory may be created. Which TWO pieces?',
b:'<b>AD Connector + IAM roles</b><br>• AD Connector passes each sign-in to the existing AD and copies no users<br>• IAM roles assigned to AD users and groups decide what they may do<br>• Trap: Simple AD is a separate directory. It knows none of the existing users and cannot trust the on-premises AD',
src:'https://docs.aws.amazon.com/directoryservice/latest/admin-guide/directory_ad_connector.html'},
{id:'m-own-folder',t:2,
f:'Scenario: staff sign in with the company LDAP directory. Each person may use only their own folder in one shared S3 bucket, and nobody should get an IAM user. How?',
b:'<b>Federation + one IAM role with a policy variable</b><br>• An identity provider or broker checks the login, then STS gives temporary credentials<br>• The policy limits the path to <code>home/${aws:userid}/*</code>, so one policy fits everyone<br>• Trap: a document-sharing service such as WorkDocs is a separate store and opens no S3 folders (WorkDocs closed in April 2025)',
src:'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_examples_s3_federated-home-directory-console.html'},
{id:'m-read-policy',t:2,x:1,
f:'An IAM policy allows <code>ec2:Describe*</code> on <code>*</code> and <code>ec2:StartInstances</code> on the ARN of instance A. No other policy applies. Can the user see instance B, start B, or stop A?',
b:'<b>See B: yes. Start B: no. Stop A: no.</b><br>• <code>Describe*</code> covers every read-only describe call, on all resources<br>• Starting is allowed for the ARN of A only<br>• Stopping is not listed, so it is denied by default. Start does not include Stop',
src:'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_examples_ec2_instance-securitygroup.html'},

/* ---------- 3 Network ---------- */
{id:'m-edge-login-failover',t:3,
f:'Scenario: a news site runs in one Region. Readers on other continents wait too long at the login step, and some page requests end in a 504 error. There is no budget for a second full Region. Which TWO CloudFront features help?',
b:'<b>Lambda@Edge + origin failover</b><br>• Lambda@Edge runs the login check close to the reader<br>• An origin group retries GET, HEAD and OPTIONS requests on a second origin when the first returns a chosen code such as 504<br>• Trap: a full copy in several Regions with latency routing also works, but you pay for every copy all the time',
src:'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/high_availability_origin_failover.html'},

/* ---------- 4 EC2, Auto Scaling ---------- */
{id:'m-asg-az-loss',t:4,x:1,
f:'Scenario: an app in 2 AZs needs at least 3 running instances at all times, even right after an AZ fails, and up to 10 at peak. Which minimum and maximum for the Auto Scaling group?',
b:'<b>Minimum 6, maximum 10</b><br>• 3 in each AZ, so losing one AZ still leaves 3<br>• Trap: a minimum of 3 is spread 2 + 1. If the AZ with 2 fails, only 1 is left until new instances have started',
src:'https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_withstand_component_failures_static_stability.html'},
{id:'m-instance-scheduler',t:4,
f:'Scenario: development EC2 and RDS instances in several accounts sit idle every night and weekend. They should run only in office hours, without writing your own scripts. What do you use?',
b:'<b>Instance Scheduler on AWS</b><br>• A ready-made AWS solution: Lambda starts and stops tagged EC2 and RDS instances on a schedule, across accounts and Regions<br>• Trap: an Auto Scaling scheduled action only changes the size of an Auto Scaling group. It does not stop RDS',
src:'https://docs.aws.amazon.com/solutions/latest/instance-scheduler-on-aws/solution-overview.html'},

/* ---------- 5 Security ---------- */
{id:'m-artifact',t:5,
f:'Scenario: a customer\'s auditor asks for the SOC 2 and PCI DSS reports of AWS itself before signing a contract. Where do you get them?',
b:'<b>AWS Artifact</b><br>• Free, self-service download of the compliance reports of AWS, plus agreements with AWS<br>• Trap: Security Hub collects findings about your own account. It holds no audit reports about AWS',
src:'https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html'},
{id:'m-hsm-key-store',t:5,
f:'Scenario: EBS and RDS must keep using KMS keys, but regulations require the key material to stay in single-tenant HSMs that the company controls, can cut off at any time, and can audit separately from CloudTrail. Solution?',
b:'<b>KMS custom key store backed by AWS CloudHSM</b><br>• Services still call KMS as usual, while the keys live in your own CloudHSM cluster<br>• You can disconnect the store at any time, and CloudHSM keeps its own audit logs<br>• Trap: with an ordinary customer managed key, AWS runs the HSMs and deletion waits 7 to 30 days',
src:'https://docs.aws.amazon.com/kms/latest/developerguide/keystore-cloudhsm.html'},

/* ---------- 7 RDS, Aurora ---------- */
{id:'m-aurora-row-event',t:7,
f:'Scenario: when a booking row is deleted from an Aurora MySQL table, another system must receive the old values through a queue. What sends them?',
b:'<b>Aurora calls Lambda, and Lambda sends to SQS</b><br>• A delete trigger passes the row to the built-in function <code>lambda_async</code><br>• Trap: an RDS event subscription reports events about the database instance (failover, backup, restart), never changes to rows',
src:'https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/AuroraMySQL.Integrating.NativeLambda.html'},
{id:'m-aurora-reader-scaling',t:7,
f:'Scenario: reads on an Aurora cluster triple for a few hours at the end of each month. Readers must be added and removed automatically. Which feature?',
b:'<b>Aurora Auto Scaling for Aurora Replicas</b><br>• Keeps the average CPU or connections of the readers near a target, up to 15 replicas<br>• The app must use the reader endpoint to reach the new readers<br>• Trap: it never scales the writer',
src:'https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Integrating.AutoScaling.html'},

/* ---------- 8 DynamoDB ---------- */
{id:'m-ddb-hot-key',t:8,
f:'Scenario: a DynamoDB table uses <code>status</code> (open or closed) as its partition key. Writes are throttled although the table uses only part of its write capacity. Fix?',
b:'<b>A partition key with many distinct values</b><br>• Every partition has its own limit (1,000 WCU, 3,000 RCU), so one busy value hits it while the others idle<br>• Use something like an order ID, or add a suffix to spread one value (write sharding)<br>• Trap: a composite key is not the problem. The partition key alone decides which partition gets the write',
src:'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/throttling-key-range-limit-exceeded-mitigation.html'},

/* ---------- 9 Serverless, containers ---------- */
{id:'m-burst-in-seconds',t:9,
f:'Scenario: a ticket API over an RDS database is almost idle all day, then gets thousands of requests within seconds when a sale opens. Which compute setup fits?',
b:'<b>API Gateway + Lambda</b><br>• Clue: "within seconds". A function can add 1,000 concurrent executions every 10 seconds, and costs nothing while idle<br>• Add RDS Proxy so the burst does not use up the database connections<br>• Trap: Elastic Beanstalk with Auto Scaling has to start new EC2 instances, which takes minutes',
src:'https://docs.aws.amazon.com/lambda/latest/dg/scaling-behavior.html'},
{id:'m-eks-paths',t:9,
f:'Scenario: services on Amazon EKS share one domain name. /cart and /search must reach different services, with as little to set up as possible. What do you use?',
b:'<b>An ALB from the AWS Load Balancer Controller</b><br>• A Kubernetes Ingress makes the controller create an ALB, which routes by URL path (Layer 7)<br>• A Service of type LoadBalancer gives an NLB, which cannot route by path<br>• Trap: a Lambda function as a proxy is more code to run, and the cluster still needs an entry point',
src:'https://docs.aws.amazon.com/eks/latest/best-practices/load-balancing.html'},
{id:'m-eks-secrets',t:9,
f:'Scenario: an audit requires that Kubernetes Secrets in the etcd store of an EKS cluster are encrypted with a key the company controls. What do you set up?',
b:'<b>EKS secrets encryption with your own KMS key</b><br>• The Secrets are encrypted inside etcd itself (envelope encryption)<br>• From Kubernetes 1.28 this is on by default with an AWS owned key. Bring a customer managed key when you need control<br>• Trap: Secrets Manager keeps secrets outside the cluster and does not encrypt etcd',
src:'https://docs.aws.amazon.com/eks/latest/userguide/envelope-encryption.html'},
{id:'m-api-canary',t:9,
f:'Scenario: 5% of the callers of a REST API should get the new version first, with a quick way back and no second environment to pay for. Which feature?',
b:'<b>API Gateway canary release</b><br>• Sends a chosen share of one stage\'s traffic to the new deployment, then you promote it or drop it<br>• Trap: blue/green is also low risk, but you pay for two full environments during the change',
src:'https://docs.aws.amazon.com/apigateway/latest/developerguide/canary-release.html'},
{id:'m-snapstart',t:9,
f:'Scenario: a Java Lambda function needs several seconds to start after a quiet period. The team wants faster starts without paying for environments that stand ready. Which feature?',
b:'<b>Lambda SnapStart</b><br>• Starts from a snapshot taken when the version was published<br>• No extra charge for Java. Also for Python 3.12+ and .NET 8+, with a charge<br>• Trap: provisioned concurrency also removes cold starts, but bills all the time. The two cannot be combined',
src:'https://docs.aws.amazon.com/lambda/latest/dg/snapstart.html'},
{id:'m-lambda-env-secret',t:9,
f:'Scenario: a Lambda function keeps a partner password in an environment variable. Other developers may open the function in the console but must not be able to read the password. What do you do?',
b:'<b>Encryption helpers + a customer managed KMS key</b><br>• The value is encrypted before it is saved, and the function decrypts it in its code. Only those allowed to use the key can read it<br>• Trap: the default encryption at rest is not enough. People who can view the function still see the plain value',
src:'https://docs.aws.amazon.com/lambda/latest/dg/configuration-envvars-encryption.html'},
{id:'m-api-cache',t:9,
f:'Scenario: thousands of clients call the same GET method of a REST API, and the answer changes only every 10 minutes. The backend is overloaded. How can API Gateway reduce the calls that reach it without turning clients away?',
b:'<b>API caching on the stage</b><br>• Answers are kept for 300 seconds by default, up to 3,600<br>• Only GET is cached by default, and the cache is billed per hour by size<br>• Trap: throttling protects the backend too, but by rejecting requests with a 429 error',
src:'https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-caching.html'},
{id:'m-mask-in-memory',t:9,
f:'Scenario: a web form sends personal data. The raw values must never be stored anywhere, and only masked records may reach a NoSQL table. Which flow?',
b:'<b>API Gateway → Lambda masks in memory → DynamoDB</b><br>• The request goes straight to Lambda, so the raw data exists only while the code runs<br>• Trap: putting the request in S3, SQS or a stream first and cleaning it later already stores the raw data. So does writing it to the logs',
src:'https://docs.aws.amazon.com/lambda/latest/dg/services-apigateway.html'},

/* ---------- 10 Integration ---------- */
{id:'m-task-per-upload',t:10,
f:'Scenario: every contract uploaded to an S3 bucket must start one container on AWS Fargate that adds a watermark. What starts the container with the least effort?',
b:'<b>An EventBridge rule with the ECS task as target</b><br>• Turn on EventBridge notifications for the bucket. The rule matches the new object and runs the task<br>• Trap: a CloudWatch alarm watches a number crossing a limit. It does not react to each file or start one task per file',
src:'https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-ecs-tutorial.html'},

/* ---------- 11 Monitoring ---------- */
{id:'m-cost-anomaly',t:11,
f:'Scenario: a finance team wants to hear about unusual AWS spending, but cannot say in advance which amount is too much. Which service?',
b:'<b>AWS Cost Anomaly Detection</b><br>• Learns the normal spending pattern with machine learning, then alerts by email or SNS and names likely causes<br>• Trap: AWS Budgets alerts when spending passes an amount that you set yourself',
src:'https://docs.aws.amazon.com/cost-management/latest/userguide/manage-ad.html'},

/* ---------- 13 Analytics ---------- */
{id:'m-glue-on-arrival',t:13,
f:'Scenario: every evening a large JSON export lands in S3. It must become Parquet as soon as it arrives, with no servers and little to operate. What do you build?',
b:'<b>An AWS Glue ETL job started through EventBridge</b><br>• A rule on the new object starts a Glue workflow, which runs the job on serverless Spark<br>• Trap: Lambda stops after 15 minutes and has at most 10 GB of memory, so large files are a risk. Transfer Family only receives files over SFTP, FTPS or FTP',
src:'https://docs.aws.amazon.com/glue/latest/dg/starting-workflow-eventbridge.html'},
{id:'m-lake-other-accounts',t:13,
f:'Scenario: four business units each have their own AWS account. Their analysts must query one central S3 data lake, and each role may see only certain tables and columns. Which service?',
b:'<b>AWS Lake Formation, shared across accounts</b><br>• Grants access to databases, tables and columns to other accounts and roles. Athena and Redshift Spectrum follow those grants<br>• Trap: Amazon Data Firehose delivers streaming data into the lake. It gives nobody permission to read it',
src:'https://docs.aws.amazon.com/lake-formation/latest/dg/cross-account-permissions.html'},

/* ---------- 15 Migration ---------- */
{id:'m-dotnet-oracle',t:15,
f:'Scenario: an ASP.NET site on Windows Server and its Oracle database must move to AWS with few code changes and little to operate, and both must survive an AZ failure. Which TWO targets?',
b:'<b>Elastic Beanstalk + RDS for Oracle, both Multi-AZ</b><br>• Beanstalk has a ready Windows and IIS platform, and runs the load balancer and Auto Scaling for you<br>• AWS DMS copies the data. The engine stays Oracle, so no schema conversion is needed<br>• Trap: moving to Lambda means rewriting the app, and moving to Aurora means changing the database engine',
src:'https://docs.aws.amazon.com/elasticbeanstalk/latest/platforms/platforms-supported.html'}
]);
