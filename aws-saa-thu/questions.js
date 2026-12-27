/* Scenario questions written for this page in the style of SAA-C03.
   They are original: nothing here is taken from a real exam or an exam dump.

   t   topic number, same numbering as the deck in cards.js
   d   exam domain: S secure, R resilient, P high-performing, C cost-optimized
   o   options as [isCorrect, text, why]; the page shuffles them, so `why`
       must never refer to an option by letter or position
   v   the right answer as a short path, drawn after answering
   src AWS page that the key fact was checked against (2026-12-25) */
window.SAA_QUESTIONS = [

/* ---------- 11 Monitoring ---------- */
{id:'mon-01',v:["EC2", "CloudWatch agent", "CloudWatch", "Auto Scaling"],t:11,d:'P',
q:'A company runs an in-memory analytics application on Amazon EC2 instances in an Auto Scaling group. Users report slowness whenever memory use is high, but CPU stays below 30%. The group must scale out based on memory. What should a solutions architect do?',
o:[
[1,'Install the CloudWatch agent on the instances to publish memory metrics, then use that metric in the scaling policy.','EC2 không tự gửi số liệu RAM. CloudWatch agent chạy trong máy, đọc RAM rồi đẩy lên thành custom metric để Auto Scaling dùng.'],
[0,'Enable detailed monitoring on the instances and scale on the memory metric it adds.','Detailed monitoring chỉ đổi chu kỳ từ 5 phút xuống 1 phút. Nó không thêm số liệu RAM nào.'],
[0,'Use a target tracking policy on average CPU utilization with a lower target value.','CPU không phải chỗ nghẽn. Hạ ngưỡng CPU làm nhóm phình ra lúc không cần và vẫn trễ khi RAM đầy.'],
[0,'Turn on AWS CloudTrail data events for the instances and trigger scaling from them.','CloudTrail ghi lại ai gọi API nào, không đo hiệu năng bên trong máy.']],
src:'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/metrics-collected-by-CloudWatch-agent.html'},

{id:'mon-02',v:["Xoá object S3", "CloudTrail data events", "Log trong S3"],t:11,d:'S',
q:'Objects in a sensitive Amazon S3 bucket were deleted, and nobody can tell who did it. The security team wants every future object-level delete recorded with the identity that made the request. Which solution meets this requirement?',
o:[
[1,'Create an AWS CloudTrail trail that logs S3 data events for the bucket.','DeleteObject là data event. Loại này mặc định tắt, phải bật trong trail thì mới có tên người gọi, giờ và IP.'],
[0,'Review the CloudTrail Event history every week.','Event history chỉ chứa management event trong 90 ngày, không có thao tác trên từng object.'],
[0,'Create an AWS Config rule that evaluates the bucket on every change.','Config theo dõi cấu hình của bucket (policy, versioning, mã hoá), không theo dõi từng object bị xoá.'],
[0,'Enable Amazon S3 request metrics in Amazon CloudWatch.','Request metrics chỉ đếm số lượng request, không cho biết ai gửi.']],
src:'https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-data-events-with-cloudtrail.html'},

{id:'mon-03',v:["30 account", "Organization trail", "Bucket S3 chung", "Digest SHA-256"],t:11,d:'S',
q:'A company has 30 accounts in AWS Organizations. Auditors need API activity from every account and every Region in one S3 bucket, plus proof that log files were not changed after delivery. New accounts must be covered automatically. Which TWO actions meet these requirements?',
o:[
[1,'Create a multi-Region organization trail that delivers to a central S3 bucket.','Organization trail tự áp dụng cho mọi account trong tổ chức, kể cả account thêm sau này.'],
[1,'Enable log file integrity validation on the trail.','CloudTrail tạo digest file có hash SHA-256 và chữ ký, nhờ đó chứng minh được log có bị sửa hay xoá không.'],
[0,'Create a single-Region trail in each member account.','Phải làm tay 30 lần, sót các Region khác và không tự phủ account mới.'],
[0,'Enable CloudTrail Insights on the trail.','Insights tìm hoạt động API bất thường. Nó không chứng minh file log còn nguyên vẹn.'],
[0,'Turn on AWS Config in all accounts with an aggregator.','Config gom lịch sử cấu hình tài nguyên, không phải nhật ký ai gọi API nào.']],
src:'https://docs.aws.amazon.com/awscloudtrail/latest/userguide/creating-trail-organization.html'},

{id:'mon-04',v:["Security group mở SSH", "AWS Config rule", "SSM Automation gỡ rule"],t:11,d:'S',
q:'Security groups that allow SSH from 0.0.0.0/0 keep appearing in an account. The company wants these rules detected continuously and removed automatically, with the LEAST custom code. What should a solutions architect recommend?',
o:[
[1,'Use an AWS Config managed rule for unrestricted SSH with an automatic remediation action that runs a Systems Manager Automation document.','Config có sẵn rule restricted-ssh và cho gắn remediation tự động, nên vừa phát hiện vừa sửa mà gần như không phải viết code.'],
[0,'Use an SCP that denies all changes to security groups.','Chặn luôn cả thay đổi hợp lệ, và không sửa các rule đang mở sẵn.'],
[0,'Enable Amazon GuardDuty and review its findings daily.','GuardDuty phát hiện hành vi đáng ngờ từ log, không đánh giá cấu hình đúng chuẩn và không tự gỡ rule.'],
[0,'Check AWS Trusted Advisor for unrestricted ports.','Trusted Advisor có cảnh báo cổng mở nhưng chỉ khuyến nghị, không tự sửa.']],
src:'https://docs.aws.amazon.com/config/latest/developerguide/remediation.html'},

{id:'mon-05',v:["Admin", "IAM", "Session Manager", "EC2 private"],t:11,d:'S',
q:'Administrators need shell access to EC2 instances in private subnets. Security policy forbids inbound ports, bastion hosts and SSH keys, and every session must be logged. Which solution meets these requirements?',
o:[
[1,'Use AWS Systems Manager Session Manager with an instance role, and send session logs to Amazon S3 or CloudWatch Logs.','SSM Agent tự gọi ra ngoài nên không cần mở cổng vào, không cần SSH key. Quyền quản bằng IAM, nội dung phiên ghi được log.'],
[0,'Place a bastion host in a public subnet and allow SSH only from the office IP range.','Vẫn là bastion, vẫn mở cổng 22 và vẫn phải giữ key.'],
[0,'Assign public IP addresses and connect with EC2 Instance Connect.','Cách này vẫn cần cổng 22 mở vào máy và đưa máy ra internet.'],
[0,'Create a Site-to-Site VPN and connect over SSH using private IP addresses.','VPN che được đường truyền nhưng vẫn là SSH: vẫn cần cổng 22 và key.']],
src:'https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html'},

{id:'mon-06',v:["Request", "API Gateway, Lambda", "X-Ray service map"],t:11,d:'P',
q:'An order API uses Amazon API Gateway, several AWS Lambda functions and Amazon DynamoDB. Some requests take more than 5 seconds. The team needs to see which component in the request path adds the delay. What should they use?',
o:[
[1,'AWS X-Ray tracing on API Gateway and the Lambda functions.','X-Ray đi theo từng request qua các dịch vụ và vẽ service map, nhìn là thấy đoạn nào chậm.'],
[0,'A CloudWatch alarm on the p99 latency of API Gateway.','Alarm báo là API đang chậm, nhưng không chỉ ra chậm ở khúc nào phía sau.'],
[0,'VPC Flow Logs analyzed with Amazon Athena.','Flow Logs ghi IP, cổng, byte và ACCEPT/REJECT. Không có thời gian xử lý của từng hàm.'],
[0,'AWS CloudTrail with data events for Lambda.','CloudTrail cho biết ai gọi hàm và lúc nào, không ghép thành đường đi của một request.']],
src:'https://docs.aws.amazon.com/xray/latest/devguide/aws-xray.html'},

{id:'mon-07',v:["Chi phí dự báo", "AWS Budgets", "Email, SNS"],t:11,d:'C',
q:'A finance team wants an email when the FORECASTED monthly AWS cost is expected to exceed $20,000, before the money is spent. Which service should they use with the least effort?',
o:[
[1,'AWS Budgets with an alert on forecasted cost.','Budgets đặt ngưỡng và báo qua email hoặc SNS, theo chi phí thực tế hoặc chi phí dự báo.'],
[0,'AWS Cost Explorer with a saved monthly report.','Cost Explorer để xem, phân tích và dự báo. Báo cáo lưu lại không tự gửi cảnh báo khi vượt ngưỡng.'],
[0,'AWS Cost and Usage Reports delivered to Amazon S3.','Đây là dữ liệu chi phí thô, chi tiết nhất. Muốn cảnh báo thì phải tự xây thêm.'],
[0,'AWS Compute Optimizer recommendations.','Compute Optimizer gợi ý đổi cỡ tài nguyên, không theo dõi ngân sách.']],
src:'https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html'},

{id:'mon-08',v:["Host hỏng", "CloudWatch alarm", "EC2 recover"],t:11,d:'R',
q:'A legacy licensing server runs on one EBS-backed EC2 instance. Clients connect to its private IP address, and the license is tied to the instance ID. If the underlying host fails, the server must come back automatically with the same private IP and instance ID. What should a solutions architect configure?',
o:[
[1,'A CloudWatch alarm on StatusCheckFailed_System with the EC2 recover action.','System check hỏng là lỗi phần cứng phía AWS. Recover chuyển máy sang host khác mà giữ nguyên instance ID, IP riêng và Elastic IP. Các dòng máy mới còn có automatic recovery bật sẵn.'],
[0,'A CloudWatch alarm on StatusCheckFailed_Instance with the reboot action.','Instance check báo lỗi bên trong hệ điều hành. Reboot không chuyển máy sang phần cứng khác.'],
[0,'An Auto Scaling group with a minimum and maximum size of 1.','Nhóm sẽ thay bằng một máy MỚI, tức là instance ID khác nên license hỏng.'],
[0,'Nightly AWS Backup jobs and a documented restore procedure.','Phải khôi phục bằng tay, mất dữ liệu từ lần backup trước và ra một máy có ID khác.']],
src:'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-recover.html'},

/* ---------- 13 Analytics and ML ---------- */
{id:'ana-01',v:["Clickstream", "Kinesis Data Streams", "3 consumer độc lập"],t:13,d:'P',
q:'A website sends clickstream events that three independent applications must process in near real time. Each application reads at its own pace, and any of them must be able to reprocess the last 7 days of events. Which service should ingest the data?',
o:[
[1,'Amazon Kinesis Data Streams with the retention period extended to 7 days.','Record nằm lại trong stream, nhiều consumer đọc độc lập và đọc lại được. Mặc định giữ 24 giờ, kéo dài tới 365 ngày.'],
[0,'An Amazon SQS standard queue shared by the three applications.','Tin xử lý xong là bị xoá, nên ba ứng dụng tranh nhau tin và không ai đọc lại được.'],
[0,'Amazon Data Firehose with three destinations.','Firehose chỉ chuyển dữ liệu tới đích, không giữ lại để đọc lại, và mỗi stream chỉ có một đích chính.'],
[0,'An Amazon SNS standard topic with three HTTP subscriptions.','Standard topic đẩy tin tới nơi nhận rồi thôi, không lưu 7 ngày để phát lại.']],
src:'https://docs.aws.amazon.com/streams/latest/dev/kinesis-extended-retention.html'},

{id:'ana-02',v:["Thiết bị IoT", "Data Firehose", "S3 dạng Parquet"],t:13,d:'P',
q:'IoT devices send JSON records continuously. The data must land in Amazon S3 in Apache Parquet format within a few minutes, with no servers to manage and no custom consumer code. Which solution meets these requirements?',
o:[
[1,'Amazon Data Firehose with record format conversion enabled and Amazon S3 as the destination.','Firehose gom record theo buffer rồi tự đổi JSON sang Parquet hoặc ORC, ghi vào S3. Không có server, không phải viết consumer.'],
[0,'Amazon Kinesis Data Streams with a Kinesis Client Library application on EC2.','Làm được nhưng phải tự viết consumer và nuôi EC2.'],
[0,'Amazon EMR running a Spark Streaming job.','Phải quản cụm máy và viết job Spark, thừa cho việc chỉ đổi định dạng rồi lưu.'],
[0,'Amazon SQS with a Lambda function that writes one file per message.','Phải viết code đổi định dạng và sinh ra vô số file nhỏ, rất dở cho truy vấn về sau.']],
src:'https://docs.aws.amazon.com/firehose/latest/dev/record-format-conversion.html'},

{id:'ana-03',v:["CSV trên S3", "Parquet, chia theo ngày", "Athena quét ít hơn"],t:13,d:'C',
q:'Analysts use Amazon Athena to query 40 TB of uncompressed CSV logs in Amazon S3. Most queries read 3 of 60 columns for a single day. Costs are high. Which TWO actions reduce the cost per query the MOST?',
o:[
[1,'Convert the logs to compressed Apache Parquet.','Athena tính tiền theo lượng dữ liệu quét. Parquet lưu theo cột nên chỉ đọc 3 cột cần, lại còn được nén.'],
[1,'Partition the data by date.','Truy vấn một ngày sẽ chỉ quét thư mục của ngày đó, thay vì toàn bộ 40 TB.'],
[0,'Move the logs to S3 Glacier Flexible Retrieval.','Object ở lớp này phải khôi phục trước thì Athena mới đọc được, nên không hợp với dữ liệu truy vấn thường xuyên.'],
[0,'Split the logs into many smaller CSV files.','Tổng dữ liệu quét không đổi, mà nhiều file nhỏ còn làm truy vấn chậm hơn.'],
[0,'Add S3 Transfer Acceleration to the bucket.','Tính năng này tăng tốc tải lên và tải xuống từ xa, không liên quan tới dữ liệu Athena quét.']],
src:'https://docs.aws.amazon.com/athena/latest/ug/performance-tuning-data-optimization-techniques.html'},

{id:'ana-04',v:["CSV trên S3", "Glue crawler, ETL", "Data Catalog", "Athena"],t:13,d:'P',
q:'Every night 300 GB of CSV files arrive in Amazon S3. They must be cleaned, converted to Parquet and registered in a catalog that Amazon Athena can use. The schema changes sometimes. Which solution has the LEAST operational overhead?',
o:[
[1,'An AWS Glue crawler to update the Data Catalog and an AWS Glue ETL job to transform the files.','Crawler tự dò schema khi nó đổi, còn job ETL chạy Spark không cần server. Athena dùng thẳng Glue Data Catalog.'],
[0,'A long-running Amazon EMR cluster with scheduled Hive scripts.','Làm được, nhưng phải nuôi cụm máy cả ngày cho một việc chạy ban đêm.'],
[0,'One AWS Lambda function that processes all the files in a single run.','Lambda dừng sau tối đa 15 phút, khó xử lý 300 GB trong một lần chạy.'],
[0,'AWS Database Migration Service with Amazon S3 as the source.','DMS để chuyển và đồng bộ cơ sở dữ liệu, không phải công cụ làm sạch file và dò schema.']],
src:'https://docs.aws.amazon.com/glue/latest/dg/what-is-glue.html'},

{id:'ana-05',v:["Redshift", "Spectrum", "S3 Parquet"],t:13,d:'C',
q:'A company runs an Amazon Redshift provisioned cluster for reporting. Analysts now need to join its tables with 5 years of rarely used history stored as Parquet in Amazon S3, using the same SQL tools. The company does not want to load the history into the cluster. What should it use?',
o:[
[1,'Amazon Redshift Spectrum with external tables over the S3 data.','Spectrum cho cụm Redshift đang có truy vấn thẳng dữ liệu trên S3 và join với bảng nội bộ, không cần nạp vào.'],
[0,'The Redshift COPY command to load all 5 years of data.','Đây chính là việc nạp vào cụm mà đề bài không muốn, lại tốn thêm dung lượng.'],
[0,'Amazon RDS read replicas attached to the Redshift cluster.','Redshift không gắn read replica của RDS, và RDS là OLTP chứ không phải kho phân tích.'],
[0,'Amazon Athena for the history, joining the two result sets by hand.','Athena đọc S3 tốt, nhưng cách này tách làm hai công cụ và phải tự ghép kết quả.']],
src:'https://docs.aws.amazon.com/redshift/latest/dg/c-using-spectrum.html'},

{id:'ana-06',v:["Athena", "Lake Formation", "S3 data lake"],t:13,d:'S',
q:'A data lake on Amazon S3 is queried through Amazon Athena. Marketing analysts may query the customer table but must not see the email and phone columns. Data engineers need every column. Which solution meets this with the LEAST operational overhead?',
o:[
[1,'Register the data with AWS Lake Formation and grant column-level permissions.','Lake Formation phân quyền tới từng cột và từng dòng ở một chỗ, Athena tự tuân theo.'],
[0,'Write an S3 bucket policy that denies access to the two columns.','Bucket policy chỉ biết bucket, prefix và object. Nó không nhìn thấy cột bên trong file.'],
[0,'Maintain a second copy of the table without the two columns.','Đạt yêu cầu nhưng phải nuôi thêm một bản dữ liệu và job đồng bộ.'],
[0,'Encrypt the bucket with a separate AWS KMS key for each team.','KMS mã hoá cả object. Có khoá thì đọc được mọi cột, không có thì không đọc được cột nào.']],
src:'https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html'},

{id:'ana-07',v:["PDF scan", "Textract", "Comprehend"],t:13,d:'P',
q:'An insurer receives scanned claim forms as PDF files. It must extract the form fields and tables, then determine whether the customer comment in each form is positive or negative. Which combination of services should it use?',
o:[
[1,'Amazon Textract for extraction, then Amazon Comprehend for sentiment.','Textract đọc chữ kèm cấu trúc form và bảng. Comprehend phân tích ý nghĩa và cảm xúc của đoạn chữ đã có.'],
[0,'Amazon Rekognition for extraction, then Amazon Comprehend for sentiment.','Rekognition nhận ra chữ ngắn trong ảnh, nhưng không hiểu cấu trúc ô nhập và bảng của biểu mẫu.'],
[0,'Amazon Textract for extraction, then Amazon Polly for sentiment.','Polly đổi chữ thành giọng nói, không phân tích cảm xúc.'],
[0,'Amazon Transcribe for extraction, then Amazon Comprehend for sentiment.','Transcribe đổi giọng nói thành chữ. Ở đây đầu vào là bản scan, không phải âm thanh.']],
src:'https://docs.aws.amazon.com/textract/latest/dg/what-is.html'},

{id:'ana-08',v:["Device ID làm key", "Hàm băm", "Tải đều các shard"],t:13,d:'P',
q:'A Kinesis data stream uses the country code as its partition key. About 80% of events come from one country, and producers get ProvisionedThroughputExceededException while most shards are almost idle. What is the BEST long-term fix?',
o:[
[1,'Use a partition key with many distinct values, such as the device ID.','Partition key được băm để chọn shard. Nhiều giá trị khác nhau thì tải mới trải đều, hết shard nóng.'],
[0,'Double the number of shards and keep the same partition key.','Cùng một key vẫn rơi vào đúng một shard, nên shard đó vẫn nóng.'],
[0,'Enable enhanced fan-out for the consumers.','Enhanced fan-out tăng băng thông ĐỌC cho consumer. Lỗi ở đây nằm ở phía ghi.'],
[0,'Increase the retention period of the stream.','Giữ dữ liệu lâu hơn không làm tăng lượng ghi mỗi giây của shard.']],
src:'https://docs.aws.amazon.com/streams/latest/dev/key-concepts.html'},

/* ---------- 12 Compared services ---------- */
{id:'cmp-01',v:["Đối tác", "NLB + Elastic IP", "EC2"],t:12,d:'P',
q:'A trading application uses a custom protocol over TCP and needs very low latency. Partner companies will only allow outbound traffic to fixed IP addresses. Which load balancing option meets these requirements?',
o:[
[1,'A Network Load Balancer with an Elastic IP address in each Availability Zone.','NLB chạy ở tầng 4, xử lý TCP/UDP với độ trễ rất thấp và cho gắn một IP tĩnh ở mỗi AZ.'],
[0,'An Application Load Balancer with sticky sessions.','ALB chỉ hiểu HTTP/HTTPS và bản thân nó không có IP cố định.'],
[0,'An Amazon CloudFront distribution in front of the instances.','CloudFront phục vụ HTTP(S), không chuyển tiếp giao thức TCP riêng.'],
[0,'A Gateway Load Balancer in a dedicated subnet.','GWLB dùng để chèn thiết bị firewall hoặc IDS vào đường đi của lưu lượng, không phải để đón khách vào ứng dụng.']],
src:'https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html'},

{id:'cmp-02',v:["Người chơi", "Global Accelerator", "NLB ở 2 Region"],t:12,d:'R',
q:'A multiplayer game uses UDP and runs behind Network Load Balancers in two AWS Regions. Players need two fixed IP addresses to allow-list, and traffic must move to the healthy Region quickly without waiting for DNS caches. What should a solutions architect use?',
o:[
[1,'AWS Global Accelerator with an endpoint group in each Region.','Cho 2 IP anycast tĩnh, nhận TCP và UDP, đi qua mạng AWS và chuyển Region nhanh vì IP không đổi.'],
[0,'Amazon CloudFront with an origin group.','CloudFront là CDN cho HTTP(S), không nhận UDP của game.'],
[0,'Amazon Route 53 latency-based routing with health checks.','Chuyển hướng bằng DNS nên máy khách còn giữ cache tới khi hết TTL, và không cho 2 IP cố định dùng chung.'],
[0,'An internet-facing Application Load Balancer that spans both Regions.','ALB chỉ nằm trong một Region và không nhận UDP.']],
src:'https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html'},

{id:'cmp-03',v:["Ứng dụng", "RDS Multi-AZ", "Read replica", "Báo cáo"],t:12,d:'R',
q:'An application uses a single-AZ Amazon RDS for MySQL DB instance. Monthly reports slow down production, and the company also needs automatic failover if an Availability Zone fails. Which TWO actions meet these requirements?',
o:[
[1,'Convert the DB instance to a Multi-AZ deployment.','Bản dự phòng đồng bộ ở AZ khác, RDS tự chuyển sang khi AZ chính hỏng.'],
[1,'Create a read replica and run the reports against it.','Read replica đọc được, nên kéo tải báo cáo ra khỏi máy chính.'],
[0,'Run the reports against the standby of the Multi-AZ DB instance deployment.','Standby của kiểu Multi-AZ một bản dự phòng không cho đọc, chỉ nằm chờ failover.'],
[0,'Copy automated snapshots to another Region.','Đây là phục hồi thảm hoạ, phải khôi phục thủ công, không phải failover tự động.'],
[0,'Increase the backup retention period to 35 days.','Giữ backup lâu hơn không giảm tải báo cáo và không tự chuyển AZ.']],
src:'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZSingleStandby.html'},

{id:'cmp-04',v:["Cam kết $/giờ", "Compute Savings Plans", "EC2, Fargate, Lambda"],t:12,d:'C',
q:'A company has steady compute use and will commit for 3 years. During that time it plans to move from Intel to AWS Graviton instances, change Regions, and shift some services to AWS Fargate and Lambda. Which purchase option gives a discount through all of these changes?',
o:[
[1,'Compute Savings Plans.','Cam kết theo số tiền mỗi giờ. Giảm giá đi theo dù đổi dòng máy, Region, hệ điều hành, hay chuyển qua Fargate và Lambda.'],
[0,'EC2 Instance Savings Plans.','Giảm sâu hơn nhưng khoá vào một dòng máy trong một Region, và không áp dụng cho Fargate hay Lambda.'],
[0,'Standard Reserved Instances.','Gắn với dòng máy và Region đã chọn, không áp dụng cho Fargate hay Lambda.'],
[0,'Spot Instances.','Rẻ nhưng có thể bị thu hồi, và không phải là cam kết 3 năm cho tải chạy đều.']],
src:'https://docs.aws.amazon.com/savingsplans/latest/userguide/plan-types.html'},

{id:'cmp-05',v:["Aurora Region A", "Global Database", "Aurora Region B"],t:12,d:'R',
q:'A financial application runs on Amazon Aurora MySQL. If the whole primary Region fails, it must be running in another Region within minutes, losing no more than a few seconds of data. Read traffic in the second Region should also be fast. Which solution meets these requirements?',
o:[
[1,'Use an Aurora global database with a secondary cluster in the other Region.','Sao chép ở tầng lưu trữ, trễ thường dưới 1 giây, cụm phụ đọc được tại chỗ và lên làm chính trong vài phút.'],
[0,'Add Aurora Replicas in three Availability Zones.','Chỉ chống hỏng AZ. Các replica này nằm cùng một Region nên mất Region là mất hết.'],
[0,'Copy automated cluster snapshots to the other Region every hour.','Có thể mất tới một giờ dữ liệu và phải dựng lại cụm từ snapshot.'],
[0,'Use AWS Backup with a daily cross-Region backup plan.','RPO tới 24 giờ, quá xa yêu cầu vài giây.']],
src:'https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database-disaster-recovery.html'},

{id:'cmp-06',v:["Ứng dụng", "DAX", "DynamoDB"],t:12,d:'P',
q:'A product catalog in Amazon DynamoDB gets millions of repeated reads during sales. The team needs microsecond response times for eventually consistent reads with minimal changes to the application code. What should they add?',
o:[
[1,'DynamoDB Accelerator (DAX).','Cache nằm trước DynamoDB và dùng cùng API, nên chủ yếu chỉ đổi client. Đọc từ cache tính bằng micro giây.'],
[0,'Amazon ElastiCache for Redis OSS in front of the table.','Cũng nhanh, nhưng ứng dụng phải tự viết phần đọc cache, ghi cache và làm mới cache.'],
[0,'DynamoDB global tables.','Dùng để ghi và đọc ở nhiều Region, độ trễ vẫn tính bằng mili giây.'],
[0,'More read capacity units on the table.','Chống bị nghẽn, nhưng độ trễ vẫn ở mức mili giây.']],
src:'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DAX.html'},

/* ---------- 14 Beanstalk and CloudFormation ---------- */
{id:'bea-01',v:["Bản mới", "ASG tạm", "Health check", "Nhận traffic"],t:14,d:'R',
q:'A team deploys to one AWS Elastic Beanstalk environment. New versions must be served by new instances, full capacity must be kept during the deployment, and a failed deployment must be undone quickly without touching the old instances. Which deployment policy should they choose?',
o:[
[1,'Immutable.','Dựng nhóm máy mới chạy bản mới cạnh nhóm cũ. Hỏng thì chỉ cần xoá nhóm mới, máy cũ chưa bị đụng tới.'],
[0,'All at once.','Cập nhật mọi máy cùng lúc nên bị gián đoạn, hỏng thì phải deploy lại bản cũ.'],
[0,'Rolling.','Cập nhật từng đợt ngay trên máy cũ, nên công suất giảm trong lúc deploy.'],
[0,'Rolling with additional batch.','Giữ đủ công suất nhờ thêm một đợt máy, nhưng máy cũ vẫn bị cập nhật và quay lui phải deploy lại.']],
src:'https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/using-features.rolling-version-deploy.html'},

{id:'bea-02',v:["Template", "StackSets", "60 account, 4 Region"],t:14,d:'S',
q:'A security team must deploy the same baseline (an IAM role and AWS Config rules) to 60 accounts in AWS Organizations across 4 Regions. Accounts added later must get the baseline automatically. Which solution has the LEAST operational overhead?',
o:[
[1,'AWS CloudFormation StackSets with service-managed permissions and automatic deployment.','Một template, một thao tác cho nhiều account và Region. Account mới vào OU là tự được triển khai.'],
[0,'A CloudFormation template with nested stacks.','Nested stack chia nhỏ template trong cùng một account và Region, không tự đi sang account khác.'],
[0,'A script that assumes a role in each account and creates a stack.','Làm được, nhưng phải tự viết, tự chạy lại và tự theo dõi account mới.'],
[0,'CloudFormation change sets shared with every account.','Change set chỉ để xem trước thay đổi của một stack, không phải để triển khai nhiều account.']],
src:'https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/what-is-cfnstacksets.html'},

{id:'bea-03',v:["Xoá stack", "DeletionPolicy", "Snapshot RDS"],t:14,d:'C',
q:'Test environments are created and deleted with AWS CloudFormation, including an Amazon RDS DB instance. When a stack is deleted, the final data must be kept, but the company does not want to keep paying for a running database. What should a solutions architect do?',
o:[
[1,'Use DeletionPolicy: Snapshot on the DB instance.','CloudFormation chụp snapshot rồi mới xoá DB. Dữ liệu còn, máy hết chạy nên chỉ trả tiền lưu snapshot. Đây cũng là mặc định của RDS DB instance, nhưng ghi rõ ra thì chắc hơn.'],
[0,'Use DeletionPolicy: Retain on the DB instance.','Giữ nguyên cả DB đang chạy sau khi xoá stack, nên vẫn trả tiền máy.'],
[0,'Enable termination protection on the stack.','Chặn luôn việc xoá stack, trong khi đề bài cần xoá được.'],
[0,'Add a DependsOn attribute to the DB instance.','DependsOn chỉ sắp thứ tự tạo và xoá tài nguyên, không giữ dữ liệu.']],
src:'https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-attribute-deletionpolicy.html'},

{id:'bea-04',v:["Web tier", "SQS", "Worker tier"],t:14,d:'R',
q:'A web application on AWS Elastic Beanstalk lets users start video jobs that take 10 minutes. The jobs run inside the web request, so users see timeouts and the site slows down. The team wants to stay on Elastic Beanstalk with minimal operations. What should they do?',
o:[
[1,'Send the jobs to an Amazon SQS queue and process them in an Elastic Beanstalk worker environment.','Worker environment có sẵn tiến trình đọc SQS rồi đưa việc cho ứng dụng. Web trả lời ngay, việc nặng chạy riêng.'],
[0,'Increase the idle timeout of the load balancer to 10 minutes.','Người dùng vẫn phải chờ và máy web vẫn bị việc nặng chiếm.'],
[0,'Change the environment to a larger instance type.','Máy to hơn không tách việc dài khỏi request, tải tăng là lại nghẽn.'],
[0,'Switch the deployment policy to immutable.','Deployment policy chỉ ảnh hưởng lúc phát hành bản mới, không liên quan tới việc chạy nền.']],
src:'https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/using-features-managing-env-tiers.html'},

/* ---------- 15 Migration ---------- */
{id:'mig-01',v:["Oracle", "SCT đổi schema", "DMS + CDC", "Aurora"],t:15,d:'R',
q:'A company is moving a 4 TB on-premises Oracle database to Amazon Aurora PostgreSQL. The database must stay online until a short cutover. Which TWO actions should a solutions architect recommend?',
o:[
[1,'Convert the schema and code with the AWS Schema Conversion Tool.','Oracle sang PostgreSQL là khác engine, nên phải đổi schema, kiểu dữ liệu và stored procedure trước.'],
[1,'Use AWS DMS with a full load followed by change data capture (CDC).','Nạp toàn bộ rồi tiếp tục đồng bộ thay đổi trong khi nguồn vẫn chạy, đến lúc cutover chỉ dừng rất ngắn.'],
[0,'Use AWS DataSync to copy the Oracle data files to Aurora storage.','DataSync chuyển file. Aurora PostgreSQL không đọc được data file của Oracle.'],
[0,'Use AWS Application Migration Service to replicate the database server.','MGN bê nguyên máy lên EC2, kết quả vẫn là Oracle chứ không thành Aurora.'],
[0,'Restore an Oracle RMAN backup into Aurora PostgreSQL.','Backup RMAN chỉ khôi phục được vào Oracle.']],
src:'https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html'},

{id:'mig-02',v:["Máy ảo VMware", "MGN sao chép block", "EC2"],t:15,d:'R',
q:'A company must move 120 on-premises VMware virtual machines to Amazon EC2 in two months. The applications cannot be changed, and each cutover must take only minutes. Which service should it use?',
o:[
[1,'AWS Application Migration Service (MGN).','Nay còn có tên AWS Transform MGN. Sao chép liên tục ở mức block sang AWS, thử trước được, rồi cutover trong vài phút. Đúng kiểu lift-and-shift.'],
[0,'AWS Database Migration Service (DMS).','DMS chỉ chuyển dữ liệu của cơ sở dữ liệu, không chuyển cả máy chủ.'],
[0,'AWS DataSync.','DataSync chuyển file và object, không tạo ra máy EC2 khởi động được.'],
[0,'AWS Elastic Beanstalk.','Beanstalk triển khai code ứng dụng, nghĩa là phải đóng gói lại từng ứng dụng.']],
src:'https://docs.aws.amazon.com/mgn/latest/ug/what-is-application-migration-service.html'},

{id:'mig-03',v:["NFS tại chỗ", "DataSync", "EFS"],t:15,d:'P',
q:'A company needs to move 60 TB of files from an on-premises NFS server to Amazon EFS over a 1 Gbps AWS Direct Connect link. Changed files must be synced every night until the cutover, and transfers must be encrypted and verified. Which solution has the LEAST operational overhead?',
o:[
[1,'AWS DataSync with a scheduled task.','DataSync đọc NFS, ghi thẳng vào EFS, chỉ chuyển phần thay đổi theo lịch, có mã hoá và kiểm tra toàn vẹn sẵn.'],
[0,'AWS Snowball Edge devices shipped every week.','Thiết bị gửi qua đường bưu điện không hợp với việc đồng bộ mỗi đêm. Đường truyền ở đây chỉ mất khoảng 6 ngày.'],
[0,'An Amazon S3 File Gateway on premises.','File Gateway để dùng lâu dài và lưu vào S3, không phải để chuyển dữ liệu vào EFS.'],
[0,'A cron job that runs rsync on an EC2 instance.','Làm được, nhưng phải tự lo máy, lịch chạy, song song hoá và xử lý lỗi.']],
src:'https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html'},

{id:'mig-04',v:["200 TB tại chỗ", "Snowball Edge", "S3"],t:15,d:'C',
q:'A media company must move 200 TB of archive files to Amazon S3 within 4 weeks. Its only internet connection is 100 Mbps and is shared with the office. Which solution meets the deadline?',
o:[
[1,'Order AWS Snowball Edge devices, copy the data locally and ship them to AWS.','200 TB qua 100 Mbps mất khoảng 185 ngày. Chuyển bằng thiết bị thì kịp. Trên thực tế AWS đã ngừng nhận khách mới cho Snowball Edge từ 11/2025, nhưng đề SAA vẫn có thể hỏi.'],
[0,'Use AWS DataSync over the existing internet connection.','DataSync dùng đường truyền hiệu quả hơn nhưng vẫn bị giới hạn 100 Mbps, tức là khoảng nửa năm.'],
[0,'Upload with S3 Transfer Acceleration and multipart upload.','Tăng tốc đoạn đi qua internet, không làm đường 100 Mbps của công ty rộng ra.'],
[0,'Create a Site-to-Site VPN and copy the files over it.','VPN vẫn chạy trên chính đường internet đó.']],
src:'https://docs.aws.amazon.com/snowball/latest/developer-guide/whatisedge.html'},

{id:'mig-05',v:["Ứng dụng SMB", "S3 File Gateway", "S3"],t:15,d:'P',
q:'An on-premises application writes files to an SMB share and often re-reads recent files with low latency. The company wants the files stored as objects in Amazon S3 so that AWS analytics services can use them, without changing the application. What should a solutions architect deploy?',
o:[
[1,'AWS Storage Gateway configured as an Amazon S3 File Gateway.','Cho ứng dụng một share SMB/NFS quen thuộc, giữ file mới trong cache tại chỗ, còn dữ liệu nằm trong S3 dạng object.'],
[0,'AWS Storage Gateway configured as a Volume Gateway.','Volume Gateway cho ổ đĩa iSCSI. Dữ liệu không hiện ra thành từng object trong bucket để phân tích.'],
[0,'AWS DataSync with an hourly task.','DataSync chép dữ liệu theo đợt, không cho ứng dụng một share để đọc ghi liên tục.'],
[0,'Amazon EFS mounted over a VPN connection.','EFS dùng NFS chứ không phải SMB, và không có cache tại chỗ nên đọc lại sẽ chậm.']],
src:'https://docs.aws.amazon.com/filegateway/latest/files3/what-is-file-s3.html'},

/* ---------- 16 Other ---------- */
{id:'oth-01',v:["Máy trong xưởng", "Outposts tại chỗ", "AWS Region"],t:16,d:'P',
q:'A factory needs applications to respond to local machines within a few milliseconds, and regulations require the data to stay in the building. Developers want to keep using the same EC2 and EBS APIs as in the AWS Region. Which option meets these requirements?',
o:[
[1,'AWS Outposts installed at the factory.','Rack của AWS đặt ngay tại chỗ, dùng cùng API với Region, nên trễ thấp và dữ liệu ở lại toà nhà.'],
[0,'An AWS Local Zone in the nearest city.','Gần hơn Region, nhưng vẫn là cơ sở của AWS bên ngoài nhà máy, dữ liệu rời toà nhà.'],
[0,'AWS Wavelength.','Wavelength đặt trong mạng 5G của nhà mạng, dành cho ứng dụng di động.'],
[0,'An AWS Direct Connect link to the closest Region.','Đường truyền ổn định hơn nhưng dữ liệu vẫn được xử lý ở Region.']],
src:'https://docs.aws.amazon.com/outposts/latest/userguide/what-is-outposts.html'},

{id:'oth-02',v:["App di động", "AppSync", "Nhiều nguồn dữ liệu"],t:16,d:'P',
q:'A mobile team needs one managed API endpoint that lets clients request exactly the fields they need from several data sources, and pushes updates to devices in real time. Which service should they use?',
o:[
[1,'AWS AppSync.','AppSync là GraphQL được quản lý sẵn: client chọn đúng trường cần, gộp nhiều nguồn dữ liệu và có subscription thời gian thực.'],
[0,'Amazon API Gateway REST API with polling every second.','REST trả về cấu trúc cố định, còn polling thì tốn request và không thật sự đẩy dữ liệu.'],
[0,'Amazon SQS queues that each device reads.','SQS để tách các thành phần phía sau, không phải API cho ứng dụng di động.'],
[0,'AWS Cloud Map.','Cloud Map giúp các dịch vụ nội bộ tìm thấy nhau, không phải API cho ứng dụng di động.']],
src:'https://docs.aws.amazon.com/appsync/latest/devguide/what-is-appsync.html'},

{id:'oth-03',v:["Laptop cá nhân", "WorkSpaces", "Active Directory"],t:16,d:'S',
q:'A company hires 300 contractors for 4 months. They will use their own laptops but need a managed Windows desktop joined to Microsoft Active Directory, and company data must not be stored on the laptops. Which solution has the LEAST operational overhead?',
o:[
[1,'Amazon WorkSpaces.','Máy bàn ảo được quản lý sẵn, nối với Active Directory, dữ liệu ở lại trên AWS và trả tiền theo người dùng.'],
[0,'One Windows EC2 instance per contractor with Remote Desktop.','Phải tự quản 300 máy: tạo, vá lỗi, mở RDP và tắt khi hết hợp đồng.'],
[0,'AWS Client VPN with access to internal file shares.','Contractor vẫn mở và lưu file trên chính laptop của họ.'],
[0,'AWS Outposts at the contractor offices.','Outposts là rack máy chủ đặt tại chỗ, không phải máy bàn ảo cho người dùng.']],
src:'https://docs.aws.amazon.com/workspaces/latest/adminguide/amazon-workspaces.html'},

/* ---------- 01 Storage ---------- */
{id:'sto-01',v:["S3", "FSx for Lustre", "Cụm HPC"],t:1,d:'P',
q:'A genomics company runs an HPC job on hundreds of Linux instances. The job needs a shared parallel file system with sub-millisecond latency, reads its input from Amazon S3 and must write results back to S3. Which storage service should it use?',
o:[
[1,'Amazon FSx for Lustre linked to the S3 bucket.','Lustre là hệ thống file song song cho HPC và ML. Nó liên kết với S3: file trong bucket hiện ra để đọc, kết quả xuất ngược lại được.'],
[0,'Amazon EFS with Elastic throughput.','EFS chia sẻ tốt cho Linux nhưng không phải file system song song kiểu HPC và không liên kết trực tiếp với bucket S3.'],
[0,'Amazon FSx for Windows File Server.','Dành cho SMB và Active Directory, không phải tải HPC trên Linux.'],
[0,'An Amazon EBS io2 volume with Multi-Attach.','Chỉ gắn được tối đa 16 máy trong cùng một AZ và cần file system dạng cluster, không đủ cho hàng trăm máy.']],
src:'https://docs.aws.amazon.com/fsx/latest/LustreGuide/what-is.html'},

{id:'sto-02',v:["Object S3", "Object Lock compliance", "Khoá 7 năm"],t:1,d:'S',
q:'A broker must keep trade records in Amazon S3 for 7 years. During that time nobody, including the AWS account root user, may delete or overwrite a record version. Which solution meets this requirement?',
o:[
[1,'S3 Object Lock in compliance mode with a 7-year retention period.','Compliance mode là WORM thật sự: không ai xoá hay rút ngắn thời hạn được, kể cả root.'],
[0,'S3 Object Lock in governance mode with a 7-year retention period.','Người có quyền s3:BypassGovernanceRetention vẫn bỏ qua khoá được.'],
[0,'S3 Versioning with MFA delete.','Khó xoá hơn, nhưng root có thiết bị MFA vẫn xoá vĩnh viễn được một phiên bản.'],
[0,'S3 Glacier Deep Archive with a bucket policy that denies deletes.','Deep Archive chỉ là lớp lưu trữ rẻ. Bucket policy thì người có quyền vẫn sửa hoặc gỡ được.']],
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html'},

{id:'sto-03',v:["Khoá của công ty", "SSE-C qua HTTPS", "S3 mã hoá"],t:1,d:'S',
q:'Company policy says that encryption keys must be created and stored only in the on-premises key system. Amazon S3 should still perform the encryption and decryption of objects. Which option meets these requirements?',
o:[
[1,'Server-side encryption with customer-provided keys (SSE-C) over HTTPS.','Gửi khoá kèm mỗi request, S3 mã hoá rồi bỏ khoá đi, không lưu lại. Bucket mới tạo từ 4/2026 mặc định chặn SSE-C, muốn dùng phải bật.'],
[0,'Server-side encryption with Amazon S3 managed keys (SSE-S3).','Khoá do S3 tạo và giữ, trái với chính sách.'],
[0,'Server-side encryption with AWS KMS keys (SSE-KMS).','Khoá nằm và được dùng bên trong AWS KMS, không phải chỉ ở hệ thống tại chỗ.'],
[0,'Client-side encryption before upload.','Khoá đúng là ở phía công ty, nhưng lúc này ứng dụng mã hoá chứ không phải S3.']],
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/ServerSideEncryptionCustomerKeys.html'},

{id:'sto-04',v:["Bucket S3 nguồn", "IAM role", "Bucket S3 đích"],t:1,d:'R',
q:'A solutions architect must set up S3 Cross-Region Replication from a source bucket to a destination bucket. Which TWO conditions are required?',
o:[
[1,'Versioning is enabled on both buckets.','Replication sao chép theo phiên bản object, nên cả nguồn và đích đều phải bật versioning.'],
[1,'An IAM role lets Amazon S3 read from the source and replicate to the destination.','S3 làm việc thay cho mình nên cần một role có đúng quyền ở hai bucket.'],
[0,'Both buckets belong to the same AWS account.','Không bắt buộc. Khác account thì thêm bucket policy ở phía đích.'],
[0,'S3 Transfer Acceleration is enabled on the source bucket.','Tính năng này tăng tốc tải lên từ xa, không liên quan tới replication.'],
[0,'Existing objects are copied automatically when the rule is created.','Rule chỉ áp dụng cho object mới. Muốn chép object cũ thì chạy S3 Batch Replication.']],
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication-requirements.html'},

{id:'sto-05',v:["Đối tác SFTP", "Transfer Family", "S3"],t:1,d:'S',
q:'Business partners upload files every day with SFTP clients that cannot be changed. The company wants the files to arrive directly in Amazon S3 and does not want to run any servers. Which service should it use?',
o:[
[1,'AWS Transfer Family.','Cho endpoint SFTP, FTPS, FTP hoặc AS2 được quản lý sẵn, ghi thẳng vào S3 hoặc EFS. Đối tác giữ nguyên phần mềm.'],
[0,'AWS DataSync.','DataSync do bên mình chủ động chạy để đồng bộ, không mở cổng SFTP cho đối tác.'],
[0,'AWS Storage Gateway.','Storage Gateway cho máy tại chỗ dùng NFS, SMB, iSCSI hoặc tape, không phải SFTP.'],
[0,'An SFTP server on Amazon EC2 that copies files to S3.','Chạy được nhưng phải tự quản máy, vá lỗi và lo dự phòng.']],
src:'https://docs.aws.amazon.com/transfer/latest/userguide/what-is-aws-transfer-family.html'},

{id:'sto-06',v:["S3 Standard", "Lifecycle 30 ngày", "Glacier Instant Retrieval"],t:1,d:'C',
q:'Medical images are viewed often for 30 days, then about once a quarter for 5 years. When an old image is requested, it must open in milliseconds. Images cannot be recreated. Which lifecycle rule is the MOST cost-effective?',
o:[
[1,'Move objects to S3 Glacier Instant Retrieval after 30 days.','Mở trong mili giây như Standard-IA nhưng lưu rẻ hơn nhiều, hợp với dữ liệu đọc khoảng mỗi quý một lần.'],
[0,'Move objects to S3 Standard-IA after 30 days.','Mở nhanh và bền, nhưng giá lưu cao hơn, hợp với dữ liệu đọc khoảng mỗi tháng một lần.'],
[0,'Move objects to S3 Glacier Flexible Retrieval after 30 days.','Rẻ, nhưng lấy ra mất từ vài phút tới vài giờ, không đạt mili giây.'],
[0,'Move objects to S3 One Zone-IA after 30 days.','Chỉ nằm trong một AZ. Ảnh không tạo lại được thì không nên để rủi ro này.']],
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html'},

{id:'sto-07',v:["EBS chưa mã hoá", "Snapshot", "EBS mã hoá"],t:1,d:'S',
q:'An audit finds an unencrypted Amazon EBS data volume attached to an EC2 instance. The data must be encrypted at rest, and a short downtime is acceptable. What should a solutions architect do?',
o:[
[1,'Create a snapshot, create an encrypted volume from it, and attach the new volume in place of the old one.','Không mã hoá trực tiếp được volume đang có. Phải đi qua snapshot rồi tạo volume mới có mã hoá.'],
[0,'Turn on encryption in the settings of the existing volume.','Không có tuỳ chọn này. Trạng thái mã hoá của volume cố định từ lúc tạo.'],
[0,'Enable EBS encryption by default for the Region.','Nên bật, nhưng chỉ áp dụng cho volume và bản sao snapshot tạo mới, volume cũ vẫn như cũ.'],
[0,'Attach an IAM role that can use a KMS key to the instance.','Quyền dùng khoá không tự mã hoá dữ liệu đang có trên đĩa.']],
src:'https://docs.aws.amazon.com/ebs/latest/userguide/ebs-encryption.html'},

{id:'sto-08',v:["Backend ký URL", "App tải lên", "S3 private"],t:1,d:'S',
q:'Users of a mobile app upload large videos. The company wants uploads to go directly to a private Amazon S3 bucket instead of through its servers, and only for a limited time per upload. Which solution is the MOST secure?',
o:[
[1,'Have the backend generate an S3 presigned URL for each upload.','URL chỉ cho đúng thao tác, đúng object và tự hết hạn. Bucket vẫn riêng tư, máy chủ không phải gánh video.'],
[0,'Allow public writes to the bucket through a bucket policy.','Ai cũng ghi vào được, không giới hạn thời gian.'],
[0,'Put the access keys of an IAM user in the mobile app.','Khoá dài hạn nằm trong app sẽ bị lấy ra và lạm dụng.'],
[0,'Send the videos through a Lambda function that writes to S3.','Video vẫn đi qua phần xử lý của mình, và payload của Lambda có giới hạn nên file lớn không qua được.']],
src:'https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html'},

/* ---------- 03 VPC and networking ---------- */
{id:'vpc-01',v:["EC2 private", "Gateway endpoint", "S3"],t:3,d:'C',
q:'EC2 instances in private subnets send 50 TB a month to Amazon S3 in the same Region through a NAT gateway. The data processing charges are high. Which change is the MOST cost-effective and keeps the traffic private?',
o:[
[1,'Add an S3 gateway VPC endpoint and route S3 traffic to it.','Gateway endpoint cho S3 và DynamoDB miễn phí, chỉ thêm một dòng vào route table, lưu lượng không qua NAT nữa.'],
[0,'Add an S3 interface VPC endpoint.','Cũng riêng tư, nhưng tính tiền theo giờ và theo GB. Chỉ cần khi truy cập từ on-premises hoặc VPC khác.'],
[0,'Replace the NAT gateway with a NAT instance.','Bớt phí xử lý của NAT gateway nhưng phải tự quản máy, và máy đó thành điểm nghẽn.'],
[0,'Move the instances to public subnets.','Máy bị đưa ra internet, trái với yêu cầu giữ riêng tư.']],
src:'https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html'},

{id:'vpc-02',v:["Private subnet", "NAT gateway cùng AZ", "Internet"],t:3,d:'R',
q:'An application runs in private subnets in three Availability Zones. All subnets use one zonal NAT gateway in AZ-a. When AZ-a had an outage, instances in the other zones also lost internet access. What should a solutions architect do?',
o:[
[1,'Create a NAT gateway in each Availability Zone and route each private subnet to the one in its own zone.','NAT gateway kiểu zonal chỉ dự phòng bên trong một AZ. Mỗi AZ một cái thì hỏng AZ này không kéo theo AZ kia.'],
[0,'Attach a second Elastic IP address to the existing NAT gateway.','Thêm IP chỉ tăng số kết nối, NAT gateway vẫn nằm ở AZ-a.'],
[0,'Replace the NAT gateway with an egress-only internet gateway.','Loại này chỉ dành cho IPv6.'],
[0,'Add a second internet gateway to the VPC.','Mỗi VPC chỉ gắn một internet gateway, và nó vốn đã dự phòng. Chỗ hỏng là NAT gateway.']],
src:'https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html'},

{id:'vpc-03',v:["60 VPC", "Transit Gateway", "Data center"],t:3,d:'R',
q:'A company has 60 VPCs in several accounts and an on-premises data center. Every VPC must reach every other VPC and the data center, and new VPCs are added each month. Which design has the LEAST operational overhead?',
o:[
[1,'AWS Transit Gateway shared across the accounts, with VPN or Direct Connect attached to it.','Một hub cho định tuyến bắc cầu. Thêm VPC chỉ là thêm một attachment, on-premises nối một lần.'],
[0,'A full mesh of VPC peering connections.','60 VPC cần 1.770 peering, và peering không bắc cầu nên không dùng chung đường về on-premises được.'],
[0,'AWS PrivateLink endpoints between the VPCs.','PrivateLink mở ra từng dịch vụ một, không nối cả mạng với nhau.'],
[0,'A separate Site-to-Site VPN from the data center to each VPC.','60 VPN phải quản, mà các VPC vẫn chưa nói chuyện được với nhau.']],
src:'https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html'},

{id:'vpc-04',v:["Người dùng", "CloudFront", "VPC origin", "ALB nội bộ"],t:3,d:'S',
q:'A web application runs behind an Application Load Balancer. The company wants users to reach it only through Amazon CloudFront, and the load balancer must not be reachable from the internet at all. What should a solutions architect configure?',
o:[
[1,'Place an internal ALB in private subnets and add it to CloudFront as a VPC origin.','VPC origin cho CloudFront đi thẳng vào ALB nội bộ trong private subnet, nên ALB không cần địa chỉ công khai.'],
[0,'Keep the ALB internet-facing and allow only CloudFront IP ranges in its security group.','Giảm được rủi ro, nhưng ALB vẫn nằm trên internet, trái với yêu cầu.'],
[0,'Use origin access control (OAC) with the ALB.','OAC dành cho các origin như S3 và Lambda function URL, không dùng cho ALB.'],
[0,'Put AWS Global Accelerator in front of the internal ALB.','Người dùng sẽ đi vào qua Global Accelerator thay vì chỉ qua CloudFront.']],
src:'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-vpc-origins.html'},

{id:'vpc-05',v:["IP tấn công", "NACL deny", "Subnet"],t:3,d:'S',
q:'EC2 instances in a public subnet are being attacked from one specific IP address. The web server must stay open to everyone else. What is the simplest way to block that address?',
o:[
[1,'Add an inbound deny rule for the address to the network ACL, with a lower number than the allow rule.','NACL có rule deny và xét theo số từ nhỏ tới lớn, nên deny phải đứng trước allow.'],
[0,'Add a deny rule for the address to the security group.','Security group chỉ có rule allow, không viết deny được.'],
[0,'Remove the route to the internet gateway from the route table.','Chặn luôn mọi người dùng, không riêng kẻ tấn công.'],
[0,'Enable VPC Flow Logs for the subnet.','Flow Logs chỉ ghi lại lưu lượng, không chặn gì.']],
src:'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html'},

{id:'vpc-06',v:["Client", "NACL vào: 443", "EC2 web", "NACL ra: 1024-65535"],t:3,d:'S',
q:'A custom network ACL allows inbound TCP 443 to a web server subnet, and the security group also allows inbound 443. Clients on the internet still time out. The ACL has no outbound allow rules. What is the fix?',
o:[
[1,'Add an outbound rule to the network ACL that allows the ephemeral ports 1024-65535.','NACL là stateless: gói trả lời phải được cho ra riêng, và nó đi tới cổng tạm của máy khách.'],
[0,'Add an outbound rule for port 443 to the security group.','Security group là stateful nên tự cho phép gói trả lời. Chỗ chặn là NACL.'],
[0,'Add an inbound rule to the network ACL for ports 1024-65535.','Chiều vào cổng 443 đã được phép. Thứ đang bị chặn là chiều ra.'],
[0,'Attach a second security group that allows all inbound traffic.','Không giải quyết được gì ở NACL, lại mở máy ra quá rộng.']],
src:'https://docs.aws.amazon.com/vpc/latest/userguide/custom-network-acl.html'},

{id:'vpc-07',v:["Data center", "VPN dự phòng", "VPC"],t:3,d:'C',
q:'A company connects its data center to AWS with one Direct Connect link. It needs an encrypted backup path that takes over if the link fails. Lower bandwidth during an outage is acceptable, and cost should be minimal. What should a solutions architect recommend?',
o:[
[1,'Create an AWS Site-to-Site VPN connection as a backup.','VPN chạy qua internet, dựng nhanh, có mã hoá IPsec và rẻ hơn nhiều so với một đường riêng thứ hai.'],
[0,'Order a second Direct Connect link at another location.','Bền nhất nhưng đắt và lâu, trong khi đề bài ưu tiên chi phí và chấp nhận băng thông thấp.'],
[0,'Create a VPC peering connection to the data center.','Peering chỉ nối VPC với VPC, không nối được on-premises.'],
[0,'Create a gateway VPC endpoint for the data center.','Gateway endpoint chỉ để VPC đi tới S3 hoặc DynamoDB.']],
src:'https://docs.aws.amazon.com/wellarchitected/latest/framework/rel02-bp02.html'},

/* ---------- 02 IAM and Organizations ---------- */
{id:'iam-01',v:["OU production", "SCP chặn Region", "Mọi user, role, root"],t:2,d:'S',
q:'A company uses AWS Organizations. No identity in the production accounts, including each account\'s root user, may create resources outside two approved Regions. Which solution enforces this?',
o:[
[1,'Attach a service control policy to the production OU that denies actions when aws:RequestedRegion is not an approved Region.','SCP đặt trần quyền cho mọi danh tính trong account thành viên, kể cả root của account đó.'],
[0,'Attach an IAM policy with the same condition to every user and role.','IAM policy không gắn được cho root, và người có quyền admin có thể gỡ ra.'],
[0,'Use an AWS Config rule that flags resources in other Regions.','Config chỉ phát hiện sau khi tài nguyên đã được tạo, không ngăn từ đầu.'],
[0,'Set a permissions boundary on all IAM roles.','Boundary chỉ áp dụng cho user và role đã gắn, không áp dụng cho root.']],
src:'https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html'},

{id:'iam-02',v:["IAM cho phép", "SCP cho phép", "Mới có quyền"],t:2,d:'S',
q:'A user with the AdministratorAccess policy in a member account gets AccessDenied when creating an Amazon RDS database. The only SCPs that apply to the account allow just Amazon EC2 and Amazon S3 actions. What should be done?',
o:[
[1,'Update the SCP to also allow the required Amazon RDS actions.','Quyền thật sự là phần GIAO của SCP và IAM policy. SCP không cho RDS thì admin cũng không làm được.'],
[0,'Attach the AmazonRDSFullAccess policy to the user.','User vốn đã có toàn quyền ở phía IAM. Chỗ chặn là SCP.'],
[0,'Sign in as the root user of the member account to create the database.','SCP áp dụng cho cả root của account thành viên.'],
[0,'Add a permissions boundary that allows Amazon RDS.','Boundary cũng chỉ là trần quyền, không mở được thứ SCP đã chặn.']],
src:'https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps_evaluation.html'},

{id:'iam-03',v:["Vendor", "Role + external ID", "Account của mình"],t:2,d:'S',
q:'A third-party monitoring vendor needs read access to resources in a company\'s AWS account from the vendor\'s own AWS account. The vendor serves many customers. Which solution follows AWS best practices?',
o:[
[1,'Create an IAM role that trusts the vendor account and requires an external ID.','Role cho quyền tạm thời, không phải chia khoá. External ID chống việc vendor bị khách khác lừa dùng nhầm role (confused deputy).'],
[0,'Create an IAM user and send its access keys to the vendor.','Khoá dài hạn dễ lộ, khó xoay vòng và khó thu hồi đúng lúc.'],
[0,'Create an IAM role that trusts any AWS principal.','Bất kỳ account AWS nào biết tên role cũng thử nhận được.'],
[0,'Share the root user password through AWS Secrets Manager.','Không bao giờ chia sẻ root, dù gửi bằng cách nào.']],
src:'https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_common-scenarios_third-party.html'},

{id:'iam-04',v:["IdP SAML", "IAM Identity Center", "40 account"],t:2,d:'S',
q:'Employees already sign in with an external identity provider that supports SAML 2.0. The company wants them to reach 40 AWS accounts in AWS Organizations with one sign-in and centrally managed permissions. Which solution has the LEAST operational overhead?',
o:[
[1,'Connect the identity provider to AWS IAM Identity Center and assign permission sets to groups.','Một nơi quản quyền cho mọi account trong tổ chức, nhân viên đăng nhập một lần bằng tài khoản sẵn có.'],
[0,'Create IAM users for each employee in each account.','Hàng nghìn user phải quản và mỗi người có nhiều mật khẩu.'],
[0,'Configure SAML federation and IAM roles separately in all 40 accounts.','Chạy được, nhưng phải lặp cấu hình 40 lần và tự giữ cho đồng nhất.'],
[0,'Create an Amazon Cognito user pool for the employees.','Cognito dành cho người dùng của ứng dụng, không phải để nhân viên vào các account AWS.']],
src:'https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html'},

{id:'iam-05',v:["Developer", "Boundary bắt buộc", "Role cho Lambda"],t:2,d:'S',
q:'Developers must be able to create IAM roles for their Lambda functions by themselves. They must not be able to create a role with more permissions than the company allows. What should a solutions architect do?',
o:[
[1,'Allow iam:CreateRole only when a specific permissions boundary is attached to the new role.','Boundary là trần quyền của role mới. Điều kiện iam:PermissionsBoundary bắt buộc phải gắn nó, nên không ai tự leo quyền được.'],
[0,'Attach an SCP that denies iam:CreateRole in the account.','Developer sẽ không tự tạo role được nữa, trái với yêu cầu.'],
[0,'Use IAM Access Analyzer to review new roles every month.','Chỉ phát hiện về sau, trong lúc đó role quá quyền đã dùng được rồi.'],
[0,'Put the developers in an IAM group with read-only access.','Chỉ đọc thì không tạo được role nào.']],
src:'https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html'},

{id:'iam-06',v:["Account trong org", "PrincipalOrgID", "S3"],t:2,d:'S',
q:'An S3 bucket holds shared reports. Every account in the company\'s AWS organization needs read access, accounts are added often, and nobody outside the organization may read the bucket. What is the simplest solution?',
o:[
[1,'Use a bucket policy that allows s3:GetObject with the aws:PrincipalOrgID condition.','Một điều kiện phủ cả tổ chức. Account mới tham gia là được, account rời đi là mất quyền.'],
[0,'List every account ID in the bucket policy and update it when accounts change.','Đúng về quyền nhưng phải sửa tay mỗi lần có thay đổi.'],
[0,'Attach an SCP that allows s3:GetObject to the organization root.','SCP không cấp quyền cho ai, chỉ giới hạn quyền tối đa.'],
[0,'Make the objects public and share the URLs internally.','Ai có link cũng đọc được, kể cả người ngoài tổ chức.']],
src:'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_condition-keys.html'},

/* ---------- 04 EC2, ELB, Auto Scaling ---------- */
{id:'ec2-01',v:["12 node EC2", "Spread placement group", "Mỗi node một rack"],t:4,d:'R',
q:'A distributed database has 12 critical nodes in two Availability Zones, 6 in each. No two nodes may share the same underlying hardware rack, so that one failure affects only one node. Which option should a solutions architect choose?',
o:[
[1,'A spread placement group across the two Availability Zones.','Mỗi máy nằm trên một rack riêng. Giới hạn là 7 máy đang chạy mỗi AZ cho một nhóm, nên 6 máy mỗi AZ là vừa.'],
[0,'A cluster placement group.','Xếp các máy sát nhau trong một AZ để mạng nhanh, nên một sự cố có thể đánh gục nhiều node.'],
[0,'A partition placement group with two partitions.','Các partition không chung rack với nhau, nhưng các máy trong cùng một partition thì vẫn có thể chung.'],
[0,'One Dedicated Host in each Availability Zone.','Sáu node nằm trên cùng một máy vật lý, hỏng host là mất cả sáu.']],
src:'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/placement-strategies.html'},

{id:'ec2-02',v:["Trước 9:00", "Scheduled action", "EC2 sẵn sàng"],t:4,d:'P',
q:'A payroll site gets a large, predictable traffic spike at 9:00 every weekday. New instances take 10 minutes to become ready. With target tracking on CPU, users see errors for the first 10 minutes. What should a solutions architect do?',
o:[
[1,'Add a scheduled action that raises the capacity of the Auto Scaling group before 9:00.','Đã biết trước giờ cao điểm thì tăng máy trước đó, để 9:00 máy đã sẵn sàng.'],
[0,'Lower the CPU target of the target tracking policy.','Vẫn chỉ phản ứng khi tải đã lên, mà máy mất 10 phút mới chạy được.'],
[0,'Replace the policy with simple scaling and a shorter cooldown.','Vẫn phản ứng sau sự việc, cooldown ngắn không làm máy khởi động nhanh hơn.'],
[0,'Enable cross-zone load balancing.','Chia tải đều giữa các AZ, nhưng không thêm công suất.']],
src:'https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scheduled-scaling.html'},

{id:'ec2-03',v:["Hàng đợi SQS", "Số tin / số máy", "Auto Scaling"],t:4,d:'P',
q:'Worker instances in an Auto Scaling group process messages from an Amazon SQS queue. CPU use stays low because each job waits on an external API, yet the queue keeps growing. Which scaling approach fits BEST?',
o:[
[1,'Target tracking on a custom metric for the queue backlog per instance.','Số tin chờ chia cho số máy phản ánh đúng khối lượng việc, nên nhóm tăng giảm theo hàng đợi thật.'],
[0,'Target tracking on average CPU utilization.','CPU luôn thấp nên nhóm không bao giờ tăng, trong khi việc vẫn dồn lại.'],
[0,'Target tracking on ALB request count per target.','Worker đọc từ SQS, không nhận request từ load balancer.'],
[0,'Increase the visibility timeout of the queue.','Chỉ tránh việc bị xử lý trùng, không tăng tốc độ xử lý.']],
src:'https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html'},

{id:'ec2-04',v:["Ứng dụng chết", "ELB health check", "ASG thay máy"],t:4,d:'R',
q:'An Auto Scaling group runs behind an Application Load Balancer. When the web process crashes, the ALB stops sending traffic to the instance, but the Auto Scaling group never replaces it. What is the fix?',
o:[
[1,'Turn on Elastic Load Balancing health checks for the Auto Scaling group.','Mặc định nhóm chỉ xem EC2 status check, mà máy vẫn chạy nên coi là khoẻ. Bật ELB health check thì nhóm biết ứng dụng đã chết.'],
[0,'Enable detailed monitoring for the instances.','Số liệu dày hơn nhưng nhóm vẫn chỉ xét tình trạng của máy.'],
[0,'Increase the health check grace period.','Chỉ khiến nhóm chờ lâu hơn trước khi kiểm tra máy mới.'],
[0,'Enable connection draining on the target group.','Giúp request đang dở chạy xong khi gỡ máy, không quyết định việc thay máy.']],
src:'https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-checks-overview.html'},

{id:'ec2-05',v:["10 máy nền", "Savings Plan", "30 máy tăng thêm", "Spot"],t:4,d:'C',
q:'A stateless image service always needs 10 instances and grows to 40 for short, irregular bursts. Interrupted requests are retried safely. Which purchasing approach is the MOST cost-effective while keeping the baseline reliable?',
o:[
[1,'Cover the 10 baseline instances with a Savings Plan and run the burst capacity on Spot Instances.','Phần luôn chạy thì cam kết để được giảm giá, phần tăng thêm chịu được gián đoạn nên dùng Spot là rẻ nhất.'],
[0,'Run all 40 instances on Spot Instances.','Rẻ, nhưng cả phần nền cũng có thể bị thu hồi cùng lúc.'],
[0,'Buy Reserved Instances for all 40 instances.','Trả tiền cho 30 máy phần lớn thời gian không dùng tới.'],
[0,'Run everything On-Demand in an Auto Scaling group.','Linh hoạt nhưng không được giảm giá ở cả phần nền lẫn phần tăng thêm.']],
src:'https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-mixed-instances-groups.html'}
];
