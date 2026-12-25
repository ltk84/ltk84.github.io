/* Pictures: service glyphs, the blueprint city, answer paths, confetti.
   All drawn here; these are not AWS's own icons. ES5 only. */
(function () {
  'use strict';
  /* tile colour and line drawing on a 24 x 24 grid */
  var KINDS = {
    storage: ['#5FD6A3', 'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7l2 11.5C6.3 20 8.8 21 12 21s5.7-1 6-2.5L20 7'],
    compute: ['#FF9A55', 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4'],
    network: ['#B59CFF', 'M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM10.5 8.6L6.5 15.3M13.5 8.6l4 6.7M8 18h8'],
    database: ['#7CCBFA', 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'],
    shield: ['#FF8391', 'M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6zM8.5 12l2.5 2.5 4.5-5'],
    key: ['#FFB3BC', 'M8 16a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12.5 11.5H21M18 11.5V15M15 11.5V14'],
    ops: ['#FFD84D', 'M3 13h4l2.5-7 4.5 13 2.5-6H21'],
    data: ['#F5A3DC', 'M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6M2 20h20'],
    queue: ['#A6E36B', 'M3 7h5v10H3zM10 7h5v10h-5zM17 12h5M19.5 9.5L22 12l-2.5 2.5'],
    move: ['#6FE0DA', 'M12 14V4M8.5 7.5L12 4l3.5 3.5M4 13v5c0 1.5 1 2.5 2.5 2.5h11c1.5 0 2.5-1 2.5-2.5v-5'],
    cloud: ['#D5DBEA', 'M7 19a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4.8 4.8 0 0 1 17.5 19z'],
    build: ['#FFC2A0', 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9'],
    compare: ['#E3E08A', 'M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z'],
    loop: ['#8FE3B8', 'M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 2.5v4.5h-4.5M6 21.5V17h4.5'],
    bolt: ['#9AD8FF', 'M13 2L5 14h6l-1 8 8-12h-6z'],
    box: ['#FFB27A', 'M3 7h18v12H3zM7 10.5v5M11 10.5v5M15 10.5v5M18.5 10.5v5'],
    person: ['#D5DBEA', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7']
  };
  /* First match wins, so the more specific names come first. */
  var NAMES = [
    [/kinesis|firehose|athena|glue|redshift|spectrum|catalog|parquet|csv|textract|comprehend|consumer|shard|emr|quicksight|opensearch|clickstream|lake|flink|msk|rekognition|sagemaker|template tin/i, 'data'],
    [/secrets manager|scp|iam\b|boundary|role|quyền|identity|idp|organi[sz]ation|principal|org\b|account|khoá|key\b|ký/i, 'key'],
    [/kms|waf|shield|guardduty|inspector|macie|nacl|security group|security hub|chặn|sse|hsm|object lock|directory|cognito|tấn công/i, 'shield'],
    [/cloudwatch|cloudtrail|config\b|x-ray|budget|alarm|health check|detailed|trail|session manager|systems manager|parameter store|ssm|management|trusted|optimizer|cost|chi phí|digest|insights/i, 'ops'],
    [/sqs|sns|eventbridge|hàng đợi|queue|step functions|appflow|email|appsync|amazon mq|tin \//i, 'queue'],
    [/datasync|dms|mgn|sct|snowball|transfer family|migration/i, 'move'],
    [/dynamodb|aurora|rds|oracle|replica|multi-az|database|elasticache|dax|redis|memcached|neptune|documentdb/i, 'database'],
    [/s3|ebs|efs|fsx|glacier|snapshot|bucket|object|file gateway|storage|nfs|volume|standard|intelligent|instance store/i, 'storage'],
    [/nlb|alb|elb|vpc|cloudfront|accelerator|nat gateway|gateway|endpoint|vpn|direct connect|subnet|internet|route|peering|privatelink|load balancer|dns/i, 'network'],
    [/lambda|fargate|ecs|eks|container|\becr\b/i, 'box'],
    [/cloudformation|stack|beanstalk|template|bản mới|immutable|rolling|all at once/i, 'build'],
    [/ec2|asg|auto scaling|instance|máy|spot|savings|reserved|host|hpc|worker|web tier|rack|placement|cluster|partition|spread|dedicated|on-demand|scheduled|hdd|graviton/i, 'compute'],
    [/người|admin|developer|client|đối tác|laptop|vendor|app |ứng dụng|request|iot/i, 'person']
  ];
  function kindOf(text) {
    for (var i = 0; i < NAMES.length; i++) if (NAMES[i][0].test(text)) return NAMES[i][1];
    return 'cloud';
  }

  /* Services a text talks about, at most three, to draw beside it. */
  var SERVICES = /CloudWatch|CloudTrail|EventBridge|CloudFront|CloudFormation|Global Accelerator|Transit Gateway|NAT Gateway|Internet Gateway|Direct Connect|Site-to-Site VPN|PrivateLink|Route 53|API Gateway|Step Functions|Auto Scaling|Elastic Beanstalk|Storage Gateway|Secrets Manager|Parameter Store|Systems Manager|Security Hub|GuardDuty|Inspector|Macie|Shield|Cognito|IAM|KMS|WAF|SCP|S3|EBS|EFS|FSx|EC2|Lambda|Fargate|ECS|EKS|RDS|Aurora|DynamoDB|DAX|ElastiCache|Redis|Redshift|Kinesis|Firehose|Athena|Glue|EMR|QuickSight|OpenSearch|SQS|SNS|Amazon MQ|DataSync|Snowball|DMS|ALB|NLB|VPC/g;
  function services(html) {
    var out = [];
    (html.replace(/<[^>]+>/g, ' ').match(SERVICES) || []).forEach(function (n) { if (out.indexOf(n) < 0) out.push(n); });
    return out.slice(0, 3);
  }

  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag), k;
    for (k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  /* A line icon that takes the text colour. */
  function line(path) {
    var s = svg('svg', { viewBox: '0 0 24 24', 'class': 'line', 'aria-hidden': 'true', focusable: 'false' });
    s.appendChild(svg('path', { d: path }));
    return s;
  }
  function glyph(kind, size) {
    var k = KINDS[kind] || KINDS.cloud, box = document.createElement('span');
    box.className = 'glyph' + (size ? ' ' + size : '');
    box.style.backgroundColor = k[0];
    box.appendChild(line(k[1]));
    return box;
  }

  function shade(hex, f) {
    return '#' + [1, 3, 5].map(function (i) {
      return ('0' + Math.round(parseInt(hex.substr(i, 2), 16) * f).toString(16)).slice(-2);
    }).join('');
  }
  /* The blueprint: one plot per topic. A plot is a dashed outline until its
     first card is learned, then a block that rises as the cards settle. */
  function city(plots, open) {
    var hw = 42, hh = 21, a = hw * 0.84, b = hh * 0.84, cx = 180, top = 74;
    var s = svg('svg', { viewBox: '0 0 360 244', 'class': 'city', role: 'img', 'aria-label': 'Bản vẽ 16 chủ đề: khối càng cao thì chủ đề càng vững' });
    // the list starts with the topics to learn first, so they stand in front
    var order = plots.slice().reverse().map(function (p, i) { return { p: p, r: Math.floor(i / 4), c: i % 4 }; });
    order.sort(function (m, n) { return (m.r + m.c) - (n.r + n.c); });
    order.forEach(function (o, i) {
      var x = cx + (o.c - o.r) * hw, y = top + (o.r + o.c) * hh, v = o.p.value, h = v ? 5 + 50 * v : 0;
      var kind = KINDS[o.p.kind], g = svg('g', { 'class': 'plot' + (v ? ' built' : '') });
      function pt(px, py) { return px.toFixed(1) + ',' + py.toFixed(1); }
      var L = pt(x - a, y - h), T = pt(x, y - b - h), R = pt(x + a, y - h), B = pt(x, y + b - h);
      if (v) {
        g.appendChild(svg('polygon', { points: [L, B, pt(x, y + b), pt(x - a, y)].join(' '), fill: shade(kind[0], 0.55) }));
        g.appendChild(svg('polygon', { points: [B, R, pt(x + a, y), pt(x, y + b)].join(' '), fill: shade(kind[0], 0.76) }));
        g.appendChild(svg('polygon', { points: [L, T, R, B].join(' '), fill: kind[0] }));
      } else {
        g.appendChild(svg('polygon', { points: [L, T, R, B].join(' '), 'class': 'empty' }));
      }
      // the glyph lies flat on the roof
      g.appendChild(svg('path', {
        d: kind[1], 'class': v ? 'roof' : 'roof empty-roof',
        transform: 'matrix(' + [a / 36, b / 36, -a / 36, b / 36, x, y - h - b * 24 / 36].map(function (n) { return n.toFixed(4); }).join(',') + ')'
      }));
      g.style.animationDelay = i * 35 + 'ms';
      g.addEventListener('click', function () { open(o.p.topic); });
      s.appendChild(g);
    });
    return s;
  }

  /* The right answer as a path of tiles. */
  function path(steps) {
    var box = document.createElement('div');
    box.className = 'path';
    steps.forEach(function (text, i) {
      var step = document.createElement('div'), label = document.createElement('span');
      if (i) { var arrow = line('M4 12h15M13 6l6 6-6 6'); arrow.setAttribute('class', 'line arrow'); box.appendChild(arrow); }
      step.className = 'step';
      label.textContent = text;
      step.appendChild(glyph(kindOf(text), 'big'));
      step.appendChild(label);
      box.appendChild(step);
    });
    return box;
  }

  function ring(share, size, label) {
    var r = 42, len = 2 * Math.PI * r, s = svg('svg', { viewBox: '0 0 100 100', 'class': 'ring ' + (size || ''), role: 'img', 'aria-label': label });
    s.appendChild(svg('circle', { cx: 50, cy: 50, r: r, 'class': 'track' }));
    if (share > 0) s.appendChild(svg('circle', { cx: 50, cy: 50, r: r, 'class': 'fill', 'stroke-dasharray': (len * Math.min(1, share)).toFixed(1) + ' ' + len.toFixed(1), transform: 'rotate(-90 50 50)' }));
    return s;
  }

  function confetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var box = document.createElement('div'), kinds = Object.keys(KINDS), i, p;
    box.className = 'confetti';
    box.setAttribute('aria-hidden', 'true');
    for (i = 0; i < 36; i++) {
      p = document.createElement('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.backgroundColor = KINDS[kinds[i % kinds.length]][0];
      p.style.animationDelay = Math.random() * 400 + 'ms';
      p.style.animationDuration = 1400 + Math.random() * 1100 + 'ms';
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { document.body.removeChild(box); }, 3200);
  }

  window.SAA_VISUALS = { KINDS: KINDS, kindOf: kindOf, services: services, glyph: glyph, line: line, city: city, path: path, ring: ring, confetti: confetti };
})();
